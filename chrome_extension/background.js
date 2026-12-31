// MV3 Background Service Worker
// Proxies localhost:8769 bridge requests for HTTPS content scripts (avoids Mixed-Content/PNA blocks!)

const BRIDGE_URL = 'http://127.0.0.1:8769';
let watchedMediaTaskId = null;

function enableSidePanelOnActionClick() {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
}
chrome.runtime.onInstalled.addListener(enableSidePanelOnActionClick);
chrome.runtime.onStartup.addListener(enableSidePanelOnActionClick);
enableSidePanelOnActionClick();

async function watchMediaTaskForToast(taskId, targetTabId) {
  if (!taskId || !targetTabId || watchedMediaTaskId === taskId) return;
  watchedMediaTaskId = taskId;
  try {
    for (let i = 0; i < 180; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      if (watchedMediaTaskId !== taskId) return;
      let data = null;
      try {
        const res = await fetch(`${BRIDGE_URL}/api/media/task`, { cache: 'no-store' });
        data = await res.json();
      } catch (_) {
        continue;
      }
      const task = data && data.task;
      if (!task || task.task_id !== taskId) return;
      if (task.status === 'running') continue;
      if (task.status === 'done' && task.item) {
        const parts = [];
        if (task.item.video) parts.push(`视频.mp4 (${task.item.video.size_mb} MB)`);
        if (task.item.audio) parts.push(`音频.mp3 (${task.item.audio.size_mb} MB)`);
        try {
          chrome.tabs.sendMessage(targetTabId, {
            type: 'SHOW_BRIDGE_TOAST',
            text: `🎬 已备好 ${parts.join(' + ')} · 点开记忆桥勾选填入！`,
          });
        } catch (_) {}
      } else if (task.status === 'error' && task.error) {
        try {
          chrome.tabs.sendMessage(targetTabId, {
            type: 'SHOW_BRIDGE_TOAST',
            text: `⚠️ ${task.error}`,
          });
        } catch (_) {}
      }
      return;
    }
  } finally {
    if (watchedMediaTaskId === taskId) watchedMediaTaskId = null;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === 'BG_FETCH_HOTBRAIN') {
    (async () => {
      try {
        const hRes = await fetch(`${BRIDGE_URL}/api/health`, { cache: 'no-store' });
        if (!hRes.ok) throw new Error('bridge_offline');
        const health = await hRes.json();
        const cfg = health.config || {};
        if (msg.autoCheckOnly && !cfg.auto_inject_blank_chat) {
          sendResponse({ ok: false, skipped: 'auto_disabled' });
          return;
        }
        const plat = encodeURIComponent(msg.platform || '');
        const hbRes = await fetch(`${BRIDGE_URL}/api/hotbrain?platform=${plat}`, { cache: 'no-store' });
        if (!hbRes.ok) throw new Error('hotbrain_failed');
        const hb = await hbRes.json();
        sendResponse({ ok: true, hotbrain: hb, config: cfg });
      } catch (e) {
        sendResponse({ ok: false, error: String(e.message || e) });
      }
    })();
    return true;
  }

  if (msg.type === 'BG_RECALL_STARS') {
    (async () => {
      try {
        const r = await fetch(`${BRIDGE_URL}/api/recall`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: msg.query || '', limit: msg.limit || 6 }),
        });
        const data = await r.json();
        sendResponse(data);
      } catch (e) {
        sendResponse({ ok: false, error: String(e.message || e) });
      }
    })();
    return true;
  }

  if (msg.type === 'BG_AUTO_PACK') {
    (async () => {
      try {
        const hRes = await fetch(`${BRIDGE_URL}/api/health`, { cache: 'no-store' });
        if (!hRes.ok) throw new Error('bridge_offline');
        const health = await hRes.json();
        const cfg = health.config || {};
        if (cfg.auto_sync_c_end === false) {
          sendResponse({ ok: false, skipped: 'auto_sync_disabled' });
          return;
        }
        const payload = Object.assign({}, msg.payload || {}, { auto: true });
        const pRes = await fetch(`${BRIDGE_URL}/api/pack`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await pRes.json();
        if (data && data.ok) {
          chrome.runtime.sendMessage({
            type: 'BRIDGE_SYNC_UPDATED',
            platform: payload.platform || '',
            status: data.status || '',
            new_count: data.new_count || 0,
            edited_count: data.edited_count || 0,
            total: data.total || 0,
            at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          }).catch(() => {});
        }
        sendResponse(data);
      } catch (e) {
        sendResponse({ ok: false, error: String(e.message || e) });
      }
    })();
    return true;
  }

  if (msg.type === 'BG_MEDIA_START_URL') {
    const targetTabId = msg.tabId || null;
    (async () => {
      try {
        const r = await fetch(`${BRIDGE_URL}/api/media/import_url_async`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: msg.url || '' }),
        });
        const data = await r.json();
        if (data && data.ok && data.task && data.task.task_id && targetTabId) {
          watchMediaTaskForToast(data.task.task_id, targetTabId);
        }
        sendResponse(data);
      } catch (e) {
        sendResponse({ ok: false, error: String(e.message || e) });
      }
    })();
    return true;
  }

  if (msg.type === 'BG_MEDIA_IMPORT_URL' || msg.type === 'BG_MEDIA_PICK_LOCAL') {
    const endpoint = msg.type === 'BG_MEDIA_IMPORT_URL' ? '/api/media/import_url' : '/api/media/pick_local';
    const targetTabId = msg.tabId || null;
    (async () => {
      try {
        const r = await fetch(`${BRIDGE_URL}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg.type === 'BG_MEDIA_IMPORT_URL' ? { url: msg.url || '' } : {}),
        });
        const data = await r.json();
        if (targetTabId && data && data.ok && data.item) {
          const parts = [];
          if (data.item.video) parts.push(`视频.mp4 (${data.item.video.size_mb} MB)`);
          if (data.item.audio) parts.push(`音频.mp3 (${data.item.audio.size_mb} MB)`);
          try {
            chrome.tabs.sendMessage(targetTabId, {
              type: 'SHOW_BRIDGE_TOAST',
              text: `🎬 已备好 ${parts.join(' + ')} · 点开记忆桥勾选填入！`,
            });
          } catch (_) {}
        } else if (targetTabId && data && !data.ok && data.error) {
          try {
            chrome.tabs.sendMessage(targetTabId, {
              type: 'SHOW_BRIDGE_TOAST',
              text: `⚠️ ${data.error}`,
            });
          } catch (_) {}
        }
        sendResponse(data);
      } catch (e) {
        sendResponse({ ok: false, error: String(e.message || e) });
      }
    })();
    return true;
  }
});

// Stream media bytes from localhost:8769 to content.js in 1.5MB base64 chunks
// (avoids HTTPS Mixed-Content / PNA blocks and MV3 sendMessage payload limits).
function arrayBufferToBase64(bytes) {
  const step = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + step, bytes.length)));
  }
  return btoa(binary);
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'hajimi-media-stream') return;
  port.onMessage.addListener(async (msg) => {
    if (!msg || msg.type !== 'FETCH_MEDIA' || !msg.url) return;
    try {
      const url = msg.url.startsWith('http') ? msg.url : `${BRIDGE_URL}${msg.url}`;
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) {
        port.postMessage({ type: 'ERROR', error: `读取文件失败 (${r.status})` });
        return;
      }
      const buf = new Uint8Array(await r.arrayBuffer());
      const chunkSize = 1536 * 1024; // 1.5 MB per message (~2MB base64)
      const totalChunks = Math.max(1, Math.ceil(buf.length / chunkSize));
      port.postMessage({ type: 'META', totalBytes: buf.length, totalChunks });
      for (let idx = 0; idx < totalChunks; idx++) {
        const start = idx * chunkSize;
        const end = Math.min(start + chunkSize, buf.length);
        port.postMessage({
          type: 'CHUNK',
          idx,
          b64: arrayBufferToBase64(buf.subarray(start, end)),
        });
      }
      port.postMessage({ type: 'DONE' });
    } catch (e) {
      port.postMessage({ type: 'ERROR', error: String(e.message || e) });
    }
  });
});
