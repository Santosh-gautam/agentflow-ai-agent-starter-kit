/**
 * Zero-dependency XSS-safe Markdown renderer.
 * Always escapes raw HTML entities BEFORE applying safe markdown formatting,
 * and only permits http(s) links with `rel="noopener noreferrer"`.
 */

const escapeHtml = (input) =>
  String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const sanitizeUrl = (rawUrl) => {
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
};

const renderInline = (escapedLine) => {
  const codeSpans = [];
  let text = escapedLine.replace(/`([^`]+)`/g, (_match, code) => {
    const idx = codeSpans.length;
    codeSpans.push(
      `<code class="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-xs">${code}</code>`
    );
    return `\u0000CODE_${idx}\u0000`;
  });

  // Safe markdown links: [label](https://...)
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (full, label, href) => {
    const safeHref = sanitizeUrl(href.replace(/&amp;/g, '&'));
    if (!safeHref) return full;
    return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" class="text-blue-400 hover:text-blue-300 underline underline-offset-2">${label}</a>`;
  });

  text = text
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="text-white font-bold">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em class="text-slate-300 italic">$1</em>');

  return text.replace(/\u0000CODE_(\d+)\u0000/g, (_m, i) => codeSpans[Number(i)] || '');
};

export const renderSafeMarkdown = (rawText) => {
  if (!rawText) return '';

  const normalized = String(rawText).replace(/\r\n/g, '\n');
  const codeBlocks = [];

  // Extract fenced code blocks before escaping line-by-line
  const withoutFences = normalized.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_m, lang, code) => {
    const idx = codeBlocks.length;
    const safeLang = escapeHtml(lang || '');
    const safeCode = escapeHtml(code.replace(/\n$/, ''));
    codeBlocks.push(
      `<pre class="my-2 p-3 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto text-xs font-mono text-cyan-200"${safeLang ? ` data-lang="${safeLang}"` : ''}><code>${safeCode}</code></pre>`
    );
    return `\u0000BLOCK_${idx}\u0000`;
  });

  const lines = withoutFences.split('\n');
  const htmlParts = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (/^\u0000BLOCK_(\d+)\u0000$/.test(trimmed)) {
      closeList();
      htmlParts.push(trimmed);
      continue;
    }

    const escaped = escapeHtml(rawLine);

    if (!trimmed) {
      closeList();
      htmlParts.push('<div class="h-2"></div>');
      continue;
    }

    if (escaped.startsWith('### ')) {
      closeList();
      htmlParts.push(`<h4 class="text-sm font-bold text-white mt-3 mb-1">${renderInline(escaped.slice(4))}</h4>`);
      continue;
    }

    if (escaped.startsWith('## ')) {
      closeList();
      htmlParts.push(`<h3 class="text-base font-black text-white mt-4 mb-1.5">${renderInline(escaped.slice(3))}</h3>`);
      continue;
    }

    if (escaped.startsWith('# ')) {
      closeList();
      htmlParts.push(`<h2 class="text-lg font-black text-white mt-4 mb-2">${renderInline(escaped.slice(2))}</h2>`);
      continue;
    }

    if (escaped.startsWith('&gt; ')) {
      closeList();
      htmlParts.push(
        `<blockquote class="border-l-2 border-blue-500 pl-3 py-1 my-2 bg-blue-500/5 text-slate-300 text-xs italic rounded-r-lg">${renderInline(escaped.slice(5))}</blockquote>`
      );
      continue;
    }

    if (/^[-*]\s+/.test(escaped)) {
      if (!inList) {
        htmlParts.push('<ul class="list-disc list-inside space-y-1 my-1.5 text-slate-200">');
        inList = true;
      }
      htmlParts.push(`<li>${renderInline(escaped.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }

    closeList();
    htmlParts.push(`<p class="leading-relaxed">${renderInline(escaped)}</p>`);
  }

  closeList();

  return htmlParts
    .join('')
    .replace(/\u0000BLOCK_(\d+)\u0000/g, (_m, i) => codeBlocks[Number(i)] || '');
};

/**
 * Converts Markdown into clean plain text for clipboard copy.
 * Removes bold/italic/heading/blockquote markers and code fences while preserving
 * line breaks, list bullets, and code contents cleanly.
 */
export const toPlainCopyText = (rawText) => {
  if (!rawText) return '';

  return String(rawText)
    .replace(/\r\n/g, '\n')
    // Preserve code block body while dropping ```lang fences
    .replace(/```[a-zA-Z0-9_-]*\n?([\s\S]*?)```/g, (_m, code) => code.replace(/\n$/, ''))
    // Convert markdown links [label](url) -> label (url)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1 ($2)')
    // Strip heading and blockquote markers
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    // Strip bold, italic, underline, strikethrough, and inline code markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    // Tidy up any stray unmatched emphasis stars
    .replace(/\*\*/g, '')
    // Keep clean paragraph spacing
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

/**
 * Converts Markdown + emoji-rich text into clean plain prose for SpeechSynthesis.
 * Strips emojis/pictographs, variation selectors, markdown syntax, and raw URLs
 * while preserving Latin, Devanagari (Hindi), numbers, and natural punctuation.
 */
export const toSpeakableText = (rawText) => {
  if (!rawText) return '';

  return String(rawText)
    // Remove fenced code blocks completely
    .replace(/```[\s\S]*?```/g, ' ')
    // Keep only link label from [label](url)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    // Remove bare URLs
    .replace(/https?:\/\/\S+/gi, ' ')
    // Remove emojis, pictographs, regional flags, keycaps, ZWJ, and variation selectors
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}\uFE0E\uFE0F\u200D\u20E3]/gu, '')
    // Remove markdown headings, blockquotes, list markers, emphasis, and backticks
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+])\s+/gm, '')
    .replace(/[*_`~]/g, '')
    // Replace slashes/pipes/middots with brief pauses
    .replace(/[|·•]/g, ', ')
    // Remove stray brackets/symbols that TTS reads awkwardly
    .replace(/[<>{}[\]]/g, ' ')
    // Convert newlines to natural pauses
    .replace(/\r?\n+/g, '. ')
    // Collapse duplicate spaces and punctuation
    .replace(/\.{2,}/g, '.')
    .replace(/\.\s*\./g, '.')
    .replace(/\s+/g, ' ')
    .replace(/^\s*[.,;:]+\s*/, '')
    .trim();
};
