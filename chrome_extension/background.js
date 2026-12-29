// MV3 Background Service Worker
// Proxies localhost:8769 bridge requests for HTTPS content scripts (avoids Mixed-Content/PNA blocks!)

const BRIDGE_URL = 'http://127.0.0.1:8769';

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
        const hbRes = await fetch(`${BRIDGE_URL}/api/hotbrain`, { cache: 'no-store' });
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
});
