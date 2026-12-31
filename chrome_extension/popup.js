const BRIDGE_URL = 'http://127.0.0.1:8769';

const dotEl = document.getElementById('bridge-dot');
const mem0Pill = document.getElementById('mem0-pill');
const healthChip = document.getElementById('health-chip');
const tabMemory = document.getElementById('tab-memory');
const tabMedia = document.getElementById('tab-media');
const tabConfig = document.getElementById('tab-config');
const paneMemory = document.getElementById('pane-memory');
const paneMedia = document.getElementById('pane-media');
const paneConfig = document.getElementById('pane-config');
const mediaTabBadge = document.getElementById('media-tab-badge');
const cfgTabBadge = document.getElementById('cfg-tab-badge');
const platformTag = document.getElementById('platform-tag');
const titleEl = document.getElementById('chat-title');
const metaEl = document.getElementById('chat-meta');
const btnPack = document.getElementById('btn-pack');
const packLabel = document.getElementById('pack-label');
const btnInject = document.getElementById('btn-inject');
const injectLabel = document.getElementById('inject-label');
const btnRecall = document.getElementById('btn-recall');
const recallInput = document.getElementById('recall-input');
const resultBox = document.getElementById('result-box');

const apiDot = document.getElementById('api-dot');
const apiStatusTitle = document.getElementById('api-status-title');
const apiStatusSub = document.getElementById('api-status-sub');
const apiStatusJump = document.getElementById('api-status-jump');
const btnQuickTestApi = document.getElementById('btn-quick-test-api');
const recentFeed = document.getElementById('recent-feed');
const btnRefreshRecent = document.getElementById('btn-refresh-recent');
const homeCompressHint = document.getElementById('home-compress-hint');

const cfgCompressEnabled = document.getElementById('cfg-compress-enabled');
const cfgCompressVal = document.getElementById('cfg-compress-val');
const cfgCompressUnit = document.getElementById('cfg-compress-unit');
const compressWarnTip = document.getElementById('compress-warn-tip');
const btnCompressSave = document.getElementById('btn-compress-save');
const btnCompressNow = document.getElementById('btn-compress-now');
const compressMeterText = document.getElementById('compress-meter-text');
const compressDigestText = document.getElementById('compress-digest-text');
const compressSourceText = document.getElementById('compress-source-text');
const compressBarFill = document.getElementById('compress-bar-fill');
const cfgCompressUrl = document.getElementById('cfg-compress-url');
const cfgCompressKey = document.getElementById('cfg-compress-key');
const btnCompressKeyEye = document.getElementById('btn-compress-key-eye');
const cfgCompressModel = document.getElementById('cfg-compress-model');
const btnCompressPickModel = document.getElementById('btn-compress-pick-model');
const compressLastInfo = document.getElementById('compress-last-info');

const envFallbackBanner = document.getElementById('env-fallback-banner');
const envFallbackSub = document.getElementById('env-fallback-sub');
const btnEnvPickModel = document.getElementById('btn-env-pick-model');
const btnEnvTest = document.getElementById('btn-env-test');
const providerListEl = document.getElementById('provider-list');
const btnAddProvider = document.getElementById('btn-add-provider');

const modelPickerModal = document.getElementById('model-picker-modal');
const modelPickerSub = document.getElementById('model-picker-sub');
const modelPickerSearch = document.getElementById('model-picker-search');
const modelPickerErr = document.getElementById('model-picker-err');
const modelPickerList = document.getElementById('model-picker-list');
const modelPickerCount = document.getElementById('model-picker-count');
const btnModelPickerRefresh = document.getElementById('btn-model-picker-refresh');
const btnModelPickerCancel = document.getElementById('btn-model-picker-cancel');
const btnModelPickerApply = document.getElementById('btn-model-picker-apply');

const cfgDiary = document.getElementById('cfg-diary');
const cfgModel = document.getElementById('cfg-model');
const cfgAutoSync = document.getElementById('cfg-auto-sync');
const cfgAutoInject = document.getElementById('cfg-auto-inject');
const cfgMem0 = document.getElementById('cfg-mem0');
const cfgDl = document.getElementById('cfg-dl');
const btnSaveCfg = document.getElementById('btn-save-cfg');
const segBtns = Array.from(document.querySelectorAll('#uid-seg .seg-btn'));

const btnMediaUrlToggle = document.getElementById('btn-media-url-toggle');
const btnMediaLocal = document.getElementById('btn-media-local');
const mediaUrlBox = document.getElementById('media-url-box');
const mediaUrlInput = document.getElementById('media-url-input');
const btnMediaFetch = document.getElementById('btn-media-fetch');
const mediaCheckAll = document.getElementById('media-check-all');
const btnMediaInsert = document.getElementById('btn-media-insert');
const mediaChipVideo = document.getElementById('media-chip-video');
const mediaChipAudio = document.getElementById('media-chip-audio');
const mediaChkVideo = document.getElementById('media-chk-video');
const mediaChkAudio = document.getElementById('media-chk-audio');
const mediaVideoSize = document.getElementById('media-video-size');
const mediaAudioSize = document.getElementById('media-audio-size');
const btnRevealVideo = document.getElementById('btn-reveal-video');
const btnRevealAudio = document.getElementById('btn-reveal-audio');
const btnPlayAudio = document.getElementById('btn-play-audio');
const iconAudioPlay = document.getElementById('icon-audio-play');
const iconAudioPause = document.getElementById('icon-audio-pause');
const mediaAudioBar = document.getElementById('media-audio-bar');
const mediaAudioTime = document.getElementById('media-audio-time');
const mediaAudioSeek = document.getElementById('media-audio-seek');
const btnAudioStop = document.getElementById('btn-audio-stop');
const mediaMetaLine = document.getElementById('media-meta-line');
const mediaMetaTitle = document.getElementById('media-meta-title');
const btnMediaClear = document.getElementById('btn-media-clear');

const portalSection = document.getElementById('portal-section');
const btnPortalToggle = document.getElementById('btn-portal-toggle');
const portalGrid = document.getElementById('portal-grid');
const portalCatBtns = Array.from(document.querySelectorAll('#portal-cats .portal-cat-btn'));
const syncLivePill = document.getElementById('sync-live-pill');
const syncLiveText = document.getElementById('sync-live-text');
const portalModal = document.getElementById('portal-add-modal');
const portalNameInput = document.getElementById('portal-name-input');
const portalUrlInput = document.getElementById('portal-url-input');
const portalModalErr = document.getElementById('portal-modal-err');
const btnPortalFillCur = document.getElementById('btn-portal-fill-cur');
const btnPortalReset = document.getElementById('btn-portal-reset');
const btnPortalCancel = document.getElementById('btn-portal-cancel');
const btnPortalSave = document.getElementById('btn-portal-save');

const PORTAL_STORAGE_KEY = 'hajimi_ai_portals_v2';
const PORTAL_LEGACY_KEY = 'hajimi_ai_portals_v1';
const PORTAL_OPEN_KEY = 'hajimi_portal_rail_open_v1';
const PORTAL_FILTER_KEY = 'hajimi_portal_filter_v1';

const RECOMMEND_ORDER = ['deepseek', 'gemini'];
const CN_BUILTIN_IDS = new Set(['deepseek', 'doubao', 'kimi', 'qianwen', 'yuanbao', 'chatglm', 'yiyan', 'metaso']);
const CN_HOST_RE = /(deepseek\.com|doubao\.com|kimi\.com|moonshot\.cn|qianwen\.com|qwen\.ai|tongyi\.|yuanbao\.tencent\.com|chatglm\.cn|bigmodel\.cn|z\.ai|yiyan\.baidu\.com|ernie\.baidu\.com|metaso\.cn|minimaxi\.com|minimax\.io|hailuoai\.com|huawei\.com|stepfun\.com|xfyun\.cn|baichuan-ai\.com|sensetime\.com|tiangong\.cn|coze\.cn|bot\.n\.cn|^n\.cn$)/i;
const CN_NAME_RE = /(deepseek|豆包|kimi|千问|qwen|元宝|智谱|文心|秘塔|minimax|海螺|小艺|华为|跃问|阶跃|星火|讯飞|纳米|商量|百川|天工|扣子)/i;

let activePortalCat = 'all';

const DEFAULT_AI_PORTALS = [
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', builtin: 'gemini' },
  { id: 'aistudio', name: 'AI Studio', url: 'https://aistudio.google.com/', builtin: 'aistudio' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', builtin: 'chatgpt' },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai/new', builtin: 'claude' },
  { id: 'grok', name: 'Grok', url: 'https://grok.com/', builtin: 'grok' },
  { id: 'deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com/', builtin: 'deepseek' },
  { id: 'doubao', name: '豆包', url: 'https://www.doubao.com/chat/', builtin: 'doubao' },
  { id: 'kimi', name: 'Kimi', url: 'https://www.kimi.com/', builtin: 'kimi' },
  { id: 'qianwen', name: '千问', url: 'https://www.qianwen.com/', builtin: 'qianwen' },
  { id: 'yuanbao', name: '元宝', url: 'https://yuanbao.tencent.com/', builtin: 'yuanbao' },
  { id: 'chatglm', name: '智谱清言', url: 'https://chatglm.cn/', builtin: 'chatglm' },
  { id: 'yiyan', name: '文心一言', url: 'https://yiyan.baidu.com/', builtin: 'yiyan' },
  { id: 'metaso', name: '秘塔搜索', url: 'https://metaso.cn/', builtin: 'metaso' },
];

const BUILTIN_PORTAL_ICON_FILES = {
  gemini: 'icons/portals/gemini.png',
  aistudio: 'icons/portals/aistudio.png',
  chatgpt: 'icons/portals/chatgpt.png',
  claude: 'icons/portals/claude.png',
  grok: 'icons/portals/grok.png',
  deepseek: 'icons/portals/deepseek.png',
  doubao: 'icons/portals/doubao.png',
  kimi: 'icons/portals/kimi.png',
  qianwen: 'icons/portals/qianwen.png',
  yuanbao: 'icons/portals/yuanbao.png',
  chatglm: 'icons/portals/chatglm.png',
  yiyan: 'icons/portals/yiyan.png',
  metaso: 'icons/portals/metaso.png',
};

const LETTER_GRADIENTS = [
  'linear-gradient(135deg, #F472B6, #FB7185)',
  'linear-gradient(135deg, #60A5FA, #6366F1)',
  'linear-gradient(135deg, #34D399, #10B981)',
  'linear-gradient(135deg, #FBBF24, #F97316)',
  'linear-gradient(135deg, #A78BFA, #EC4899)',
  'linear-gradient(135deg, #2DD4BF, #0EA5E9)',
];

let aiPortals = DEFAULT_AI_PORTALS.slice();
let portalRailOpen = true;

let bridgeOnline = false;
let currentTab = null;
let previewData = null;
let currentMediaItem = null;
let mediaTaskPollTimer = null;
let activeMediaTaskId = null;
let isMediaTaskRunning = false;
let audioEl = null;
let audioLoadedId = null;
let audioSeeking = false;
let selectedUid = 'default_user';
let pathPresets = {
  c_diary: '',
  master_diary: '',
};

function setSelectedUid(uid) {
  const clean = String(uid || '').trim() || 'default_user';
  selectedUid = clean;
  segBtns.forEach((b) => b.classList.toggle('active', b.dataset.uid === selectedUid));
}
segBtns.forEach((b) => b.addEventListener('click', () => setSelectedUid(b.dataset.uid)));

function showResult(html, cls = '') {
  resultBox.className = cls;
  resultBox.innerHTML = html;
  resultBox.style.display = 'block';
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs && tabs[0] ? tabs[0] : null;
}

async function sendToTab(tabId, msg) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, msg);
    if (res !== undefined) return res;
  } catch (_) {}
  await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
  const res2 = await chrome.tabs.sendMessage(tabId, msg);
  if (res2 === undefined) {
    throw new Error('页面仍是旧版脚本：请先在 chrome://extensions 点 ↻ 刷新插件，再按 F5 刷新当前网页');
  }
  return res2;
}

async function extractFromTab(tabId, includeImageData = false) {
  const resp = await sendToTab(tabId, { type: 'EXTRACT_CHAT', includeImageData });
  if (resp && resp.ok) return resp.data;
  throw new Error('当前页面不是支持的 AI 对话页，或尚未加载出消息');
}

let llmProviders = [];
let latestLlmStatus = null;
let modelPickerCtx = null; // { mode: 'provider'|'env', index: number, models: [], selected: '' }

function renderApiStatusStrip(ls) {
  latestLlmStatus = ls || null;
  if (!apiDot || !apiStatusTitle || !apiStatusSub) return;
  if (!bridgeOnline) {
    apiDot.className = 'dot err';
    apiStatusTitle.textContent = '本地记忆桥未启动';
    apiStatusSub.textContent = '请先运行 启动记忆桥.bat (:8769)';
    if (cfgTabBadge) cfgTabBadge.classList.add('show');
    return;
  }
  if (!ls || ls.status === 'missing_key') {
    apiDot.className = 'dot err';
    apiStatusTitle.textContent = '未配置摘要 API Key（点此配置）';
    apiStatusSub.textContent = '暂仅存逐句原话 · 填好中转站 Key 即自动摘要';
    if (cfgTabBadge) cfgTabBadge.classList.add('show');
    return;
  }

  let host = '';
  try {
    host = ls.active_base_url ? new URL(ls.active_base_url).hostname : (ls.env_host || '');
  } catch (_) {}
  const model = ls.active_model || '未选模型';
  const cnt = ls.total_providers || 1;
  const latTxt = ls.last_latency_ms ? ` · ${ls.last_latency_ms}ms` : '';

  if (ls.status === 'failover') {
    apiDot.className = 'dot warn';
    apiStatusTitle.textContent = `防灾备线接管 · ${model}`;
    apiStatusSub.textContent = `${ls.active_name || host}（主线异常已自动切换 · 共 ${cnt} 路）`;
    if (cfgTabBadge) cfgTabBadge.classList.add('show');
  } else if (ls.status === 'error') {
    apiDot.className = 'dot err';
    apiStatusTitle.textContent = `摘要 API 异常 · ${model}`;
    apiStatusSub.textContent = ls.last_error || '点右侧测速或点此检查 Key';
    if (cfgTabBadge) cfgTabBadge.classList.add('show');
  } else if (ls.status === 'ok') {
    apiDot.className = 'dot ok';
    apiStatusTitle.textContent = `API 已联通${latTxt} · ${model}`;
    apiStatusSub.textContent = `${host || ls.active_name} · ${cnt > 1 ? `已配 ${cnt} 条防灾线路` : '单线路 · 点此可加备用 Key'}`;
    if (cfgTabBadge) cfgTabBadge.classList.remove('show');
  } else {
    apiDot.className = 'dot ok';
    apiStatusTitle.textContent = `API 就绪 · ${model}`;
    apiStatusSub.textContent = `${host || ls.active_name} · ${cnt > 1 ? `已配 ${cnt} 条防灾线路` : '点右侧测速验联通'}`;
    if (cfgTabBadge) cfgTabBadge.classList.remove('show');
  }
}

function renderRecentFeed(items) {
  if (!recentFeed) return;
  if (!Array.isArray(items) || !items.length) {
    recentFeed.innerHTML = '<div class="recent-empty">暂无已存对话，聊完一句会自动出现在这里</div>';
    return;
  }
  recentFeed.innerHTML = '';
  items.slice(0, 4).forEach((it) => {
    const row = document.createElement('div');
    row.className = 'recent-item';
    const ts = String(it.last_synced_at || '');
    const shortTs = ts.length >= 16 ? ts.slice(5, 16) : ts;
    row.title = `${it.title}\n平台：${it.platform} · 共 ${it.count} 句 · 同步于 ${ts}`;
    row.innerHTML =
      `<div class="recent-left">` +
        `<span class="recent-plat">${escapeHtml(it.platform)}</span>` +
        `<span class="recent-title">${escapeHtml(it.title)}</span>` +
      `</div>` +
      `<span class="recent-meta">${it.count}句 · ${escapeHtml(shortTs)}</span>`;
    recentFeed.appendChild(row);
  });
}

async function refreshRecentFeed() {
  if (!bridgeOnline) return;
  try {
    const r = await fetch(`${BRIDGE_URL}/api/recent_memory`, { cache: 'no-store' });
    const d = await r.json();
    if (d && d.ok) renderRecentFeed(d.items || []);
  } catch (_) {}
}

function renderEnvFallbackBanner(ls) {
  if (!envFallbackBanner || !envFallbackSub) return;
  if (ls && ls.has_env_fallback) {
    envFallbackBanner.style.display = 'flex';
    envFallbackSub.textContent = `${ls.env_host || '.env'} · ${ls.env_model || cfgModel.value || 'gpt-6-luna'}（自动作最终兜底）`;
  } else {
    envFallbackBanner.style.display = 'none';
  }
}

async function persistLlmProviders(statusEl = null, quiet = false) {
  if (!bridgeOnline) {
    if (statusEl) {
      statusEl.className = 'p-status show err';
      statusEl.textContent = '✗ 本地记忆桥 (:8769) 未启动，无法保存';
    }
    return false;
  }
  const cleanProviders = llmProviders
    .map((p, i) => ({
      id: p.id || `p_${i + 1}`,
      name: (p.name || `线路 ${i + 1}`).trim(),
      base_url: (p.base_url || '').trim(),
      api_key: (p.api_key || '').trim(),
      model: (p.model || cfgModel.value.trim() || 'gpt-6-luna').trim(),
      enabled: p.enabled !== false,
    }))
    .filter((p) => p.base_url || p.api_key);
  try {
    const r = await fetch(`${BRIDGE_URL}/api/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ llm_providers: cleanProviders }),
    });
    const d = await r.json();
    if (!r.ok || !d.ok) throw new Error((d && d.error) || '保存失败');
    if (d.llm_status) {
      renderApiStatusStrip(d.llm_status);
      renderEnvFallbackBanner(d.llm_status);
    }
    if (d.compress_status) renderCompressStatus(d.compress_status);
    if (statusEl && !quiet) {
      statusEl.className = 'p-status show ok';
      statusEl.textContent = `✓ 已保存（当前共 ${cleanProviders.length} 条自定义线路）`;
    }
    return true;
  } catch (e) {
    if (statusEl) {
      statusEl.className = 'p-status show err';
      statusEl.textContent = `✗ 保存失败：${e.message || e}`;
    }
    return false;
  }
}

function renderProviderCards() {
  if (!providerListEl) return;
  providerListEl.innerHTML = '';
  if (!llmProviders.length) {
    const hint = document.createElement('div');
    hint.className = 'recent-empty';
    hint.textContent = '还没添加自定义线路，点下方「+ 添加中转站 / 备用防灾 Key」即可配多路容灾。';
    providerListEl.appendChild(hint);
    return;
  }

  llmProviders.forEach((prov, idx) => {
    const card = document.createElement('div');
    card.className = 'provider-card';
    const rankTxt = idx === 0 ? '#1 主线路' : `#${idx + 1} 备用防灾`;
    const rankCls = idx === 0 ? 'provider-rank primary' : 'provider-rank';

    card.innerHTML =
      `<div class="provider-head">` +
        `<div class="provider-badge-row">` +
          `<span class="${rankCls}">${rankTxt}</span>` +
          `<input type="text" class="provider-name-inp" value="${escapeHtml(prov.name || '')}" placeholder="线路名称（如 晓阳主站）" />` +
        `</div>` +
        `<div class="provider-tools">` +
          `<button type="button" class="mini-btn act-save" style="height:24px;padding:0 8px;background:var(--accent-btn);color:#F3F4F8;border-color:rgba(255,255,255,0.14)" title="保存此线路配置">保存</button>` +
          `<button type="button" class="tiny-icon-btn act-up" title="上移优先级" ${idx === 0 ? 'disabled' : ''}>↑</button>` +
          `<button type="button" class="tiny-icon-btn act-down" title="下移优先级" ${idx === llmProviders.length - 1 ? 'disabled' : ''}>↓</button>` +
          `<button type="button" class="tiny-icon-btn danger act-del" title="删除此线路">×</button>` +
        `</div>` +
      `</div>` +
      `<div class="p-field">` +
        `<span class="p-label">API 请求地址</span>` +
        `<input type="text" class="p-input inp-url" value="${escapeHtml(prov.base_url || '')}" placeholder="https://xyang.cc" />` +
      `</div>` +
      `<div class="p-field">` +
        `<span class="p-label">API Key</span>` +
        `<div class="p-input-row">` +
          `<input type="password" class="p-input inp-key" value="${escapeHtml(prov.api_key || '')}" placeholder="sk-..." />` +
          `<button type="button" class="p-btn act-eye" title="显示 / 隐藏 Key">显隐</button>` +
        `</div>` +
      `</div>` +
      `<div class="p-field">` +
        `<span class="p-label">摘要模型</span>` +
        `<div class="p-input-row">` +
          `<input type="text" class="p-input inp-model" value="${escapeHtml(prov.model || '')}" placeholder="gpt-6-luna" />` +
          `<button type="button" class="p-btn act-models">获取模型列表</button>` +
          `<button type="button" class="p-btn act-test">测速</button>` +
        `</div>` +
      `</div>` +
      `<div class="p-status"></div>`;

    const nameInp = card.querySelector('.provider-name-inp');
    const urlInp = card.querySelector('.inp-url');
    const keyInp = card.querySelector('.inp-key');
    const modelInp = card.querySelector('.inp-model');
    const statusEl = card.querySelector('.p-status');
    const btnSave = card.querySelector('.act-save');

    nameInp.addEventListener('input', () => { llmProviders[idx].name = nameInp.value; });
    urlInp.addEventListener('input', () => { llmProviders[idx].base_url = urlInp.value.trim(); });
    keyInp.addEventListener('input', () => { llmProviders[idx].api_key = keyInp.value.trim(); });
    modelInp.addEventListener('input', () => { llmProviders[idx].model = modelInp.value.trim(); });

    const onEnterSave = (e) => {
      if (e.key === 'Enter') btnSave.click();
    };
    [nameInp, urlInp, keyInp, modelInp].forEach((el) => el.addEventListener('keydown', onEnterSave));

    btnSave.addEventListener('click', async () => {
      btnSave.disabled = true;
      btnSave.textContent = '存中';
      await persistLlmProviders(statusEl, false);
      btnSave.disabled = false;
      btnSave.textContent = '保存';
    });

    card.querySelector('.act-eye').addEventListener('click', () => {
      keyInp.type = keyInp.type === 'password' ? 'text' : 'password';
    });
    card.querySelector('.act-up').addEventListener('click', async () => {
      if (idx <= 0) return;
      const tmp = llmProviders[idx - 1];
      llmProviders[idx - 1] = llmProviders[idx];
      llmProviders[idx] = tmp;
      renderProviderCards();
      await persistLlmProviders(null, true);
    });
    card.querySelector('.act-down').addEventListener('click', async () => {
      if (idx >= llmProviders.length - 1) return;
      const tmp = llmProviders[idx + 1];
      llmProviders[idx + 1] = llmProviders[idx];
      llmProviders[idx] = tmp;
      renderProviderCards();
      await persistLlmProviders(null, true);
    });
    card.querySelector('.act-del').addEventListener('click', async () => {
      llmProviders.splice(idx, 1);
      renderProviderCards();
      await persistLlmProviders(null, true);
    });
    card.querySelector('.act-models').addEventListener('click', () => {
      openModelPicker({
        mode: 'provider',
        index: idx,
        base_url: llmProviders[idx].base_url,
        api_key: llmProviders[idx].api_key,
        selected: llmProviders[idx].model || '',
        use_env: false,
      });
    });
    const btnTest = card.querySelector('.act-test');
    btnTest.addEventListener('click', async () => {
      btnTest.disabled = true;
      btnTest.textContent = '测速中';
      statusEl.className = 'p-status show';
      statusEl.textContent = '正在请求测试接口...';
      try {
        const r = await fetch(`${BRIDGE_URL}/api/llm/test`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            base_url: llmProviders[idx].base_url,
            api_key: llmProviders[idx].api_key,
            model: llmProviders[idx].model,
            name: llmProviders[idx].name || `线路 ${idx + 1}`,
          }),
        });
        const d = await r.json();
        if (r.ok && d.ok) {
          await persistLlmProviders(null, true);
          statusEl.className = 'p-status show ok';
          statusEl.textContent = `✓ 已联通并自动保存 · ${d.elapsed_ms}ms · ${d.model}`;
          await fetchHealthAndConfig(true);
        } else {
          statusEl.className = 'p-status show err';
          statusEl.textContent = `✗ 失败：${d.error || '连接异常'}`;
        }
      } catch (e) {
        statusEl.className = 'p-status show err';
        statusEl.textContent = `✗ 测速异常：${e.message || e}`;
      } finally {
        btnTest.disabled = false;
        btnTest.textContent = '测速';
      }
    });

    providerListEl.appendChild(card);
  });
}

function renderModelPickerList() {
  if (!modelPickerList || !modelPickerCtx) return;
  const kw = (modelPickerSearch.value || '').trim().toLowerCase();
  const all = modelPickerCtx.models || [];
  const filtered = kw ? all.filter((m) => m.toLowerCase().includes(kw)) : all;
  modelPickerCount.textContent = `共 ${filtered.length} / ${all.length} 个模型`;
  modelPickerList.innerHTML = '';
  if (!filtered.length) {
    modelPickerList.innerHTML = '<div class="recent-empty">没有匹配到模型名称</div>';
    return;
  }
  filtered.forEach((m) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'model-row' + (modelPickerCtx.selected === m ? ' selected' : '');
    row.innerHTML = `<span class="model-row-check">✓</span><span class="model-row-name">${escapeHtml(m)}</span>`;
    row.addEventListener('click', () => {
      modelPickerCtx.selected = m;
      renderModelPickerList();
    });
    row.addEventListener('dblclick', () => {
      modelPickerCtx.selected = m;
      applyModelPickerSelection();
    });
    modelPickerList.appendChild(row);
  });
}

async function loadModelsForPicker() {
  if (!modelPickerCtx) return;
  modelPickerErr.classList.remove('show');
  modelPickerErr.textContent = '';
  modelPickerList.innerHTML = '<div class="recent-empty">正在从中转站拉取模型列表...</div>';
  modelPickerCount.textContent = '';
  try {
    const r = await fetch(`${BRIDGE_URL}/api/llm/models`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        base_url: modelPickerCtx.base_url || '',
        api_key: modelPickerCtx.api_key || '',
        use_env: Boolean(modelPickerCtx.use_env),
      }),
    });
    const d = await r.json();
    if (!r.ok || !d.ok) throw new Error(d.error || '拉取失败');
    modelPickerCtx.models = d.models || [];
    modelPickerSub.textContent = `拉取成功 (${d.elapsed_ms}ms) · 点选后按「应用」`;
    renderModelPickerList();
  } catch (e) {
    modelPickerList.innerHTML = '';
    modelPickerErr.textContent = String(e.message || e);
    modelPickerErr.classList.add('show');
  }
}

function openModelPicker(ctx) {
  if (!bridgeOnline) {
    showResult('请先启动本地记忆桥 :8769 再拉取模型列表', 'warn');
    return;
  }
  modelPickerCtx = Object.assign({ models: [], selected: '' }, ctx);
  modelPickerSearch.value = '';
  modelPickerSub.textContent = '正在拉取可用模型...';
  modelPickerModal.classList.add('open');
  setTimeout(() => modelPickerSearch.focus(), 20);
  loadModelsForPicker();
}

function closeModelPicker() {
  if (modelPickerModal) modelPickerModal.classList.remove('open');
  modelPickerCtx = null;
}

function updateCompressWarnTip() {
  if (!compressWarnTip) return;
  const enabled = cfgCompressEnabled ? cfgCompressEnabled.checked : true;
  if (!enabled) {
    compressWarnTip.className = 'compress-warn-tip show';
    compressWarnTip.textContent = '⚠️ 已关闭自动压缩：长期聊天会让日记和热脑包越滚越大，Token 额度消耗会越来越快、回复变慢，建议保持开启。';
    return;
  }
  const val = parseFloat((cfgCompressVal && cfgCompressVal.value) || '60') || 60;
  const unit = (cfgCompressUnit && cfgCompressUnit.value === 'MB') ? 'MB' : 'KB';
  const totalKb = unit === 'MB' ? val * 1024 : val;
  if (totalKb >= 1024) {
    compressWarnTip.className = 'compress-warn-tip show danger';
    compressWarnTip.textContent = `🚨 阈值已达 ${val} ${unit}（超 1 MB）：不压缩会让单次记忆包极其庞大，不仅会极速烧光模型额度、回复变卡，大多数免费 C 端网页还会直接截断或拒收文件！强烈建议设在 50~150 KB。`;
  } else if (totalKb >= 200) {
    compressWarnTip.className = 'compress-warn-tip show';
    compressWarnTip.textContent = `⚠️ 阈值已达 ${val} ${unit}（≥ 200 KB）：超过 200 KB 还不压缩，每次开新对话的额度消耗会明显加快、思考变慢，小上下文免费模型还可能装不下或漏记细节。建议日常设在 50~150 KB。`;
  } else {
    compressWarnTip.className = 'compress-warn-tip';
    compressWarnTip.textContent = '';
  }
}

function renderCompressStatus(cs) {
  if (!cs) return;
  const threshTxt = `${cs.threshold_value} ${cs.threshold_unit}`;
  const pct = Math.max(0, Math.min(100, Number(cs.usage_pct || 0)));
  if (compressBarFill) {
    compressBarFill.style.width = `${pct}%`;
    compressBarFill.classList.toggle('warn', pct >= 85 || Boolean(cs.needs_compress));
  }
  if (compressMeterText) {
    if (Array.isArray(cs.pending_days) && cs.pending_days.length) {
      const parts = [];
      if (cs.pending_c_end_kb > 0) parts.push(`C端 ${cs.pending_c_end_kb} KB`);
      if (cs.pending_agy_kb > 0) parts.push(`反重力 ${cs.pending_agy_kb} KB`);
      const detail = parts.length ? parts.join(' + ') : `${cs.pending_days_kb} KB`;
      compressMeterText.textContent = `待压 ${cs.pending_days.length} 天（${detail}） / 阈值 ${threshTxt}`;
    } else {
      compressMeterText.textContent = `${cs.diary_name || 'C端汇流'} ${cs.diary_kb} KB / 阈值 ${threshTxt}`;
    }
  }
  if (compressDigestText) {
    compressDigestText.textContent = `输出 ${cs.digest_kb} KB`;
  }
  if (compressSourceText) {
    const dName = cs.diary_name || 'C端记忆汇流.md';
    const oName = cs.digest_name || '记忆滚动摘要.md';
    compressSourceText.textContent = `监控：C端 & 反重力逐句 .md + ${dName} → 压缩写入 ${oName}`;
  }
  if (homeCompressHint) {
    if (cs.running) {
      homeCompressHint.textContent = '压缩中...';
    } else if (Array.isArray(cs.pending_days) && cs.pending_days.length > 0) {
      homeCompressHint.textContent = `待压 ${cs.pending_days.length} 天 · 阈值 ${threshTxt}`;
    } else {
      homeCompressHint.textContent = `摘要 ${cs.digest_kb} KB · 阈值 ${threshTxt}`;
    }
  }
  if (compressLastInfo) {
    if (cs.last_error) {
      compressLastInfo.className = 'p-status show err';
      compressLastInfo.textContent = `上次压缩失败：${cs.last_error}`;
    } else if (cs.last_run_at) {
      compressLastInfo.className = 'p-status show ok';
      compressLastInfo.textContent = `✓ 最近压缩 ${cs.last_run_at} · ${cs.last_summary || '完成'}`;
    } else {
      compressLastInfo.className = 'p-status show';
      compressLastInfo.textContent = `压缩模型：${cs.active_model || '自动复用'} · 达到 ${threshTxt} 自动触发`;
    }
  }
}

async function applyModelPickerSelection() {
  if (!modelPickerCtx || !modelPickerCtx.selected) {
    closeModelPicker();
    return;
  }
  const mode = modelPickerCtx.mode;
  const idx = modelPickerCtx.index;
  const sel = modelPickerCtx.selected;
  closeModelPicker();
  if (mode === 'provider' && llmProviders[idx]) {
    llmProviders[idx].model = sel;
    renderProviderCards();
    await persistLlmProviders(null, true);
  } else if (mode === 'env') {
    cfgModel.value = sel;
    try {
      await fetch(`${BRIDGE_URL}/api/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ llm_model: sel }),
      });
      await fetchHealthAndConfig(true);
    } catch (_) {}
  } else if (mode === 'compress' && cfgCompressModel) {
    cfgCompressModel.value = sel;
    await saveCompressConfigOnly();
  }
}

async function fetchHealthAndConfig(preserveProviders = false) {
  try {
    const r = await fetch(`${BRIDGE_URL}/api/health`, { cache: 'no-store' });
    if (!r.ok) throw new Error('status ' + r.status);
    const data = await r.json();
    bridgeOnline = true;
    dotEl.className = 'dot ok';
    mem0Pill.textContent = data.mem0_online ? '在线' : '待机';
    if (healthChip) {
      healthChip.title = data.mem0_online
        ? `本地桥 v${data.version || ''} · 星盘在线 · 摘要模型 ${data.model}`
        : `本地桥 v${data.version || ''} · 星盘待机 · 摘要模型 ${data.model}`;
    }
    const c = data.config || {};
    if (data.presets) {
      if (data.presets.c_diary) pathPresets.c_diary = data.presets.c_diary;
      if (data.presets.master_diary) pathPresets.master_diary = data.presets.master_diary;
    }
    cfgDiary.value = c.diary_path || '';
    cfgModel.value = c.llm_model || 'gpt-6-luna';
    setSelectedUid(c.mem0_user_id || 'hajimi_master');
    if (cfgAutoSync) cfgAutoSync.checked = c.auto_sync_c_end !== false;
    cfgAutoInject.checked = c.auto_inject_blank_chat !== false;
    cfgMem0.checked = c.sync_mem0 !== false;
    cfgDl.checked = Boolean(c.browser_download_copy);
    if (!preserveProviders) {
      llmProviders = Array.isArray(c.llm_providers) ? c.llm_providers.map((p) => Object.assign({}, p)) : [];
      renderProviderCards();
      if (cfgCompressEnabled) cfgCompressEnabled.checked = c.compress_enabled !== false;
      if (cfgCompressVal) cfgCompressVal.value = c.compress_threshold_value || 60;
      if (cfgCompressUnit) cfgCompressUnit.value = (c.compress_threshold_unit || 'KB').toUpperCase() === 'MB' ? 'MB' : 'KB';
      if (cfgCompressUrl) cfgCompressUrl.value = c.compress_api_base_url || '';
      if (cfgCompressKey) cfgCompressKey.value = c.compress_api_key || '';
      if (cfgCompressModel) cfgCompressModel.value = c.compress_model || '';
      updateCompressWarnTip();
    }
    renderApiStatusStrip(data.llm_status);
    renderEnvFallbackBanner(data.llm_status);
    if (data.compress_status) renderCompressStatus(data.compress_status);
    if (Array.isArray(data.recent_synced)) renderRecentFeed(data.recent_synced);
  } catch (_) {
    bridgeOnline = false;
    dotEl.className = 'dot warn';
    mem0Pill.textContent = '离线';
    renderApiStatusStrip(null);
  }
}

let lastSyncStamp = '';
let pageRefreshInFlight = false;

function setSyncLiveBadge(kind, text) {
  if (!syncLivePill || !syncLiveText) return;
  syncLivePill.className = `sync-live-pill ${kind || ''}`.trim();
  syncLiveText.textContent = text;
}

async function refreshPageStatus(silent = false) {
  if (pageRefreshInFlight) return;
  pageRefreshInFlight = true;
  try {
    currentTab = await getActiveTab();
    if (!currentTab || !currentTab.id) {
      platformTag.textContent = 'IDLE';
      titleEl.textContent = '未找到当前标签页';
      btnPack.disabled = true;
      btnInject.disabled = true;
      setSyncLiveBadge('', '无标签页');
      return;
    }
    btnPack.disabled = false;
    btnInject.disabled = false;
    const tabUrl = currentTab.url || '';
    if (!/^https?:\/\//i.test(tabUrl)) {
      previewData = null;
      platformTag.textContent = 'BROWSER';
      titleEl.textContent = currentTab.title || '浏览器内置页面';
      metaEl.textContent = '点上方 AI 厂商图标，直接切换去聊天喵';
      setSyncLiveBadge('ready', '点上方切厂商');
      renderPortals();
      return;
    }
    try {
      previewData = await extractFromTab(currentTab.id, false);
      const total = previewData.messages.length;
      platformTag.textContent = previewData.platform.toUpperCase();
      titleEl.textContent = previewData.title || '未命名会话';

      if (previewData.platform === 'web') {
        const isCustomPortal = aiPortals.some((p) => {
          try { return new URL(p.url).hostname === new URL(tabUrl).hostname; } catch (_) { return false; }
        });
        if (!isCustomPortal && total === 0) {
          metaEl.textContent = '普通网页 · 可直接点「注入记忆」或去「提视频」抽音';
          setSyncLiveBadge('', '网页模式');
          renderPortals();
          return;
        }
      }

      if (total === 0) {
        metaEl.innerHTML = '<span>空白新会话</span><span class="num-muted">·</span><span class="num-new">可点「注入记忆」开聊</span>';
        setSyncLiveBadge('ready', '待注入记忆');
        renderPortals();
        return;
      }
      if (bridgeOnline) {
        const r = await fetch(`${BRIDGE_URL}/api/check_status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(previewData),
        });
        const st = await r.json();
        if (st.new_count === 0 && st.edited_count === 0) {
          const stamp = lastSyncStamp ? ` · ${lastSyncStamp}` : '';
          metaEl.innerHTML = `<span>共 ${st.total} 句</span><span class="num-muted">·</span><span class="num-skip">已全部记入本地（0 遗漏）</span>`;
          setSyncLiveBadge('ok', `已记入 ${st.total} 句${stamp}`);
        } else {
          const editTxt = st.edited_count > 0 ? `<span class="num-muted">·</span><span class="num-new">${st.edited_count} 修订</span>` : '';
          const imgTxt = st.new_image_count > 0 ? `<span class="num-muted">·</span><span>${st.new_image_count} 图</span>` : '';
          metaEl.innerHTML = `<span>共 ${st.total} 句</span><span class="num-muted">·</span><span class="num-skip">已存 ${st.already_synced}</span><span class="num-muted">·</span><span class="num-new">+${st.new_count} 新增</span>${editTxt}${imgTxt}`;
          setSyncLiveBadge('pending', `待存 +${st.new_count + st.edited_count} 句`);
        }
      } else {
        const imgTotal = previewData.messages.reduce((acc, m) => acc + (m.images ? m.images.length : 0), 0);
        metaEl.textContent = `已识别 ${total} 句${imgTotal ? ` · ${imgTotal} 图` : ''}（本地桥未启动，将直接下载 .md）`;
        setSyncLiveBadge('pending', '记忆桥未启动');
      }
      renderPortals();
    } catch (e) {
      if (!silent) {
        platformTag.textContent = 'PAGE';
        titleEl.textContent = currentTab.title || '当前页面';
        metaEl.textContent = '刷新当前页或点击上方厂商图标开始聊天';
        setSyncLiveBadge('', '等待连接');
      }
      renderPortals();
    }
  } finally {
    pageRefreshInFlight = false;
  }
}

function downloadMdFallback(data, mdOverride = null) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
  let md = mdOverride;
  if (!md) {
    const lines = [
      '---',
      'schema: hajimi-c-bridge/v1',
      `platform: ${data.platform}`,
      `chat_id: ${data.chat_id}`,
      `title: ${data.title}`,
      `source_url: ${data.url}`,
      `exported_at: ${now.toLocaleString()}`,
      '---',
      '',
      `# ${data.title}（${data.platform}）`,
      '',
    ];
    data.messages.forEach((m, i) => {
      lines.push(`### #${i + 1} ${m.role === 'user' ? '用户 (Master)' : 'AI 助手'}`);
      if (m.text) lines.push(m.text);
      (m.images || []).forEach((im) => lines.push(`- [图片] ${im.src || im.alt || 'image'}`));
      lines.push('');
    });
    md = lines.join('\n');
  }
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeName = (data.title || 'chat').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 28);
  chrome.downloads.download({ url, filename: `${ts}_${data.platform}_${safeName}.md`, saveAs: false });
}

async function ensureBridgeOnline() {
  if (bridgeOnline) return true;
  await fetchHealthAndConfig(true);
  if (bridgeOnline) {
    refreshRecentFeed();
    refreshPageStatus(true);
  }
  return bridgeOnline;
}

btnPack.addEventListener('click', async () => {
  if (!currentTab || !currentTab.id) return;
  await ensureBridgeOnline();
  btnPack.disabled = true;
  packLabel.textContent = '抓取中...';
  resultBox.style.display = 'none';

  try {
    const fullData = await extractFromTab(currentTab.id, true);
    if (!fullData.messages.length) throw new Error('没有抓到对话消息，请确认页面已加载完成');

    if (!bridgeOnline) {
      downloadMdFallback(fullData);
      showResult(`<div class="res-line">本地桥未启动，已直接下载 <code>.md</code> 兜底（共 ${fullData.messages.length} 句）。</div>`, 'warn');
      return;
    }

    packLabel.textContent = '摘要写入中...';
    const resp = await fetch(`${BRIDGE_URL}/api/pack`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullData),
    });
    const res = await resp.json();
    if (!resp.ok || !res.ok) throw new Error(res.error || '本地记忆桥返回失败');

    if (res.status === 'up_to_date') {
      showResult(`<div class="res-line">${escapeHtml(res.message)}</div>`, 'warn');
      return;
    }

    if (cfgDl.checked && res.md_chunk) downloadMdFallback(fullData, res.md_chunk);

    const s = res.summary || {};
    const m0 = res.mem0 || {};
    const d = res.diary || {};
    const mem0Txt = m0.status === 'synced'
      ? `星盘已点亮 +${m0.added} 颗（${escapeHtml(m0.user_id || '')}）`
      : (m0.status === 'queued_offline'
        ? `星盘待机，已入本地队列 ${m0.queued} 条`
        : `星盘：${escapeHtml(m0.status || '跳过')}`);

    const imgLine = (res.saved_images && res.saved_images.length)
      ? `<div class="res-line">归档原图：<b>${res.saved_images.length} 张</b>${s._used_vision ? '（已多模态识图）' : ''}</div>`
      : '';
    const warnLine = d.size_warning ? `<div class="res-line" style="color:#FBBF24">${escapeHtml(d.size_warning)}</div>` : '';

    showResult(
      `<div class="res-line"><b>增量打包完成</b> · 新增 ${res.new_count} 句，跳过已存 ${res.already_synced} 句</div>` +
      imgLine +
      `<div class="res-line">日记已写入（${d.size_kb || 0} KB，已热备） · ${mem0Txt}</div>` +
      warnLine +
      `<div class="res-summary"><b>${escapeHtml(s.title || '')}</b><br/>${escapeHtml(s.one_liner || '')}</div>`
    );

    await Promise.all([refreshPageStatus(), refreshRecentFeed(), fetchHealthAndConfig(true)]);
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnPack.disabled = false;
    packLabel.textContent = '打包 .md';
  }
});

btnInject.addEventListener('click', async () => {
  if (!currentTab || !currentTab.id) return;
  if (!(await ensureBridgeOnline())) {
    showResult('请先启动 <code>启动记忆桥.bat</code> 再合成注入热脑包', 'warn');
    return;
  }

  btnInject.disabled = true;
  injectLabel.textContent = '合成中...';
  resultBox.style.display = 'none';

  try {
    const plat = encodeURIComponent((previewData && previewData.platform) || '');
    const r = await fetch(`${BRIDGE_URL}/api/hotbrain?platform=${plat}`, { cache: 'no-store' });
    const hb = await r.json();
    if (!r.ok || !hb.ok) throw new Error(hb.error || '合成热脑包失败');

    injectLabel.textContent = '挂载中...';
    const inj = await sendToTab(currentTab.id, { type: 'INJECT_HOTBRAIN', hotbrain: hb });
    if (!inj || !inj.ok) throw new Error((inj && inj.error) || '注入失败');

    const st = hb.stats || {};
    if (inj.method === 'inline_text') {
      showResult(
        `<div class="res-line"><b>已自动切换「纯文本浓缩记忆」直填输入框</b>（${inj.size_kb || hb.inline_kb || 0} KB）</div>` +
        `<div class="res-line" style="color:#E5E7EB">该网站不支持自动挂载 .md 附件，已直接把浓缩灵魂+近期记忆填入聊天框，补充你的话回车即可！</div>`
      );
    } else {
      const modeLabel = hb.mode === 'compact' ? '浓缩快装版' : '完整满血版';
      showResult(
        `<div class="res-line"><b>热脑包已挂载（${modeLabel}）</b> · <code>${escapeHtml(inj.filename || hb.filename)}</code> (${hb.size_kb} KB)</div>` +
        `<div class="res-line">跨端接力 ${st.c_end_relay_kb || 0} KB · C端动态 ${st.recent_diary_entries || 0} 条 · 星盘 ${st.mem0_stars || 0} 颗</div>` +
        `<div class="res-line" style="color:#E5E7EB">直接在输入框打字回车即可，不会自动发送。</div>`
      );
    }
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnInject.disabled = false;
    injectLabel.textContent = '注入记忆';
  }
});

async function doRecall() {
  if (!currentTab || !currentTab.id) return;
  if (!(await ensureBridgeOnline())) {
    showResult('请先启动本地记忆桥再检索星盘记忆', 'warn');
    return;
  }
  btnRecall.disabled = true;
  btnRecall.textContent = '检索中';

  try {
    let q = recallInput.value.trim();
    if (!q) {
      const inpRes = await sendToTab(currentTab.id, { type: 'GET_INPUT_TEXT' });
      q = (inpRes && inpRes.text ? inpRes.text : '').trim();
    }
    if (!q) throw new Error('请输入关键词，或先在网页输入框打一句话');

    const r = await fetch(`${BRIDGE_URL}/api/recall`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q, limit: 5 }),
    });
    const data = await r.json();
    if (!r.ok || !data.ok) throw new Error(data.error || '检索失败');

    if (!data.count) {
      showResult(`未检索到与「${escapeHtml(q)}」相关的记忆`, 'warn');
      return;
    }

    const inj = await sendToTab(currentTab.id, {
      type: 'INJECT_RECALL',
      snippet: data.snippet,
      count: data.count,
    });
    if (!inj || !inj.ok) throw new Error((inj && inj.error) || '注入输入框失败');

    showResult(`<div class="res-line">已捞出 <b>${data.count}</b> 条相关记忆（<code>${escapeHtml(data.source)}</code>）并前置到输入框。</div>`);
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnRecall.disabled = false;
    btnRecall.textContent = '捞星盘';
  }
}

btnRecall.addEventListener('click', doRecall);
recallInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') doRecall();
});

if (apiStatusJump) {
  apiStatusJump.addEventListener('click', () => switchViewTab('config'));
}
if (btnRefreshRecent) {
  btnRefreshRecent.addEventListener('click', async () => {
    await ensureBridgeOnline();
    await refreshRecentFeed();
  });
}
if (btnQuickTestApi) {
  btnQuickTestApi.addEventListener('click', async () => {
    if (!(await ensureBridgeOnline())) {
      showResult('请先启动本地记忆桥 :8769', 'warn');
      return;
    }
    btnQuickTestApi.disabled = true;
    btnQuickTestApi.textContent = '测速中';
    try {
      const first = llmProviders.find((p) => p && p.base_url && p.api_key);
      const payload = first
        ? { base_url: first.base_url, api_key: first.api_key, model: first.model || cfgModel.value, name: first.name || '主线路' }
        : { base_url: '', api_key: '', model: cfgModel.value || '', name: '', use_env: true };
      const r = await fetch(`${BRIDGE_URL}/api/llm/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        showResult(`<div class="res-line"><b>API 联通正常</b> · <code>${escapeHtml(d.model)}</code> · 延迟 ${d.elapsed_ms}ms</div>`);
      } else {
        showResult(`API 测试失败：${escapeHtml(d.error || '连接异常')}`, 'err');
      }
      await fetchHealthAndConfig(true);
    } catch (e) {
      showResult(`测速异常：${escapeHtml(e.message || e)}`, 'err');
    } finally {
      btnQuickTestApi.disabled = false;
      btnQuickTestApi.textContent = '测速';
    }
  });
}

if (btnAddProvider) {
  btnAddProvider.addEventListener('click', () => {
    const idx = llmProviders.length + 1;
    llmProviders.push({
      id: 'p_' + Date.now().toString(36),
      name: idx === 1 ? '主线路' : `备用防灾 ${idx}`,
      base_url: '',
      api_key: '',
      model: cfgModel.value.trim() || 'gpt-6-luna',
      enabled: true,
    });
    renderProviderCards();
  });
}
if (btnEnvPickModel) {
  btnEnvPickModel.addEventListener('click', () => {
    openModelPicker({ mode: 'env', index: -1, base_url: '', api_key: '', selected: cfgModel.value.trim(), use_env: true });
  });
}
if (btnEnvTest) {
  btnEnvTest.addEventListener('click', async () => {
    btnEnvTest.disabled = true;
    btnEnvTest.textContent = '测速中';
    try {
      const r = await fetch(`${BRIDGE_URL}/api/llm/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base_url: '', api_key: '', model: cfgModel.value.trim(), use_env: true }),
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        showResult(`<div class="res-line"><b>本机 .env 线路联通</b> · <code>${escapeHtml(d.model)}</code> · ${d.elapsed_ms}ms</div>`);
      } else {
        showResult(`本机 .env 线路失败：${escapeHtml(d.error || '异常')}`, 'err');
      }
      await fetchHealthAndConfig(true);
    } catch (e) {
      showResult(`测速异常：${escapeHtml(e.message || e)}`, 'err');
    } finally {
      btnEnvTest.disabled = false;
      btnEnvTest.textContent = '测速';
    }
  });
}

if (homeCompressHint) {
  homeCompressHint.addEventListener('click', () => switchViewTab('config'));
}
async function saveCompressConfigOnly() {
  if (!bridgeOnline) {
    showResult('请先启动本地记忆桥 :8769 再保存', 'warn');
    return;
  }
  const val = Math.max(4, parseFloat((cfgCompressVal && cfgCompressVal.value) || '60') || 60);
  const unit = (cfgCompressUnit && cfgCompressUnit.value === 'MB') ? 'MB' : 'KB';
  if (btnCompressSave) {
    btnCompressSave.disabled = true;
    btnCompressSave.textContent = '保存中';
  }
  try {
    const r = await fetch(`${BRIDGE_URL}/api/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compress_enabled: cfgCompressEnabled ? cfgCompressEnabled.checked : true,
        compress_threshold_value: val,
        compress_threshold_unit: unit,
        compress_api_base_url: cfgCompressUrl ? cfgCompressUrl.value.trim() : '',
        compress_api_key: cfgCompressKey ? cfgCompressKey.value.trim() : '',
        compress_model: cfgCompressModel ? cfgCompressModel.value.trim() : '',
      }),
    });
    const d = await r.json();
    if (r.ok && d.ok) {
      if (d.compress_status) renderCompressStatus(d.compress_status);
      if (compressLastInfo) {
        compressLastInfo.className = 'p-status show ok';
        compressLastInfo.textContent = `✓ 已保存自动压缩设置（阈值 ${val} ${unit}）`;
      }
      updateCompressWarnTip();
    } else {
      throw new Error((d && d.error) || '保存失败');
    }
  } catch (e) {
    if (compressLastInfo) {
      compressLastInfo.className = 'p-status show err';
      compressLastInfo.textContent = `✗ 保存失败：${e.message || e}`;
    }
  } finally {
    if (btnCompressSave) {
      btnCompressSave.disabled = false;
      btnCompressSave.textContent = '保存';
    }
  }
}

if (btnCompressSave) btnCompressSave.addEventListener('click', saveCompressConfigOnly);
if (cfgCompressEnabled) cfgCompressEnabled.addEventListener('change', () => { updateCompressWarnTip(); saveCompressConfigOnly(); });
if (cfgCompressVal) {
  cfgCompressVal.addEventListener('input', updateCompressWarnTip);
  cfgCompressVal.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveCompressConfigOnly(); });
}
if (cfgCompressUnit) cfgCompressUnit.addEventListener('change', updateCompressWarnTip);
if (btnCompressKeyEye && cfgCompressKey) {
  btnCompressKeyEye.addEventListener('click', () => {
    cfgCompressKey.type = cfgCompressKey.type === 'password' ? 'text' : 'password';
  });
}
if (btnCompressPickModel) {
  btnCompressPickModel.addEventListener('click', () => {
    const u = cfgCompressUrl ? cfgCompressUrl.value.trim() : '';
    const k = cfgCompressKey ? cfgCompressKey.value.trim() : '';
    const first = llmProviders.find((p) => p && p.base_url && p.api_key);
    openModelPicker({
      mode: 'compress',
      index: -1,
      base_url: u || (first ? first.base_url : ''),
      api_key: k || (first ? first.api_key : ''),
      selected: cfgCompressModel ? cfgCompressModel.value.trim() : '',
      use_env: !(u && k) && !first,
    });
  });
}
if (btnCompressNow) {
  btnCompressNow.addEventListener('click', async () => {
    if (!bridgeOnline) {
      showResult('请先启动本地记忆桥 :8769', 'warn');
      return;
    }
    btnCompressNow.disabled = true;
    btnCompressNow.textContent = '压缩中...';
    if (compressLastInfo) {
      compressLastInfo.className = 'p-status show';
      compressLastInfo.textContent = '正在调用压缩模型提炼昨天/前天记忆精华...';
    }
    try {
      const r = await fetch(`${BRIDGE_URL}/api/compress/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force: true }),
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        showResult(`<div class="res-line"><b>记忆压缩完成</b> · ${escapeHtml(d.message || '完成')}</div>`);
      } else {
        showResult(`压缩失败：${escapeHtml(d.error || '未知异常')}`, 'err');
      }
      if (d && d.status) renderCompressStatus(d.status);
      await fetchHealthAndConfig(true);
    } catch (e) {
      showResult(`压缩请求失败：${escapeHtml(e.message || e)}`, 'err');
    } finally {
      btnCompressNow.disabled = false;
      btnCompressNow.textContent = '立即压缩';
    }
  });
}

if (modelPickerSearch) modelPickerSearch.addEventListener('input', renderModelPickerList);
if (btnModelPickerRefresh) btnModelPickerRefresh.addEventListener('click', loadModelsForPicker);
if (btnModelPickerCancel) btnModelPickerCancel.addEventListener('click', closeModelPicker);
if (btnModelPickerApply) btnModelPickerApply.addEventListener('click', applyModelPickerSelection);
if (modelPickerModal) {
  modelPickerModal.addEventListener('click', (e) => {
    if (e.target === modelPickerModal) closeModelPicker();
  });
}

document.getElementById('q-c-diary').addEventListener('click', () => {
  cfgDiary.value = pathPresets.c_diary;
});
document.getElementById('q-v2-diary').addEventListener('click', () => {
  cfgDiary.value = pathPresets.master_diary;
});

btnSaveCfg.addEventListener('click', async () => {
  if (!bridgeOnline) {
    showResult('请先运行 <code>启动记忆桥.bat</code> 再保存设置', 'warn');
    return;
  }
  const cleanProviders = llmProviders
    .map((p, i) => ({
      id: p.id || `p_${i + 1}`,
      name: (p.name || `线路 ${i + 1}`).trim(),
      base_url: (p.base_url || '').trim(),
      api_key: (p.api_key || '').trim(),
      model: (p.model || cfgModel.value.trim() || 'gpt-6-luna').trim(),
      enabled: p.enabled !== false,
    }))
    .filter((p) => p.base_url || p.api_key);
  const patch = {
    diary_path: cfgDiary.value.trim(),
    llm_model: cfgModel.value.trim() || 'gpt-6-luna',
    llm_providers: cleanProviders,
    compress_enabled: cfgCompressEnabled ? cfgCompressEnabled.checked : true,
    compress_threshold_value: Math.max(4, parseFloat((cfgCompressVal && cfgCompressVal.value) || '60') || 60),
    compress_threshold_unit: (cfgCompressUnit && cfgCompressUnit.value === 'MB') ? 'MB' : 'KB',
    compress_api_base_url: cfgCompressUrl ? cfgCompressUrl.value.trim() : '',
    compress_api_key: cfgCompressKey ? cfgCompressKey.value.trim() : '',
    compress_model: cfgCompressModel ? cfgCompressModel.value.trim() : '',
    mem0_user_id: selectedUid,
    auto_sync_c_end: cfgAutoSync ? cfgAutoSync.checked : true,
    auto_inject_blank_chat: cfgAutoInject.checked,
    sync_mem0: cfgMem0.checked,
    browser_download_copy: cfgDl.checked,
  };
  try {
    const r = await fetch(`${BRIDGE_URL}/api/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const res = await r.json();
    if (res.ok) {
      const cnt = (res.config.llm_providers || []).length;
      showResult(`<div class="res-line"><b>配置已保存</b> · ${cnt ? `已启用 ${cnt} 条自定义防灾线路` : '使用本机 .env 默认线路'}</div>`);
      await fetchHealthAndConfig(false);
    }
  } catch (e) {
    showResult(`保存失败：${escapeHtml(e.message || e)}`, 'err');
  }
});

function formatDur(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function updateAudioPlayUI(isPlaying) {
  btnPlayAudio.classList.toggle('is-playing', isPlaying);
  iconAudioPlay.style.display = isPlaying ? 'none' : 'block';
  iconAudioPause.style.display = isPlaying ? 'block' : 'none';
  btnPlayAudio.title = isPlaying ? '暂停试听' : '播放试听';
}

function stopAndResetAudio() {
  if (audioEl) {
    try {
      audioEl.pause();
      audioEl.currentTime = 0;
    } catch (_) {}
  }
  audioLoadedId = null;
  updateAudioPlayUI(false);
  mediaAudioBar.classList.remove('show');
  mediaAudioSeek.value = 0;
  mediaAudioTime.textContent = '0:00 / 0:00';
}

function ensureAudioElement() {
  if (audioEl) return audioEl;
  audioEl = new Audio();
  audioEl.preload = 'metadata';
  audioEl.addEventListener('timeupdate', () => {
    const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0
      ? audioEl.duration
      : (currentMediaItem && currentMediaItem.duration_sec ? currentMediaItem.duration_sec : 0);
    const cur = audioEl.currentTime || 0;
    mediaAudioTime.textContent = `${formatDur(cur)} / ${formatDur(dur)}`;
    if (!audioSeeking && dur > 0) {
      mediaAudioSeek.max = dur;
      mediaAudioSeek.value = cur;
    }
  });
  audioEl.addEventListener('loadedmetadata', () => {
    const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
    if (dur > 0) {
      mediaAudioSeek.max = dur;
      mediaAudioTime.textContent = `${formatDur(audioEl.currentTime || 0)} / ${formatDur(dur)}`;
    }
  });
  audioEl.addEventListener('play', () => {
    updateAudioPlayUI(true);
    mediaAudioBar.classList.add('show');
  });
  audioEl.addEventListener('pause', () => {
    updateAudioPlayUI(false);
  });
  audioEl.addEventListener('ended', () => {
    updateAudioPlayUI(false);
    mediaAudioSeek.value = 0;
  });
  audioEl.addEventListener('error', () => {
    updateAudioPlayUI(false);
    showResult('音频加载或播放失败，请确认记忆桥 <code>:8769</code> 在线', 'err');
  });
  return audioEl;
}

async function revealMediaFile(kind) {
  if (!currentMediaItem || !currentMediaItem[kind]) return;
  if (!bridgeOnline) {
    showResult('请先启动本地记忆桥 <code>:8769</code> 再打开文件位置', 'warn');
    return;
  }
  const btn = kind === 'video' ? btnRevealVideo : btnRevealAudio;
  btn.disabled = true;
  try {
    const r = await fetch(`${BRIDGE_URL}/api/media/reveal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: currentMediaItem.id, kind }),
    });
    const data = await r.json();
    if (!r.ok || !data.ok) throw new Error((data && data.error) || '打开文件夹失败');
    showResult(`<div class="res-line">已在文件资源管理器定位：<code>${escapeHtml(data.path)}</code></div>`);
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btn.disabled = !(currentMediaItem && currentMediaItem[kind]);
  }
}

function syncMediaChecks() {
  const hasVid = Boolean(currentMediaItem && currentMediaItem.video);
  const hasAud = Boolean(currentMediaItem && currentMediaItem.audio);
  const avail = (hasVid ? 1 : 0) + (hasAud ? 1 : 0);
  const checked = (hasVid && mediaChkVideo.checked ? 1 : 0) + (hasAud && mediaChkAudio.checked ? 1 : 0);
  mediaCheckAll.disabled = avail === 0;
  mediaCheckAll.checked = avail > 0 && checked === avail;
  mediaCheckAll.indeterminate = checked > 0 && checked < avail;
  btnMediaInsert.disabled = checked === 0;
}

function renderMediaItem(item, preserveChecks = false) {
  const prevId = currentMediaItem ? currentMediaItem.id : null;
  currentMediaItem = item && (item.video || item.audio) ? item : null;
  if (!currentMediaItem || (prevId && currentMediaItem.id !== prevId)) {
    stopAndResetAudio();
  }
  if (!currentMediaItem) {
    mediaChipVideo.classList.add('is-empty');
    mediaChipAudio.classList.add('is-empty');
    mediaChkVideo.disabled = true;
    mediaChkAudio.disabled = true;
    mediaChkVideo.checked = false;
    mediaChkAudio.checked = false;
    btnRevealVideo.disabled = true;
    btnRevealVideo.title = '打开文件所在位置';
    btnRevealAudio.disabled = true;
    btnRevealAudio.title = '打开文件所在位置';
    btnPlayAudio.disabled = true;
    mediaVideoSize.textContent = '待导入';
    mediaAudioSize.textContent = '待导入';
    mediaMetaLine.classList.remove('show');
    syncMediaChecks();
    return;
  }

  if (currentMediaItem.video) {
    mediaChipVideo.classList.remove('is-empty');
    mediaChkVideo.disabled = false;
    btnRevealVideo.disabled = false;
    btnRevealVideo.title = currentMediaItem.video.path
      ? `打开位置：${currentMediaItem.video.path}`
      : '打开文件所在位置';
    if (!preserveChecks) mediaChkVideo.checked = true;
    mediaVideoSize.textContent = `${currentMediaItem.video.size_mb} MB`;
  } else {
    mediaChipVideo.classList.add('is-empty');
    mediaChkVideo.disabled = true;
    mediaChkVideo.checked = false;
    btnRevealVideo.disabled = true;
    btnRevealVideo.title = '打开文件所在位置';
    mediaVideoSize.textContent = '无视频';
  }

  if (currentMediaItem.audio) {
    mediaChipAudio.classList.remove('is-empty');
    mediaChkAudio.disabled = false;
    btnRevealAudio.disabled = false;
    btnRevealAudio.title = currentMediaItem.audio.path
      ? `打开位置：${currentMediaItem.audio.path}`
      : '打开文件所在位置';
    btnPlayAudio.disabled = false;
    if (!preserveChecks) mediaChkAudio.checked = true;
    mediaAudioSize.textContent = `${currentMediaItem.audio.size_mb} MB`;
  } else {
    mediaChipAudio.classList.add('is-empty');
    mediaChkAudio.disabled = true;
    mediaChkAudio.checked = false;
    btnRevealAudio.disabled = true;
    btnRevealAudio.title = '打开文件所在位置';
    btnPlayAudio.disabled = true;
    mediaAudioSize.textContent = '无音轨';
  }

  const dur = currentMediaItem.duration_sec ? formatDur(currentMediaItem.duration_sec) : '';
  mediaMetaTitle.textContent = `${currentMediaItem.title}${dur ? ` · ${dur}` : ''}`;
  mediaMetaTitle.title = currentMediaItem.title;
  mediaMetaLine.classList.add('show');
  syncMediaChecks();
}

async function fetchLatestMedia() {
  if (!bridgeOnline) {
    renderMediaItem(null);
    return;
  }
  try {
    const r = await fetch(`${BRIDGE_URL}/api/media/latest`, { cache: 'no-store' });
    const data = await r.json();
    if (data && data.ok && data.item) renderMediaItem(data.item);
    else renderMediaItem(null);
  } catch (_) {
    renderMediaItem(null);
  }
}

btnMediaUrlToggle.addEventListener('click', () => {
  const tabUrl = currentTab && currentTab.url ? currentTab.url : '';
  const isAiChatPage = /gemini\.google\.com|aistudio\.google\.com|chatgpt\.com|openai\.com|claude\.ai|doubao\.com|deepseek\.com|kimi\.com|kimi\.moonshot\.cn|qianwen\.com|yuanbao\.tencent\.com|grok\.com|chatglm\.cn|yiyan\.baidu\.com|ernie\.baidu\.com|metaso\.cn/i.test(tabUrl);
  if (/^https?:\/\//i.test(tabUrl) && !isAiChatPage) {
    mediaUrlInput.value = tabUrl;
  } else if (isAiChatPage && !mediaUrlInput.value.trim()) {
    showResult('当前在对话页，请直接在输入框粘贴 B 站 / YouTube / 抖音视频链接再点「提取」', 'warn');
  }
  mediaUrlInput.focus();
  mediaUrlInput.select();
});

function stopMediaTaskPolling() {
  if (mediaTaskPollTimer) {
    clearInterval(mediaTaskPollTimer);
    mediaTaskPollTimer = null;
  }
}

function setMediaFetchRunningUI(running, task = null) {
  isMediaTaskRunning = Boolean(running);
  if (mediaTabBadge) mediaTabBadge.classList.toggle('show', isMediaTaskRunning);
  if (running) {
    btnMediaFetch.disabled = false;
    btnMediaFetch.classList.add('is-cancel');
    btnMediaFetch.textContent = '取消';
    btnMediaFetch.title = '取消当前视频提取';
    mediaUrlInput.readOnly = true;
    btnMediaUrlToggle.disabled = true;
    btnMediaLocal.disabled = true;
    const stage = (task && task.stage) || '正在下载视频...';
    const sec = task && Number.isFinite(task.elapsed_sec) ? Math.floor(task.elapsed_sec) : 0;
    showResult(
      `<div class="res-line"><b>⏳ ${escapeHtml(stage)}</b>（已用 ${sec}s）</div>` +
      `<div class="res-line" style="color:#9CA3AF">关闭弹窗也会继续下载；点右侧「取消」可立即停止。</div>`,
      'warn'
    );
  } else {
    btnMediaFetch.disabled = false;
    btnMediaFetch.classList.remove('is-cancel');
    btnMediaFetch.textContent = '提取';
    btnMediaFetch.title = '';
    mediaUrlInput.readOnly = false;
    btnMediaUrlToggle.disabled = false;
    btnMediaLocal.disabled = false;
  }
}

function parseTaskFinishedAgeSec(finishedAt) {
  if (!finishedAt) return Infinity;
  const ts = Date.parse(String(finishedAt).replace(/\//g, '-'));
  if (!Number.isFinite(ts)) return Infinity;
  return (Date.now() - ts) / 1000;
}

async function pollMediaTaskOnce(isInit = false) {
  if (!bridgeOnline) {
    stopMediaTaskPolling();
    if (isMediaTaskRunning) setMediaFetchRunningUI(false);
    return;
  }
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), 3500);
  let data = null;
  try {
    const r = await fetch(`${BRIDGE_URL}/api/media/task`, { cache: 'no-store', signal: ctrl.signal });
    data = await r.json();
  } catch (_) {
    if (!isInit && isMediaTaskRunning) {
      stopMediaTaskPolling();
      setMediaFetchRunningUI(false);
      showResult('连接本地记忆桥超时，已解锁按钮（可重新点击提取）', 'err');
    }
    return;
  } finally {
    clearTimeout(tid);
  }

  const task = data && data.task;
  if (!task || task.status === 'idle') {
    stopMediaTaskPolling();
    if (isMediaTaskRunning) setMediaFetchRunningUI(false);
    return;
  }

  if (task.status === 'running') {
    activeMediaTaskId = task.task_id || activeMediaTaskId;
    if (task.url && !mediaUrlInput.value.trim()) {
      mediaUrlInput.value = task.url;
    }
    setMediaFetchRunningUI(true, task);
    if (!mediaTaskPollTimer) {
      mediaTaskPollTimer = setInterval(() => {
        pollMediaTaskOnce(false);
      }, 700);
    }
    return;
  }

  stopMediaTaskPolling();
  const wasWatchingThis = Boolean(activeMediaTaskId && task.task_id === activeMediaTaskId);
  setMediaFetchRunningUI(false);

  if (task.status === 'done' && task.item) {
    activeMediaTaskId = null;
    if (wasWatchingThis || !isInit) {
      renderMediaItem(task.item);
      mediaUrlInput.value = '';
      const warnHtml = (task.item.warnings && task.item.warnings.length)
        ? `<div class="res-line" style="color:#FBBF24">${escapeHtml(task.item.warnings.join('；'))}</div>`
        : '';
      showResult(
        `<div class="res-line"><b>视频与音频已备好</b> · <code>${escapeHtml(task.item.title)}</code></div>` +
        `<div class="res-line">勾选下方要发送的文件，点「确认填入聊天」即可！</div>` + warnHtml
      );
    }
    return;
  }

  if (task.status === 'error') {
    activeMediaTaskId = null;
    if (wasWatchingThis || !isInit || parseTaskFinishedAgeSec(task.finished_at) <= 90) {
      showResult(escapeHtml(task.error || '视频下载提取失败'), 'err');
    }
    return;
  }

  if (task.status === 'cancelled') {
    activeMediaTaskId = null;
    if (wasWatchingThis || !isInit) {
      showResult('已取消视频提取，可以换链接或重新点击「提取」', 'warn');
    }
  }
}

async function cancelMediaUrlImport() {
  btnMediaFetch.disabled = true;
  btnMediaFetch.textContent = '取消中';
  stopMediaTaskPolling();
  try {
    await fetch(`${BRIDGE_URL}/api/media/task/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch (_) {}
  activeMediaTaskId = null;
  setMediaFetchRunningUI(false);
  showResult('已取消视频提取', 'warn');
}

async function runMediaUrlImport() {
  if (isMediaTaskRunning) {
    await cancelMediaUrlImport();
    return;
  }
  if (!bridgeOnline) {
    showResult('请先启动本地记忆桥 <code>:8769</code> 再导入视频链接', 'warn');
    return;
  }
  const url = mediaUrlInput.value.trim();
  if (!url) {
    showResult('请先粘贴 B 站 / YouTube / 抖音视频链接', 'warn');
    return;
  }
  btnMediaFetch.disabled = true;
  btnMediaFetch.textContent = '启动中';
  btnMediaUrlToggle.disabled = true;
  btnMediaLocal.disabled = true;
  resultBox.style.display = 'none';
  try {
    let resp = null;
    try {
      resp = await chrome.runtime.sendMessage({
        type: 'BG_MEDIA_START_URL',
        url,
        tabId: currentTab && currentTab.id ? currentTab.id : null,
      });
    } catch (_) {
      const r = await fetch(`${BRIDGE_URL}/api/media/import_url_async`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      resp = await r.json();
    }
    if (!resp || !resp.ok || !resp.task) {
      throw new Error((resp && resp.error) || '启动视频提取失败');
    }
    activeMediaTaskId = resp.task.task_id || null;
    setMediaFetchRunningUI(true, resp.task);
    stopMediaTaskPolling();
    mediaTaskPollTimer = setInterval(() => {
      pollMediaTaskOnce(false);
    }, 700);
  } catch (e) {
    setMediaFetchRunningUI(false);
    showResult(escapeHtml(e.message || e), 'err');
  }
}

btnMediaFetch.addEventListener('click', runMediaUrlImport);
mediaUrlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') runMediaUrlImport();
});

btnMediaLocal.addEventListener('click', async () => {
  if (!bridgeOnline) {
    showResult('请先启动本地记忆桥 <code>:8769</code> 再导入本地视频', 'warn');
    return;
  }
  btnMediaLocal.disabled = true;
  btnMediaLocal.textContent = '选文件中...';
  resultBox.style.display = 'none';
  try {
    const resp = await chrome.runtime.sendMessage({
      type: 'BG_MEDIA_PICK_LOCAL',
      tabId: currentTab && currentTab.id ? currentTab.id : null,
    });
    if (!resp || !resp.ok) throw new Error((resp && resp.error) || '导入本地视频失败');
    if (resp.cancelled || !resp.item) return;
    renderMediaItem(resp.item);
    showResult(`<div class="res-line"><b>本地视频已导入并抽好音频.mp3</b> · 勾选后点「确认填入聊天」</div>`);
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnMediaLocal.disabled = false;
    btnMediaLocal.textContent = '导入视频.mp4';
  }
});

mediaCheckAll.addEventListener('change', () => {
  const checked = mediaCheckAll.checked;
  if (!mediaChkVideo.disabled) mediaChkVideo.checked = checked;
  if (!mediaChkAudio.disabled) mediaChkAudio.checked = checked;
  syncMediaChecks();
});
mediaChkVideo.addEventListener('change', syncMediaChecks);
mediaChkAudio.addEventListener('change', syncMediaChecks);

// Click card body to toggle checkbox without interfering with reveal/play buttons
mediaChipVideo.addEventListener('click', (e) => {
  if (e.target.closest('button') || e.target === mediaChkVideo || mediaChkVideo.disabled) return;
  mediaChkVideo.checked = !mediaChkVideo.checked;
  syncMediaChecks();
});
mediaChipAudio.addEventListener('click', (e) => {
  if (e.target.closest('button') || e.target === mediaChkAudio || mediaChkAudio.disabled) return;
  mediaChkAudio.checked = !mediaChkAudio.checked;
  syncMediaChecks();
});

btnRevealVideo.addEventListener('click', (e) => {
  e.stopPropagation();
  revealMediaFile('video');
});
btnRevealAudio.addEventListener('click', (e) => {
  e.stopPropagation();
  revealMediaFile('audio');
});

btnPlayAudio.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (!currentMediaItem || !currentMediaItem.audio) return;
  if (!bridgeOnline) {
    showResult('请先启动本地记忆桥 <code>:8769</code> 再试听音频', 'warn');
    return;
  }
  const el = ensureAudioElement();
  const itemKey = `${currentMediaItem.id}:${currentMediaItem.audio.url}`;
  if (audioLoadedId !== itemKey) {
    audioLoadedId = itemKey;
    el.src = `${BRIDGE_URL}${currentMediaItem.audio.url}?t=${Date.now()}`;
    el.load();
  }
  if (el.paused) {
    try {
      await el.play();
    } catch (err) {
      showResult(`音频播放失败：${escapeHtml(err.message || err)}`, 'err');
    }
  } else {
    el.pause();
  }
});

mediaAudioSeek.addEventListener('pointerdown', () => { audioSeeking = true; });
mediaAudioSeek.addEventListener('pointerup', () => { audioSeeking = false; });
mediaAudioSeek.addEventListener('input', () => {
  if (!audioEl) return;
  const val = parseFloat(mediaAudioSeek.value);
  if (Number.isFinite(val)) {
    const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 0;
    mediaAudioTime.textContent = `${formatDur(val)} / ${formatDur(dur)}`;
  }
});
mediaAudioSeek.addEventListener('change', () => {
  audioSeeking = false;
  if (!audioEl) return;
  const val = parseFloat(mediaAudioSeek.value);
  if (Number.isFinite(val)) audioEl.currentTime = val;
});
btnAudioStop.addEventListener('click', (e) => {
  e.stopPropagation();
  stopAndResetAudio();
});

btnMediaClear.addEventListener('click', async () => {
  stopAndResetAudio();
  try {
    await fetch(`${BRIDGE_URL}/api/media/clear`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  } catch (_) {}
  renderMediaItem(null);
});

btnMediaInsert.addEventListener('click', async () => {
  if (!currentTab || !currentTab.id) return;
  if (!currentMediaItem) return;
  const items = [];
  if (mediaChkVideo.checked && currentMediaItem.video) items.push(currentMediaItem.video);
  if (mediaChkAudio.checked && currentMediaItem.audio) items.push(currentMediaItem.audio);
  if (!items.length) return;

  btnMediaInsert.disabled = true;
  btnMediaInsert.textContent = '填入中...';
  resultBox.style.display = 'none';
  try {
    const res = await sendToTab(currentTab.id, { type: 'ATTACH_MEDIA_ITEMS', items });
    if (!res || !res.ok) throw new Error((res && res.error) || '填入附件失败');
    showResult(
      `<div class="res-line"><b>已填入 ${res.count} 个附件</b> · ${escapeHtml((res.names || []).join(' + '))}</div>` +
      `<div class="res-line" style="color:#E5E7EB">在聊天框确认附件挂好后打字回车即可，不会自动发送。</div>`
    );
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnMediaInsert.textContent = '确认填入聊天';
    syncMediaChecks();
  }
});

// ===========================================================================
// TOP AI VENDOR SWITCHER (In-Place Tab Switching + Custom URL Backdoor)
// ===========================================================================
function applyPortalRailState(open) {
  portalRailOpen = Boolean(open);
  if (portalSection) portalSection.classList.toggle('is-collapsed', !portalRailOpen);
  if (btnPortalToggle) btnPortalToggle.textContent = portalRailOpen ? '收起' : '展开';
}

async function savePortalState() {
  try {
    await chrome.storage.local.set({
      [PORTAL_STORAGE_KEY]: aiPortals,
      [PORTAL_OPEN_KEY]: portalRailOpen,
    });
  } catch (_) {}
}

async function loadPortalState() {
  try {
    const res = await chrome.storage.local.get([PORTAL_STORAGE_KEY, PORTAL_LEGACY_KEY, PORTAL_OPEN_KEY, PORTAL_FILTER_KEY]);
    if (Array.isArray(res[PORTAL_STORAGE_KEY]) && res[PORTAL_STORAGE_KEY].length > 0) {
      aiPortals = res[PORTAL_STORAGE_KEY];
    } else {
      const legacyCustom = Array.isArray(res[PORTAL_LEGACY_KEY])
        ? res[PORTAL_LEGACY_KEY].filter((it) => it && !it.builtin)
        : [];
      aiPortals = DEFAULT_AI_PORTALS.concat(legacyCustom);
      await chrome.storage.local.set({ [PORTAL_STORAGE_KEY]: aiPortals });
    }
    if (['recommend', 'cn', 'us', 'all'].includes(res[PORTAL_FILTER_KEY])) {
      activePortalCat = res[PORTAL_FILTER_KEY];
    }
    updatePortalCatButtons();
    if (typeof res[PORTAL_OPEN_KEY] === 'boolean') {
      applyPortalRailState(res[PORTAL_OPEN_KEY]);
    } else {
      applyPortalRailState(true);
    }
  } catch (_) {
    aiPortals = DEFAULT_AI_PORTALS.slice();
    updatePortalCatButtons();
    applyPortalRailState(true);
  }
}

function classifyPortal(p) {
  if (!p) return 'us';
  if (p.category === 'cn' || p.category === 'us') return p.category;
  if (p.builtin && CN_BUILTIN_IDS.has(p.builtin)) return 'cn';
  if (p.builtin) return 'us';
  const host = extractHostSafe(p.url);
  if (CN_HOST_RE.test(host) || CN_NAME_RE.test(String(p.name || ''))) return 'cn';
  return 'us';
}

function getVisiblePortals() {
  if (activePortalCat === 'recommend') {
    const picked = [];
    for (const key of RECOMMEND_ORDER) {
      const found = aiPortals.find((p) =>
        p.builtin === key || p.id === key ||
        (key === 'deepseek' && /deepseek/i.test(p.name || p.url)) ||
        (key === 'gemini' && /gemini\.google\.com/i.test(p.url || '')) ||
        (key === 'qianwen' && /qianwen\.com/i.test(p.url || ''))
      );
      if (found && !picked.includes(found)) picked.push(found);
    }
    return picked;
  }
  if (activePortalCat === 'cn') {
    return aiPortals.filter((p) => classifyPortal(p) === 'cn');
  }
  if (activePortalCat === 'us') {
    return aiPortals.filter((p) => classifyPortal(p) === 'us');
  }
  return aiPortals;
}

function updatePortalCatButtons() {
  portalCatBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cat === activePortalCat);
  });
}

portalCatBtns.forEach((btn) => {
  btn.addEventListener('click', async () => {
    const cat = btn.dataset.cat || 'all';
    activePortalCat = cat;
    updatePortalCatButtons();
    if (!portalRailOpen) {
      applyPortalRailState(true);
      try { await chrome.storage.local.set({ [PORTAL_OPEN_KEY]: true }); } catch (_) {}
    }
    try { await chrome.storage.local.set({ [PORTAL_FILTER_KEY]: activePortalCat }); } catch (_) {}
    renderPortals();
  });
});

function normalizePortalUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(s)) return 'https://' + s;
  return '';
}

function extractHostSafe(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
  } catch (_) {
    return '';
  }
}

function buildLetterBadge(name) {
  const ch = (String(name || '?').trim()[0] || '?').toUpperCase();
  let hash = 0;
  for (let i = 0; i < String(name || '').length; i++) {
    hash = (hash * 31 + String(name).charCodeAt(i)) >>> 0;
  }
  const el = document.createElement('span');
  el.className = 'portal-icon-letter';
  el.style.background = LETTER_GRADIENTS[hash % LETTER_GRADIENTS.length];
  el.textContent = ch;
  return el;
}

function buildPortalIconEl(portal) {
  const wrap = document.createElement('div');
  wrap.className = 'portal-icon';
  const img = document.createElement('img');
  img.alt = portal.name || '';
  const localIcon = portal.builtin && BUILTIN_PORTAL_ICON_FILES[portal.builtin];
  const faviconUrl = chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(portal.url)}&size=64`);
  let triedFallback = false;
  img.src = localIcon ? chrome.runtime.getURL(localIcon) : faviconUrl;
  img.addEventListener('error', () => {
    if (localIcon && !triedFallback) {
      triedFallback = true;
      img.src = faviconUrl;
      return;
    }
    wrap.innerHTML = '';
    wrap.appendChild(buildLetterBadge(portal.name || extractHostSafe(portal.url)));
  });
  img.addEventListener('load', () => {
    if (img.naturalWidth === 0) {
      wrap.innerHTML = '';
      wrap.appendChild(buildLetterBadge(portal.name || extractHostSafe(portal.url)));
    }
  });
  wrap.appendChild(img);
  return wrap;
}

async function teleportToPortal(portal, openNewTab = false) {
  if (!portal || !portal.url) return;
  try {
    const tab = currentTab || (await getActiveTab());
    if (openNewTab || !tab || !tab.id) {
      await chrome.tabs.create({ url: portal.url, active: true });
    } else {
      await chrome.tabs.update(tab.id, { url: portal.url });
    }
    setSyncLiveBadge('ready', `切换至 ${portal.name}...`);
    setTimeout(() => refreshPageStatus(true), 1200);
  } catch (e) {
    showResult(`切换失败：${escapeHtml(e.message || e)}`, 'err');
  }
}

function renderPortals() {
  if (!portalGrid) return;
  const curHost = currentTab && currentTab.url ? extractHostSafe(currentTab.url) : '';
  portalGrid.innerHTML = '';
  const visibleList = getVisiblePortals();
  visibleList.forEach((p) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'portal-tile';
    const pHost = extractHostSafe(p.url);
    if (curHost && pHost && (curHost === pHost || curHost.endsWith('.' + pHost))) {
      tile.classList.add('is-current');
    }
    tile.title = `${p.name} (${p.url})\n点击直接切换当前网页 · 按住 Ctrl 新开标签页`;

    const delBtn = document.createElement('span');
    delBtn.className = 'portal-del';
    delBtn.title = `移除 ${p.name}`;
    delBtn.textContent = '×';
    delBtn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      aiPortals = aiPortals.filter((it) => it.id !== p.id);
      await savePortalState();
      renderPortals();
    });

    const lbl = document.createElement('span');
    lbl.className = 'portal-label';
    lbl.textContent = p.name || pHost || 'AI';

    tile.appendChild(delBtn);
    tile.appendChild(buildPortalIconEl(p));
    tile.appendChild(lbl);
    tile.addEventListener('click', (ev) => {
      teleportToPortal(p, ev.ctrlKey || ev.metaKey || ev.shiftKey);
    });
    portalGrid.appendChild(tile);
  });

  // Always append the "+" custom URL tile at the end of the grid
  const addTile = document.createElement('button');
  addTile.type = 'button';
  addTile.className = 'portal-add-tile';
  addTile.title = '添加自定义 AI 网址';
  addTile.innerHTML =
    '<span class="portal-add-circle"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
    '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span>' +
    '<span>添加</span>';
  addTile.addEventListener('click', openPortalModal);
  portalGrid.appendChild(addTile);
}

function openPortalModal() {
  if (!portalModal) return;
  portalModalErr.classList.remove('show');
  portalModalErr.textContent = '';
  portalNameInput.value = '';
  portalUrlInput.value = '';
  portalModal.classList.add('open');
  setTimeout(() => portalNameInput.focus(), 20);
}

function closePortalModal() {
  if (!portalModal) return;
  portalModal.classList.remove('open');
}

async function saveNewPortalFromModal() {
  const url = normalizePortalUrl(portalUrlInput.value);
  if (!url) {
    portalModalErr.textContent = '请输入有效网址（例如 https://grok.com/）';
    portalModalErr.classList.add('show');
    portalUrlInput.focus();
    return;
  }
  const host = extractHostSafe(url);
  const name = portalNameInput.value.trim() || (host ? host.split('.')[0] : 'AI');
  const id = 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  aiPortals.push({ id, name: name.slice(0, 16), url });
  await savePortalState();
  renderPortals();
  closePortalModal();
  showResult(`<div class="res-line">已添加到左侧 AI 传送栏：<b>${escapeHtml(name)}</b>（点方块即可一键传送）</div>`);
}

if (btnPortalToggle) {
  btnPortalToggle.addEventListener('click', async () => {
    applyPortalRailState(!portalRailOpen);
    await savePortalState();
  });
}
if (btnPortalCancel) {
  btnPortalCancel.addEventListener('click', closePortalModal);
}
if (portalModal) {
  portalModal.addEventListener('click', (e) => {
    if (e.target === portalModal) closePortalModal();
  });
}
if (btnPortalFillCur) {
  btnPortalFillCur.addEventListener('click', async () => {
    const tab = currentTab || (await getActiveTab());
    if (!tab || !tab.url || !/^https?:\/\//i.test(tab.url)) {
      portalModalErr.textContent = '当前标签页不是普通 http/https 网址';
      portalModalErr.classList.add('show');
      return;
    }
    portalModalErr.classList.remove('show');
    portalUrlInput.value = tab.url;
    const rawT = (tab.title || '').split(/[-–—|·]/)[0].trim();
    portalNameInput.value = (rawT || extractHostSafe(tab.url).split('.')[0] || 'AI').slice(0, 12);
    portalNameInput.focus();
    portalNameInput.select();
  });
}
if (btnPortalReset) {
  btnPortalReset.addEventListener('click', async () => {
    aiPortals = DEFAULT_AI_PORTALS.slice();
    await savePortalState();
    renderPortals();
    closePortalModal();
    showResult('<div class="res-line">已恢复默认 13 个 AI 快捷传送按钮</div>');
  });
}
if (btnPortalSave) {
  btnPortalSave.addEventListener('click', saveNewPortalFromModal);
}
if (portalUrlInput) {
  portalUrlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveNewPortalFromModal();
    if (e.key === 'Escape') closePortalModal();
  });
}
if (portalNameInput) {
  portalNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') portalUrlInput.focus();
    if (e.key === 'Escape') closePortalModal();
  });
}

function switchViewTab(name) {
  const tabs = [
    ['memory', tabMemory, paneMemory],
    ['media', tabMedia, paneMedia],
    ['config', tabConfig, paneConfig],
  ];
  tabs.forEach(([key, btn, pane]) => {
    const active = key === name;
    if (btn) {
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    }
    if (pane) pane.classList.toggle('active', active);
  });
  if (resultBox) resultBox.style.display = 'none';
}

if (tabMemory) tabMemory.addEventListener('click', () => switchViewTab('memory'));
if (tabMedia) tabMedia.addEventListener('click', () => switchViewTab('media'));
if (tabConfig) tabConfig.addEventListener('click', () => switchViewTab('config'));

// Live Side-Panel listeners: stay synced whenever user switches tabs, navigates, or auto-sync fires!
if (chrome.tabs && chrome.tabs.onActivated) {
  chrome.tabs.onActivated.addListener(() => {
    refreshPageStatus(true);
  });
}
if (chrome.tabs && chrome.tabs.onUpdated) {
  chrome.tabs.onUpdated.addListener((_tabId, info) => {
    if (info.status === 'complete' || info.url) {
      refreshPageStatus(true);
    }
  });
}
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'BRIDGE_SYNC_UPDATED') {
    lastSyncStamp = msg.at || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (msg.status === 'packed' && ((msg.new_count || 0) + (msg.edited_count || 0)) > 0) {
      const n = (msg.new_count || 0) + (msg.edited_count || 0);
      setSyncLiveBadge('ok', `刚刚记入 +${n} 句 · ${lastSyncStamp}`);
    }
    refreshPageStatus(true);
    refreshRecentFeed();
  }
});

setInterval(async () => {
  if (document.hidden) return;
  if (!bridgeOnline) {
    await ensureBridgeOnline();
  }
  refreshPageStatus(true);
}, 3000);

(async () => {
  await loadPortalState();
  renderPortals();
  await fetchHealthAndConfig();
  await Promise.all([refreshPageStatus(false), fetchLatestMedia(), pollMediaTaskOnce(true)]);
  renderPortals();
})();
