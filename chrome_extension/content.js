// Multi-platform C-end conversation extractor + Hotbrain .md Auto-Injector + Star Recall
// Supports: Gemini, ChatGPT, Claude, Doubao, DeepSeek (with graceful fallback)

(() => {
  const BRIDGE_SCRIPT_VER = '1.7.1';
  if (window.__HAJIMI_C_BRIDGE_VER === BRIDGE_SCRIPT_VER) return;
  window.__HAJIMI_C_BRIDGE_VER = BRIDGE_SCRIPT_VER;
  window.__HAJIMI_C_BRIDGE_LOADED = true;

  function detectPlatform() {
    const h = location.hostname.toLowerCase();
    if (h.includes('gemini.google.com')) return 'gemini';
    if (h.includes('aistudio.google.com')) return 'aistudio';
    if (h.includes('chatgpt.com') || h.includes('openai.com')) return 'chatgpt';
    if (h.includes('claude.ai')) return 'claude';
    if (h.includes('doubao.com')) return 'doubao';
    if (h.includes('deepseek.com')) return 'deepseek';
    if (h.includes('kimi.com') || h.includes('kimi.moonshot.cn')) return 'kimi';
    if (h.includes('qianwen.com')) return 'qianwen';
    if (h.includes('yuanbao.tencent.com')) return 'yuanbao';
    if (h.includes('grok.com')) return 'grok';
    if (h.includes('chatglm.cn')) return 'chatglm';
    if (h.includes('yiyan.baidu.com') || h.includes('ernie.baidu.com')) return 'yiyan';
    if (h.includes('metaso.cn')) return 'metaso';
    if (h.includes('chat.mistral.ai') || h.includes('mistral.ai')) return 'mistral';
    if (h.includes('chat.z.ai') || h === 'z.ai') return 'zai';
    if (h.includes('notebooklm.google.com')) return 'notebooklm';
    if (h.includes('minimaxi.com') || h.includes('minimax.io') || h.includes('hailuoai.com')) return 'minimax';
    if (h.includes('arena.ai') || h.includes('lmarena.ai')) return 'arena';
    if (h.includes('perplexity.ai')) return 'perplexity';
    if (h.includes('poe.com')) return 'poe';
    if (h.includes('stepfun.com')) return 'stepfun';
    return 'web';
  }

  function extractChatId(platform) {
    const p = location.pathname || '';
    if (platform === 'gemini') {
      const m = p.match(/\/app\/([a-zA-Z0-9_-]+)/) || p.match(/\/gem\/[^/]+\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'aistudio') {
      const m = p.match(/\/prompts\/([a-zA-Z0-9_-]+)/) || p.match(/\/app\/prompts\/([a-zA-Z0-9_-]+)/);
      if (m && m[1] !== 'new_chat') return m[1];
    } else if (platform === 'chatgpt') {
      const m = p.match(/\/c\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'claude') {
      const m = p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'doubao') {
      const m = p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'deepseek') {
      const m = p.match(/\/a\/chat\/s\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'kimi') {
      const m = p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'qianwen') {
      const m = p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'yuanbao') {
      const m = p.match(/\/chat\/[^/]+\/([a-zA-Z0-9_-]+)/) || p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'grok') {
      const m = p.match(/\/c\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'chatglm') {
      const m = p.match(/\/main\/[^/]+\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'yiyan') {
      const m = p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'metaso') {
      const m = p.match(/\/search\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'mistral') {
      const m = p.match(/\/(?:chat|work)\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'zai') {
      const m = p.match(/\/c\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'notebooklm') {
      const m = p.match(/\/notebook\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'minimax') {
      const m = p.match(/\/(?:chat|agent)\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'perplexity') {
      const m = p.match(/\/search\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'poe') {
      const m = p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    } else if (platform === 'stepfun') {
      const m = p.match(/\/chats\/([a-zA-Z0-9_-]+)/) || p.match(/\/chat\/([a-zA-Z0-9_-]+)/);
      if (m) return m[1];
    }
    return 'page_' + btoa(unescape(encodeURIComponent((location.pathname + '_' + document.title).slice(0, 48)))).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16);
  }

  function isBlankChatUrl(platform) {
    const p = (location.pathname || '/').replace(/\/+$/, '') || '/';
    if (platform === 'gemini') return p === '/app' || p === '/' || /^\/u\/\d+\/app$/.test(p);
    if (platform === 'aistudio') return p === '/' || p === '/prompts/new_chat' || p === '/app/prompts/new_chat';
    if (platform === 'chatgpt') return p === '/' || p === '/new';
    if (platform === 'claude') return p === '/' || p === '/new';
    if (platform === 'doubao') return p === '/chat' || p === '/';
    if (platform === 'deepseek') return p === '/' || p === '/a/chat';
    if (platform === 'kimi') return p === '/' || p === '/chat';
    if (platform === 'qianwen') return p === '/' || p === '/chat';
    if (platform === 'yuanbao') return p === '/' || p === '/chat' || /^\/chat\/[^/]+$/.test(p);
    if (platform === 'grok') return p === '/';
    if (platform === 'chatglm') return p === '/' || p === '/main/alltoolsdetail';
    if (platform === 'yiyan') return p === '/';
    if (platform === 'metaso') return p === '/';
    if (platform === 'mistral') return p === '/' || p === '/chat' || p === '/work';
    if (platform === 'zai') return p === '/';
    if (platform === 'minimax') return p === '/' || p === '/chat';
    if (platform === 'arena') return p === '/';
    if (platform === 'perplexity') return p === '/';
    if (platform === 'stepfun') return p === '/' || p === '/chats';
    return false;
  }

  function extractCleanText(root) {
    if (!root) return '';
    const clone = root.cloneNode(true);
    // Strip UI buttons, icons, hidden thinking panels & screen-reader duplicates.
    // NOTE: Do NOT strip [aria-hidden="true"] globally — Gemini renders visible user
    // <p class="query-text-line" aria-hidden="true"> paired with .cdk-visually-hidden!
    clone.querySelectorAll('button, mat-icon, svg, script, style, model-thoughts, ms-thought-chunk, .thought-container, .thought-panel, .think-container, .thinking-container, .segment-think, [class*="think-content"], [class*="thought-content"], .turn-role-label, .cdk-visually-hidden, .screen-reader-user-query-label, [data-test-id="thought-section"]').forEach((el) => el.remove());
    clone.querySelectorAll('pre').forEach((pre) => {
      const codeEl = pre.querySelector('code');
      const raw = (codeEl ? codeEl.innerText : pre.innerText) || pre.textContent || '';
      const langMatch = codeEl ? (codeEl.className || '').match(/language-([a-zA-Z0-9_+-]+)/) : null;
      const lang = langMatch ? langMatch[1] : '';
      const marker = document.createTextNode(`\n\`\`\`${lang}\n${raw.trim()}\n\`\`\`\n`);
      pre.replaceWith(marker);
    });
    clone.querySelectorAll('br').forEach((br) => br.replaceWith(document.createTextNode('\n')));
    clone.querySelectorAll('p, li').forEach((blk) => blk.appendChild(document.createTextNode('\n')));
    return (clone.innerText || clone.textContent || '').replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  async function imgElementToDataUrl(img) {
    const src = img.currentSrc || img.src || '';
    if (!src) return null;
    if (src.startsWith('data:image/')) return src;
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    if ((w > 0 && w < 64) || (h > 0 && h < 64)) return null;

    try {
      const resp = await fetch(src, { credentials: 'include' });
      if (resp.ok) {
        const blob = await resp.blob();
        if (blob.type.startsWith('image/') && blob.size >= 128 && blob.size <= 12 * 1024 * 1024) {
          return await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          });
        }
      }
    } catch (_) {}

    try {
      if (img.complete && img.naturalWidth >= 64) {
        const c = document.createElement('canvas');
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL('image/png');
      }
    } catch (_) {}

    return null;
  }

  async function extractImagesFromNode(node, includeData) {
    const imgs = Array.from(node.querySelectorAll('img'));
    const out = [];
    const seenSrc = new Set();
    for (const img of imgs) {
      const src = img.currentSrc || img.src || '';
      if (!src || seenSrc.has(src)) continue;
      if (src.includes('googleusercontent.com/a/') || src.includes('lh3.googleusercontent.com/a/')) continue;
      if (src.includes('drive-thirdparty.googleusercontent.com') || img.classList.contains('luminous-file-icon')) continue;
      const alt = (img.alt || '').trim();
      if (/avatar|profile|logo|icon/i.test(alt) && (img.naturalWidth || 0) < 120) continue;
      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      if ((w > 0 && w < 64) || (h > 0 && h < 64)) continue;

      seenSrc.add(src);
      const item = { src, alt };
      if (includeData) {
        const dataUrl = await imgElementToDataUrl(img);
        if (dataUrl) item.data_url = dataUrl;
      }
      out.push(item);
    }
    return out;
  }

  function collectTurnNodes(platform) {
    const turns = [];
    if (platform === 'gemini') {
      const nodes = document.querySelectorAll('user-query, model-response');
      if (nodes.length > 0) {
        nodes.forEach((n) => {
          const tag = n.tagName.toLowerCase();
          if (tag === 'user-query') {
            const inner = n.querySelector('.query-text') || n.querySelector('[data-test-id="user-query"]') || n.querySelector('.user-query-container') || n;
            turns.push({ role: 'user', node: inner, mediaNode: n });
          } else {
            const inner = n.querySelector('message-content') || n.querySelector('.model-response-text') || n.querySelector('.markdown') || n;
            turns.push({ role: 'assistant', node: inner, mediaNode: n });
          }
        });
        return turns;
      }
    }
    if (platform === 'aistudio') {
      const turnsEl = document.querySelectorAll('ms-chat-turn');
      if (turnsEl.length > 0) {
        turnsEl.forEach((n) => {
          const cont = n.querySelector('.chat-turn-container, [data-turn-role]') || n;
          const roleAttr = (cont.getAttribute('data-turn-role') || '').toLowerCase();
          const cls = (cont.className || '').toString().toLowerCase();
          const isUser = roleAttr === 'user' || cls.includes('user') || Boolean(n.querySelector('.user-prompt-container, [data-turn-role="User"]'));
          const isModel = roleAttr === 'model' || cls.includes('model') || Boolean(n.querySelector('.model-prompt-container, [data-turn-role="Model"]'));
          if (!isUser && !isModel) return;
          const inner = n.querySelector('.turn-content, .user-prompt-container, .model-prompt-container, ms-cmark-node') || cont;
          turns.push({ role: isUser ? 'user' : 'assistant', node: inner, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
      const roleNodes = document.querySelectorAll('[data-turn-role]');
      if (roleNodes.length > 0) {
        roleNodes.forEach((n) => {
          const r = (n.getAttribute('data-turn-role') || '').toLowerCase() === 'user' ? 'user' : 'assistant';
          const inner = n.querySelector('.turn-content, ms-cmark-node') || n;
          turns.push({ role: r, node: inner, mediaNode: n });
        });
        return turns;
      }
    }
    if (platform === 'chatgpt') {
      const nodes = document.querySelectorAll('[data-message-author-role]');
      if (nodes.length > 0) {
        nodes.forEach((n) => {
          const r = n.getAttribute('data-message-author-role') === 'user' ? 'user' : 'assistant';
          turns.push({ role: r, node: n, mediaNode: n });
        });
        return turns;
      }
    }
    if (platform === 'claude') {
      const nodes = document.querySelectorAll('[data-testid="user-message"], .font-claude-message, [data-is-streaming]');
      if (nodes.length > 0) {
        nodes.forEach((n) => {
          const isUser = n.matches('[data-testid="user-message"]');
          turns.push({ role: isUser ? 'user' : 'assistant', node: n, mediaNode: n });
        });
        return turns;
      }
    }
    if (platform === 'doubao') {
      const nodes = document.querySelectorAll('[data-testid="send_message"], [data-testid="receive_message"]');
      if (nodes.length > 0) {
        nodes.forEach((n) => {
          const isUser = n.getAttribute('data-testid') === 'send_message';
          turns.push({ role: isUser ? 'user' : 'assistant', node: n, mediaNode: n });
        });
        return turns;
      }
    }
    if (platform === 'deepseek') {
      const nodes = document.querySelectorAll('.fbb737a4, .ds-markdown');
      if (nodes.length > 0) {
        nodes.forEach((n) => {
          const isUser = n.classList.contains('fbb737a4');
          turns.push({ role: isUser ? 'user' : 'assistant', node: n, mediaNode: n });
        });
        return turns;
      }
    }
    if (platform === 'kimi') {
      const items = document.querySelectorAll('.chat-content-item, .segment-user, .segment-assistant');
      if (items.length > 0) {
        const filtered = Array.from(items).filter((el) => !el.parentElement || !el.parentElement.closest('.chat-content-item'));
        filtered.forEach((n) => {
          const cls = (n.className || '').toString().toLowerCase();
          const isUser = cls.includes('user') || Boolean(n.querySelector('.segment-user, .user-content, .chat-content-item-user'));
          const inner = isUser
            ? (n.querySelector('.user-content, .segment-content-box, .segment-content') || n)
            : (n.querySelector('.markdown-container, .markdown, .segment-content-box, .segment-content') || n);
          turns.push({ role: isUser ? 'user' : 'assistant', node: inner, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
    }
    if (platform === 'yuanbao') {
      const items = document.querySelectorAll('.agent-chat__list__item, [class*="agent-chat__bubble"], [class*="hyc-component-list__item"]');
      if (items.length > 0) {
        const filtered = Array.from(items).filter((el) => !el.parentElement || !el.parentElement.closest('.agent-chat__list__item, [class*="hyc-component-list__item"]'));
        filtered.forEach((n) => {
          const cls = (n.className || '').toString().toLowerCase();
          const isUser = cls.includes('human') || cls.includes('user') || Boolean(n.querySelector('[class*="human"], [class*="user"]'));
          const inner = n.querySelector('.hyc-content-md, .markdown, [class*="content-text"], [class*="bubble__content"]') || n;
          turns.push({ role: isUser ? 'user' : 'assistant', node: inner, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
    }
    if (platform === 'qianwen') {
      const items = document.querySelectorAll('[class*="questionItem"], [class*="answerItem"], [class*="chat-item"]');
      if (items.length > 0) {
        const filtered = Array.from(items).filter((el) => !el.parentElement || !el.parentElement.closest('[class*="questionItem"], [class*="answerItem"]'));
        filtered.forEach((n) => {
          const cls = (n.className || '').toString().toLowerCase();
          const isUser = cls.includes('question') || cls.includes('user');
          const inner = n.querySelector('.tongyi-markdown, .markdown, [class*="content"]') || n;
          turns.push({ role: isUser ? 'user' : 'assistant', node: inner, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
    }
    if (platform === 'grok') {
      const items = document.querySelectorAll('.message-bubble, [data-testid*="message"]');
      if (items.length > 0) {
        items.forEach((n, idx) => {
          const cls = ((n.className || '') + ' ' + (n.parentElement ? n.parentElement.className || '' : '')).toLowerCase();
          const isUser = cls.includes('items-end') || cls.includes('justify-end') || cls.includes('user') || (idx % 2 === 0 && !cls.includes('assistant'));
          turns.push({ role: isUser ? 'user' : 'assistant', node: n, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
    }
    if (platform === 'mistral') {
      const items = document.querySelectorAll('[data-message-author-role], [data-testid*="message"], [data-message-id]');
      if (items.length > 0) {
        const top = Array.from(items).filter((el) => !el.closest('nav, aside') && !Array.from(items).some((o) => o !== el && o.contains(el)));
        top.forEach((n, idx) => {
          const attr = (n.getAttribute('data-message-author-role') || n.getAttribute('data-testid') || '').toLowerCase();
          const cls = (n.className || '').toString().toLowerCase();
          const isUser = attr.includes('user') || cls.includes('user') || cls.includes('justify-end') || (!attr.includes('assistant') && idx % 2 === 0);
          turns.push({ role: isUser ? 'user' : 'assistant', node: n, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
    }
    if (platform === 'zai' || platform === 'chatglm') {
      const items = document.querySelectorAll('[id^="message-"], .chat-user, .chat-assistant, [class*="user-message"], [class*="assistant-message"], .markdown-prose');
      if (items.length > 0) {
        const top = Array.from(items).filter((el) => !el.closest('nav, aside') && !Array.from(items).some((o) => o !== el && o.contains(el)));
        top.forEach((n, idx) => {
          const cls = ((n.className || '') + ' ' + (n.id || '')).toLowerCase();
          const isUser = cls.includes('user') || cls.includes('human') || cls.includes('question') || (!cls.includes('assistant') && !cls.includes('markdown-prose') && idx % 2 === 0);
          turns.push({ role: isUser ? 'user' : 'assistant', node: n, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
    }
    if (platform === 'notebooklm') {
      const items = document.querySelectorAll('chat-message, .from-user-container, .to-user-container, [class*="message-card"]');
      if (items.length > 0) {
        const top = Array.from(items).filter((el) => !Array.from(items).some((o) => o !== el && o.contains(el)));
        top.forEach((n, idx) => {
          const cls = ((n.className || '') + ' ' + (n.innerHTML.slice(0, 120))).toLowerCase();
          const isUser = cls.includes('from-user') || cls.includes('user-query') || (!cls.includes('to-user') && idx % 2 === 0);
          turns.push({ role: isUser ? 'user' : 'assistant', node: n, mediaNode: n });
        });
        if (turns.length > 0) return turns;
      }
    }
    const scope = document.querySelector('main, [role="main"]') || document.body;
    const generic = Array.from(scope.querySelectorAll(
      '[data-message-author-role], [data-message-id], [data-testid*="message"], [data-role="user"], [data-role="assistant"], ' +
      'article, .message, .chat-message, [class*="chat-item"], [class*="message-item"], [class*="dialogue-item"], ' +
      '[class*="message-bubble"], [class*="chat-turn"], [class*="conversation-turn"], .markdown-body, .prose'
    )).filter((el) => {
      if (el.closest('nav, aside, header, footer, [role="navigation"], [role="dialog"]')) return false;
      if (el.offsetParent === null) return false;
      const txt = (el.innerText || '').trim();
      return txt.length >= 2;
    });
    const topGeneric = generic.filter((el) => !generic.some((other) => other !== el && other.contains(el)));
    topGeneric.forEach((n, idx) => {
      const attr = (n.getAttribute('data-message-author-role') || n.getAttribute('data-role') || n.getAttribute('data-testid') || '').toLowerCase();
      const cls = ((n.className || '') + ' ' + (n.parentElement ? n.parentElement.className || '' : '')).toLowerCase();
      const isUser = attr.includes('user') || cls.includes('user') || cls.includes('human') || cls.includes('send') || cls.includes('question') || cls.includes('justify-end') || cls.includes('items-end');
      const isAsst = attr.includes('assistant') || attr.includes('model') || cls.includes('assistant') || cls.includes('model') || cls.includes('bot') || cls.includes('answer') || cls.includes('markdown') || cls.includes('prose');
      const role = isUser ? 'user' : (isAsst ? 'assistant' : (idx % 2 === 0 ? 'user' : 'assistant'));
      turns.push({ role, node: n, mediaNode: n });
    });
    return turns;
  }

  async function extractConversation(includeImageData = false) {
    const platform = detectPlatform();
    const chatId = extractChatId(platform);
    const rawTitle = (document.title || '').replace(/\s*[-–|]\s*(Google\s*)?(AI\s*Studio|Gemini|ChatGPT|Claude|豆包|DeepSeek|Kimi|千问|腾讯元宝|元宝|Grok|智谱清言|文心一言|秘塔AI搜索|秘塔搜索).*$/i, '').trim();
    const turnNodes = collectTurnNodes(platform);
    const messages = [];
    for (const item of turnNodes) {
      let text = extractCleanText(item.node);
      if (item.role === 'user' && item.mediaNode) {
        const fileNames = Array.from(item.mediaNode.querySelectorAll('[data-test-id="uploaded-file"] button[aria-label]'))
          .map((el) => (el.getAttribute('aria-label') || '').trim())
          .filter(Boolean);
        const uniqFiles = [...new Set(fileNames)];
        if (uniqFiles.length > 0 && !text.includes(uniqFiles[0])) {
          const fileTag = uniqFiles.map((fn) => `[附件: ${fn}]`).join(' ');
          text = text ? `${fileTag}\n${text}` : fileTag;
        }
      }
      const images = await extractImagesFromNode(item.mediaNode || item.node, includeImageData);
      if (!text && images.length === 0) continue;
      messages.push({ role: item.role, text, images });
    }
    return {
      platform,
      chat_id: chatId,
      title: rawTitle || `${platform}_chat`,
      url: location.href,
      messages,
    };
  }

  // ===========================================================================
  // INPUT EDITOR & ATTACHMENT INJECTION HELPERS (NEVER CLICKS SEND!)
  // ===========================================================================
  function isLikelySearchInput(el) {
    if (!el) return true;
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'search' || type === 'hidden' || type === 'checkbox' || type === 'radio') return true;
    const hint = `${el.getAttribute('placeholder') || ''} ${el.getAttribute('aria-label') || ''} ${el.name || ''} ${el.id || ''}`.toLowerCase();
    if (el.closest('nav, aside, header, [role="search"]')) return true;
    if (/(^|\s)(search|搜索历史|搜索对话|查找)/.test(hint) && !/(ask|prompt|message|type|输入|提问|发消息)/.test(hint)) return true;
    return false;
  }

  function findChatEditor() {
    const selectors = [
      'rich-textarea .ql-editor[contenteditable="true"]',
      'div.ql-editor[contenteditable="true"]',
      'ms-autosize-textarea textarea',
      'textarea[aria-label*="Prompt"]',
      'textarea[aria-label*="Type something"]',
      '#prompt-textarea',
      'div.ProseMirror[contenteditable="true"]',
      '.tiptap[contenteditable="true"]',
      '[data-lexical-editor="true"]',
      'textarea[data-testid="chat_input_input"]',
      'div[contenteditable="true"][role="textbox"]',
      '[contenteditable="true"][data-placeholder]',
      'textarea[placeholder]',
      '[contenteditable="true"]',
      'textarea',
    ];
    const candidates = [];
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        if (el.offsetParent === null || isLikelySearchInput(el)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 120 || rect.height < 18) continue;
        candidates.push({ el, score: rect.width * Math.min(rect.height, 200) + rect.top * 4 });
      }
      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score);
        return candidates[0].el;
      }
    }
    return document.querySelector('[contenteditable="true"], textarea');
  }

  function getEditorText(el) {
    if (!el) return '';
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') return (el.value || '').trim();
    return (el.innerText || el.textContent || '').trim();
  }

  function setOrPrependEditorText(el, prefixText, onlyIfEmpty = false) {
    if (!el || !prefixText) return false;
    const existing = getEditorText(el);
    if (onlyIfEmpty && existing.length > 0) return false;
    const combined = existing ? `${prefixText}\n${existing}` : prefixText;

    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')
        || Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      if (proto && proto.set) proto.set.call(el, combined);
      else el.value = combined;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    // Contenteditable (Gemini Quill / Claude ProseMirror / ChatGPT)
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (!document.execCommand('insertText', false, combined)) {
        el.textContent = combined;
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: combined }));
      return true;
    } catch (_) {
      el.textContent = combined;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
  }

  function findCompatibleFileInput() {
    const inputs = Array.from(document.querySelectorAll('input[type="file"]'));
    if (!inputs.length) return null;
    const exact = inputs.find((inp) => {
      const acc = (inp.getAttribute('accept') || '').toLowerCase().trim();
      if (!acc || acc.includes('*/*') || acc.includes('.md') || acc.includes('.txt') || acc.includes('text/')) return true;
      return false;
    });
    if (exact) return exact;
    return inputs.find((inp) => {
      const acc = (inp.getAttribute('accept') || '').toLowerCase().trim();
      if (!acc) return true;
      const parts = acc.split(',').map((s) => s.trim()).filter(Boolean);
      const onlyMedia = parts.length > 0 && parts.every((p) =>
        p.startsWith('image/') || p.startsWith('video/') || p.startsWith('audio/') ||
        /\.(png|jpe?g|webp|gif|bmp|svg|mp4|mov|webm|mp3|wav|m4a)$/.test(p)
      );
      return !onlyMedia;
    }) || null;
  }

  function findMediaFileInput(mime = '') {
    const inputs = Array.from(document.querySelectorAll('input[type="file"]'));
    if (!inputs.length) return null;
    const isVid = mime.startsWith('video/');
    const isAud = mime.startsWith('audio/');
    return (
      inputs.find((inp) => {
        const acc = (inp.getAttribute('accept') || '').toLowerCase().trim();
        if (!acc || acc.includes('*/*')) return true;
        if (isVid && (acc.includes('video/') || acc.includes('.mp4'))) return true;
        if (isAud && (acc.includes('audio/') || acc.includes('.mp3'))) return true;
        return false;
      }) || inputs.find((inp) => {
        const acc = (inp.getAttribute('accept') || '').toLowerCase().trim();
        return !acc.startsWith('image/');
      }) || null
    );
  }

  function fetchMediaBlobViaBg(url) {
    return new Promise((resolve, reject) => {
      const port = chrome.runtime.connect({ name: 'hajimi-media-stream' });
      const parts = [];
      let settled = false;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        try { port.disconnect(); } catch (_) {}
        reject(new Error(err || '拉取媒体失败'));
      };
      port.onMessage.addListener((msg) => {
        if (msg.type === 'CHUNK' && msg.b64) {
          const bin = atob(msg.b64);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          parts.push(arr);
        } else if (msg.type === 'DONE') {
          if (settled) return;
          settled = true;
          try { port.disconnect(); } catch (_) {}
          resolve(parts);
        } else if (msg.type === 'ERROR') {
          fail(msg.error);
        }
      });
      port.onDisconnect.addListener(() => {
        if (!settled) fail('后台传输通道断开，请重试');
      });
      port.postMessage({ type: 'FETCH_MEDIA', url });
    });
  }

  function attachSingleFileToPage(editor, file) {
    const inp = findMediaFileInput(file.type);
    if (inp) {
      try {
        const dt = new DataTransfer();
        dt.items.add(file);
        inp.files = dt.files;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        return 'file_input';
      } catch (_) {}
    }
    try {
      editor.focus();
      const dtPaste = new DataTransfer();
      dtPaste.items.add(file);
      const pasteEvt = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dtPaste,
      });
      editor.dispatchEvent(pasteEvt);
      if (!pasteEvt.defaultPrevented) {
        const dtDrop = new DataTransfer();
        dtDrop.items.add(file);
        const dropTarget = editor.closest('form, .input-area, .text-input-field, rich-textarea') || editor;
        dropTarget.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dtDrop }));
        dropTarget.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dtDrop }));
        dropTarget.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dtDrop }));
        return 'paste_and_drop';
      }
      return 'paste_file';
    } catch (_) {
      return 'failed';
    }
  }

  async function attachMediaItemsToChat(items) {
    const editor = findChatEditor();
    if (!editor) return { ok: false, error: '未找到聊天输入框，请确认页面已加载完' };
    if (!Array.isArray(items) || !items.length) return { ok: false, error: '请先勾选至少一个文件' };

    const files = [];
    for (const it of items) {
      showToast(`⏳ 正在装填 ${it.filename}...`, 2200);
      const chunks = await fetchMediaBlobViaBg(it.url);
      files.push(new File(chunks, it.filename, { type: it.mime || 'application/octet-stream' }));
    }

    const commonInp = findMediaFileInput(files[0].type);
    const methods = [];
    if (files.length > 1 && commonInp && commonInp.multiple) {
      try {
        const dt = new DataTransfer();
        for (const f of files) dt.items.add(f);
        commonInp.files = dt.files;
        commonInp.dispatchEvent(new Event('input', { bubbles: true }));
        commonInp.dispatchEvent(new Event('change', { bubbles: true }));
        methods.push('file_input_multi');
      } catch (_) {}
    }
    if (!methods.length) {
      for (let i = 0; i < files.length; i++) {
        methods.push(attachSingleFileToPage(editor, files[i]));
        if (i < files.length - 1) await new Promise((r) => setTimeout(r, 420));
      }
    }

    const names = files.map((f) => f.name).join(' + ');
    showToast(`🎬 已填入 ${names} · 检查附件后直接回车开聊！`, 3800);
    return { ok: true, count: files.length, methods, names: files.map((f) => f.name) };
  }

  function showToast(text, durationMs = 3600) {
    const id = '__hajimi_bridge_toast';
    let el = document.getElementById(id);
    if (el) el.remove();
    el = document.createElement('div');
    el.id = id;
    el.textContent = text;
    Object.assign(el.style, {
      position: 'fixed',
      right: '20px',
      bottom: '20px',
      zIndex: '2147483647',
      padding: '9px 14px',
      borderRadius: '10px',
      background: 'rgba(14, 15, 20, 0.94)',
      backdropFilter: 'blur(10px)',
      color: '#F2F4F8',
      border: '1px solid rgba(255, 255, 255, 0.14)',
      boxShadow: '0 12px 32px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.06)',
      fontFamily: '"PingFang SC", "Microsoft YaHei UI", sans-serif',
      fontSize: '12.5px',
      fontWeight: '600',
      letterSpacing: '0.2px',
      transition: 'opacity 0.3s ease',
      pointerEvents: 'none',
    });
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; }, durationMs);
    setTimeout(() => { el.remove(); }, durationMs + 400);
  }

  function pageHasAttachedFilename(filename) {
    const stem = filename.replace(/\.[^.]+$/, '');
    const shortStem = stem.slice(0, 12);
    const bodyText = (document.body && document.body.innerText) || '';
    if (bodyText.includes(filename) || (shortStem.length >= 6 && bodyText.includes(shortStem))) return true;
    const chips = document.querySelectorAll('[data-test-id*="file"], [class*="file-card"], [class*="attachment"], [class*="upload-file"], [aria-label*="哈基米"]');
    for (const c of chips) {
      const txt = `${c.textContent || ''} ${c.getAttribute('aria-label') || ''}`;
      if (txt.includes('哈基米') || txt.includes('.md') || txt.includes('.txt')) return true;
    }
    return false;
  }

  async function injectHotbrainIntoPage(hotbrain, opts = {}) {
    const editor = findChatEditor();
    if (!editor) {
      return { ok: false, error: '未找到当前页面的聊天输入框，请确认页面已加载完' };
    }

    const baseFilename = hotbrain.filename || '哈基米_今日热脑包.md';
    const content = hotbrain.content || '';
    let filename = baseFilename;
    let file = new File([content], filename, { type: 'text/markdown' });

    let attachMethod = 'none';
    let verifiedAttached = false;

    // Tier 1: Direct <input type="file"> if mounted
    const fileInput = findCompatibleFileInput();
    if (fileInput) {
      try {
        const acc = (fileInput.getAttribute('accept') || '').toLowerCase();
        if (acc && acc.includes('.txt') && !acc.includes('.md') && !acc.includes('*/*')) {
          filename = baseFilename.replace(/\.md$/i, '.txt');
          file = new File([content], filename, { type: 'text/plain' });
        }
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('input', { bubbles: true }));
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        attachMethod = 'file_input';
        await new Promise((r) => setTimeout(r, 380));
        verifiedAttached = (fileInput.files && fileInput.files.length > 0) || pageHasAttachedFilename(filename);
      } catch (_) {}
    }

    // Tier 2: Native ClipboardEvent('paste') + DragEvent('drop') on focused editor, then VERIFY DOM!
    if (!verifiedAttached) {
      try {
        editor.focus();
        const dtPaste = new DataTransfer();
        dtPaste.items.add(file);
        const pasteEvt = new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          clipboardData: dtPaste,
        });
        editor.dispatchEvent(pasteEvt);

        if (!pasteEvt.defaultPrevented) {
          const dtDrop = new DataTransfer();
          dtDrop.items.add(file);
          const dropTarget = editor.closest('form, .input-area, .text-input-field, rich-textarea, main') || editor;
          dropTarget.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dtDrop }));
          dropTarget.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dtDrop }));
          dropTarget.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dtDrop }));
        }
        await new Promise((r) => setTimeout(r, 480));
        if (pageHasAttachedFilename(filename)) {
          attachMethod = pasteEvt.defaultPrevented ? 'paste_file' : 'paste_and_drop';
          verifiedAttached = true;
        }
      } catch (_) {}
    }

    // Tier 3: Honest inline pure-text fallback when the site blocks programmatic file upload
    if (!verifiedAttached) {
      const inlineTxt = hotbrain.inline_text || (content.slice(0, 9000) + '\n\n---\n下面是我要跟你说的话：\n');
      const okFill = setOrPrependEditorText(editor, inlineTxt, false);
      if (!okFill) {
        return { ok: false, error: '当前页面输入框拒绝自动写入，请检查焦点后重试' };
      }
      if (opts.showToast !== false) {
        showToast(`🐾 该站不支持自动挂文件，已直填浓缩记忆（${hotbrain.inline_kb || hotbrain.size_kb} KB），直接打字回车开聊！`, 4200);
      }
      return {
        ok: true,
        method: 'inline_text',
        filename: '纯文本浓缩记忆',
        size_kb: hotbrain.inline_kb || hotbrain.size_kb,
      };
    }

    // Fill gentle 1-line starter hint ONLY if editor is currently empty (never overwrites user typing, never sends!)
    if (hotbrain.prompt_hint && !opts.skipHint) {
      setOrPrependEditorText(editor, hotbrain.prompt_hint, true);
    }

    if (opts.showToast !== false) {
      showToast(`🐾 已挂好 ${filename} (${hotbrain.size_kb} KB) · 直接打字回车开聊！`);
    }

    return {
      ok: true,
      method: attachMethod,
      filename,
      size_kb: hotbrain.size_kb,
    };
  }

  // ===========================================================================
  // AUTOMATIC BLANK-NEW-CHAT INJECTION WATCHER (Once per blank chat, NEVER sends!)
  // ===========================================================================
  let lastAutoInjectUrl = '';
  let autoInjectInFlight = false;

  async function tryAutoInjectIfBlank() {
    const platform = detectPlatform();
    if (platform === 'web') return;
    if (!isBlankChatUrl(platform)) return;
    const urlKey = location.origin + location.pathname;
    if (lastAutoInjectUrl === urlKey || autoInjectInFlight) return;

    const turns = collectTurnNodes(platform);
    if (turns.length > 0) return;

    const editor = findChatEditor();
    if (!editor || getEditorText(editor).length > 0) return;

    autoInjectInFlight = true;
    try {
      const resp = await chrome.runtime.sendMessage({ type: 'BG_FETCH_HOTBRAIN', autoCheckOnly: true, platform });
      if (resp && resp.ok && resp.hotbrain) {
        // Re-check blank right before attaching
        if (collectTurnNodes(platform).length === 0 && getEditorText(findChatEditor()).length === 0) {
          lastAutoInjectUrl = urlKey;
          await injectHotbrainIntoPage(resp.hotbrain, { showToast: true });
        }
      }
    } catch (_) {
    } finally {
      autoInjectInFlight = false;
    }
  }

  // Watch SPA route changes & initial mount quietly (lightweight 1.5s check on blank pages only)
  setTimeout(tryAutoInjectIfBlank, 1800);
  let prevHref = location.href;
  setInterval(() => {
    if (location.href !== prevHref) {
      prevHref = location.href;
      lastSeenSig = '';
      lastAutoSyncedSig = '';
      if (!isBlankChatUrl(detectPlatform())) {
        lastAutoInjectUrl = ''; // reset when entering an existing chat so next "New Chat" triggers cleanly!
      } else {
        setTimeout(tryAutoInjectIfBlank, 1200);
      }
    }
  }, 1000);

  // ===========================================================================
  // V1.3.1 INSTANT PER-TURN AUTO-SYNC (Saves every A/B turn ~2.5s after it settles!)
  // ===========================================================================
  let lastSeenSig = '';
  let lastSigChangedAt = 0;
  let lastAutoSyncedSig = '';
  let autoPackInFlight = false;

  function quickDomSignature() {
    const platform = detectPlatform();
    if (platform === 'web') return '';
    const turns = collectTurnNodes(platform);
    if (!turns.length) return '';
    const last = turns[turns.length - 1];
    const lastTxt = extractCleanText(last.node);
    const chatId = extractChatId(platform);
    return `${platform}:${chatId}:${turns.length}:${last.role}:${lastTxt.length}:${lastTxt.slice(-40)}`;
  }

  async function runSilentAutoPack(force = false) {
    if (autoPackInFlight) return;
    const platform = detectPlatform();
    if (platform === 'web') return;
    const sig = quickDomSignature();
    if (!sig) return;
    if (sig !== lastSeenSig) {
      lastSeenSig = sig;
      lastSigChangedAt = Date.now();
      if (!force) return;
    }
    if (sig === lastAutoSyncedSig) return;
    // Wait 2.5s after the last character stops streaming before writing
    if (!force && Date.now() - lastSigChangedAt < 2500) return;

    autoPackInFlight = true;
    try {
      const payload = await extractConversation(true);
      if (!payload.messages || !payload.messages.length) return;
      const resp = await chrome.runtime.sendMessage({ type: 'BG_AUTO_PACK', payload });
      if (resp && resp.ok) {
        lastAutoSyncedSig = sig;
        if (resp.status === 'packed' && (resp.new_count > 0 || resp.edited_count > 0)) {
          const deltaCnt = (resp.new_count || 0) + (resp.edited_count || 0);
          showToast(`🐾 已落盘 +${deltaCnt} 句 → .md`, 1800);
        }
      }
    } catch (_) {
    } finally {
      autoPackInFlight = false;
    }
  }

  setInterval(() => {
    runSilentAutoPack(false);
  }, 1500);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) runSilentAutoPack(true);
  });
  window.addEventListener('beforeunload', () => {
    runSilentAutoPack(true);
  });

  // ===========================================================================
  // MESSAGE HANDLER FROM POPUP
  // ===========================================================================
  chrome.runtime.onMessage.addListener((req, _sender, sendResponse) => {
    if (!req || !req.type) return;

    if (req.type === 'EXTRACT_CHAT') {
      extractConversation(Boolean(req.includeImageData))
        .then((data) => sendResponse({ ok: true, data }))
        .catch((err) => sendResponse({ ok: false, error: String(err) }));
      return true;
    }

    if (req.type === 'GET_INPUT_TEXT') {
      const ed = findChatEditor();
      sendResponse({ ok: true, text: getEditorText(ed) });
      return;
    }

    if (req.type === 'INJECT_HOTBRAIN') {
      injectHotbrainIntoPage(req.hotbrain, { showToast: true })
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: String(err) }));
      return true;
    }

    if (req.type === 'INJECT_RECALL') {
      const ed = findChatEditor();
      if (!ed) {
        sendResponse({ ok: false, error: '未找到聊天输入框' });
        return;
      }
      const ok = setOrPrependEditorText(ed, req.snippet || '', false);
      if (ok) showToast(`✨ 已把 ${req.count || 0} 条星盘记忆塞进输入框！`);
      sendResponse({ ok });
      return;
    }

    if (req.type === 'ATTACH_MEDIA_ITEMS') {
      attachMediaItemsToChat(req.items || [])
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: String(err.message || err) }));
      return true;
    }

    if (req.type === 'SHOW_BRIDGE_TOAST') {
      if (req.text) showToast(req.text, 3600);
      sendResponse({ ok: true });
      return;
    }
  });
})();
