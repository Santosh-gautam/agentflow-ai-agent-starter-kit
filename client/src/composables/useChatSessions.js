import { computed, ref } from 'vue';

const STORAGE_KEY = 'agentflow_chat_sessions_v1';
const MAX_SESSIONS = 50;
const MAX_TITLE_LENGTH = 46;

const createId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12);
  }
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
};

export const generateChatTitle = (firstPrompt) => {
  const clean = String(firstPrompt || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'New Chat';
  return clean.length > MAX_TITLE_LENGTH ? `${clean.slice(0, MAX_TITLE_LENGTH).trim()}…` : clean;
};

const loadSessions = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s) => s && typeof s.id === 'string' && Array.isArray(s.messages))
      .slice(0, MAX_SESSIONS)
      .map((s) => ({
        id: s.id,
        title: typeof s.title === 'string' && s.title.trim() ? s.title.trim() : 'Untitled Chat',
        messages: s.messages.map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          text: typeof m.text === 'string' ? m.text : '',
          statusText: '',
          tools: Array.isArray(m.tools) ? m.tools : [],
          mode: m.mode || null,
          provider: m.provider || null,
          isError: Boolean(m.isError),
        })),
        provider: s.provider || 'gemini',
        model: s.model || 'gemini-3.8-flash',
        createdAt: s.createdAt || new Date().toISOString(),
        updatedAt: s.updatedAt || new Date().toISOString(),
      }));
  } catch {
    return [];
  }
};

export function useChatSessions() {
  const sessions = ref(loadSessions());

  const persist = () => {
    try {
      const trimmed = sessions.value.slice(0, MAX_SESSIONS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Storage quota exceeded — ignore gracefully
    }
  };

  const sortedSessions = computed(() =>
    [...sessions.value].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
  );

  const findSession = (id) => sessions.value.find((s) => s.id === id) || null;

  const createSession = ({ firstPrompt, provider, model }) => {
    const now = new Date().toISOString();
    const session = {
      id: createId(),
      title: generateChatTitle(firstPrompt),
      messages: [],
      provider: provider || 'gemini',
      model: model || 'gemini-3.8-flash',
      createdAt: now,
      updatedAt: now,
    };
    sessions.value = [session, ...sessions.value].slice(0, MAX_SESSIONS);
    persist();
    return session;
  };

  const syncSessionMessages = (id, messagesList, { provider, model } = {}) => {
    const target = findSession(id);
    if (!target) return;
    target.messages = messagesList.map((m) => ({
      role: m.role,
      text: m.text || '',
      statusText: '',
      tools: Array.isArray(m.tools)
        ? m.tools.map((t) => ({ ...t, expanded: false }))
        : [],
      mode: m.mode || null,
      provider: m.provider || null,
      isError: Boolean(m.isError),
    }));
    if (provider) target.provider = provider;
    if (model) target.model = model;
    target.updatedAt = new Date().toISOString();
    persist();
  };

  const renameSession = (id, newTitle) => {
    const target = findSession(id);
    const clean = String(newTitle || '').trim();
    if (!target || !clean) return false;
    target.title = clean.slice(0, 80);
    target.updatedAt = new Date().toISOString();
    persist();
    return true;
  };

  const deleteSession = (id) => {
    sessions.value = sessions.value.filter((s) => s.id !== id);
    persist();
  };

  const clearAllSessions = () => {
    sessions.value = [];
    persist();
  };

  return {
    sessions,
    sortedSessions,
    findSession,
    createSession,
    syncSessionMessages,
    renameSession,
    deleteSession,
    clearAllSessions,
  };
}
