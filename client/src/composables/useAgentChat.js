import { ref } from 'vue';

export function useAgentChat({ activeProvider, activeApiKey, activeModel, onMessagesUpdated }) {
  const messages = ref([]);
  const isStreaming = ref(false);
  const activeToolName = ref(null);
  let abortController = null;
  let typingTimer = null;
  let activeDrainResolve = null;

  const stopTypingTimer = () => {
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
    if (activeDrainResolve) {
      const done = activeDrainResolve;
      activeDrainResolve = null;
      done();
    }
  };

  const stopGeneration = () => {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    stopTypingTimer();
    isStreaming.value = false;
    activeToolName.value = null;
  };

  const clearChat = () => {
    stopGeneration();
    messages.value = [];
  };

  const loadMessages = (list = []) => {
    stopGeneration();
    messages.value = Array.isArray(list)
      ? list.map((m) => ({
          role: m.role,
          text: m.text || '',
          statusText: '',
          tools: Array.isArray(m.tools) ? m.tools.map((t) => ({ ...t })) : [],
          mode: m.mode || null,
          provider: m.provider || null,
          isError: Boolean(m.isError),
        }))
      : [];
  };

  const sendMessage = async (rawQuery) => {
    const query = rawQuery.trim();
    if (!query || isStreaming.value) return;

    const history = messages.value
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.text && !m.isError)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    messages.value.push({ role: 'user', text: query });
    const assistantMsg = {
      role: 'assistant',
      text: '',
      statusText: 'Analyzing intent...',
      tools: [],
      mode: null,
      provider: null,
      isError: false,
    };
    messages.value.push(assistantMsg);
    // Keep reference to the reactive proxy object inside `messages.value`
    const reactiveAssistant = messages.value[messages.value.length - 1];
    onMessagesUpdated?.(messages.value);

    isStreaming.value = true;
    activeToolName.value = null;
    abortController = new AbortController();

    // Smooth adaptive typewriter queue (ChatGPT-like streaming cadence)
    let typingQueue = '';
    let streamFinished = false;

    const startTypingLoop = () => {
      if (typingTimer) return;
      typingTimer = setInterval(() => {
        if (typingQueue.length === 0) {
          if (streamFinished) {
            stopTypingTimer();
          }
          return;
        }
        // Adaptive chunk size so short replies type smoothly & big bursts never lag behind
        const charsPerTick = typingQueue.length > 160
          ? Math.ceil(typingQueue.length / 18)
          : typingQueue.length > 60
            ? 5
            : 2;
        reactiveAssistant.text += typingQueue.slice(0, charsPerTick);
        typingQueue = typingQueue.slice(charsPerTick);
      }, 16);
    };

    const waitForTypingDrain = () =>
      new Promise((resolve) => {
        streamFinished = true;
        if (typingQueue.length === 0) {
          stopTypingTimer();
          return resolve();
        }
        activeDrainResolve = resolve;
        startTypingLoop();
      });

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (activeApiKey.value) {
        headers['x-provider-api-key'] = activeApiKey.value;
      }

      const response = await fetch('/api/agent/stream', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: query,
          provider: activeProvider.value,
          model: activeModel.value,
          history,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${response.status}`);
      }

      if (!response.body) {
        throw new Error('Empty stream received from server.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() || '';

        for (const block of blocks) {
          if (!block.trim()) continue;
          const lines = block.split(/\r?\n/);
          let event = '';
          const dataLines = [];

          for (const line of lines) {
            if (line.startsWith('event:')) event = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }

          if (dataLines.length === 0) continue;

          try {
            const data = JSON.parse(dataLines.join('\n'));
            if (event === 'status') {
              reactiveAssistant.statusText = data.message || '';
            } else if (event === 'token') {
              if (data.text) {
                typingQueue += data.text;
                startTypingLoop();
              }
            } else if (event === 'tool_start') {
              activeToolName.value = data.name;
              reactiveAssistant.statusText = `Calling ${data.name}...`;
            } else if (event === 'tool_result') {
              reactiveAssistant.tools.push({
                name: data.name,
                args: data.args || {},
                result: data.result,
                latencyMs: data.latencyMs,
                expanded: false,
              });
              activeToolName.value = null;
            } else if (event === 'done') {
              reactiveAssistant.mode = data.mode || null;
              reactiveAssistant.provider = data.provider || activeProvider.value;
              reactiveAssistant.statusText = '';
            } else if (event === 'error') {
              typingQueue = '';
              stopTypingTimer();
              reactiveAssistant.isError = true;
              reactiveAssistant.statusText = '';
              reactiveAssistant.text = data.message || 'An error occurred while running the agent.';
            }
          } catch {
            // Skip malformed SSE event frame
          }
        }
      }

      if (!reactiveAssistant.isError) {
        await waitForTypingDrain();
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        typingQueue = '';
        stopTypingTimer();
        reactiveAssistant.isError = true;
        reactiveAssistant.text = err.message || 'Connection error. Please check that the backend server is running.';
      } else if (typingQueue.length > 0) {
        stopTypingTimer();
        typingQueue = '';
      }
    } finally {
      stopTypingTimer();
      isStreaming.value = false;
      activeToolName.value = null;
      abortController = null;
      onMessagesUpdated?.(messages.value);
    }
  };

  return {
    messages,
    isStreaming,
    activeToolName,
    sendMessage,
    stopGeneration,
    clearChat,
    loadMessages,
  };
}
