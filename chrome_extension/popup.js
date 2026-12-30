const BRIDGE_URL = 'http://127.0.0.1:8769';

const dotEl = document.getElementById('bridge-dot');
const mem0Pill = document.getElementById('mem0-pill');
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
const btnGear = document.getElementById('btn-gear');
const settingsPanel = document.getElementById('settings-panel');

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
const mediaMetaLine = document.getElementById('media-meta-line');
const mediaMetaTitle = document.getElementById('media-meta-title');
const btnMediaClear = document.getElementById('btn-media-clear');

let bridgeOnline = false;
let currentTab = null;
let previewData = null;
let currentMediaItem = null;
let selectedUid = 'hajimi_master';
let pathPresets = {
  c_diary: 'D:\\hajimi\\AI（爱）猫猫\\C端记忆汇流.md',
  master_diary: 'D:\\hajimi\\AI（爱）猫猫\\记忆总汇V2.txt',
};

function setSelectedUid(uid) {
  selectedUid = uid === 'luna_master' ? 'luna_master' : 'hajimi_master';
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

async function fetchHealthAndConfig() {
  try {
    const r = await fetch(`${BRIDGE_URL}/api/health`, { cache: 'no-store' });
    if (!r.ok) throw new Error('status ' + r.status);
    const data = await r.json();
    bridgeOnline = true;
    dotEl.className = 'dot ok';
    mem0Pill.textContent = data.mem0_online
      ? `星盘在线 · ${data.model}`
      : `队列待机 · ${data.model}`;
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
  } catch (_) {
    bridgeOnline = false;
    dotEl.className = 'dot warn';
    mem0Pill.textContent = '离线纯下载';
  }
}

async function refreshPageStatus() {
  currentTab = await getActiveTab();
  if (!currentTab || !currentTab.id) {
    platformTag.textContent = 'IDLE';
    titleEl.textContent = '未找到当前标签页';
    btnPack.disabled = true;
    btnInject.disabled = true;
    return;
  }
  try {
    previewData = await extractFromTab(currentTab.id, false);
    const total = previewData.messages.length;
    platformTag.textContent = previewData.platform.toUpperCase();
    titleEl.textContent = previewData.title || '未命名会话';

    if (total === 0) {
      metaEl.innerHTML = '<span>空白新会话</span><span class="num-muted">·</span><span class="num-new">可点「注入记忆」开聊</span>';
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
        metaEl.innerHTML = `<span>共 ${st.total} 句</span><span class="num-muted">·</span><span class="num-skip">已全部同步（0 新增）</span>`;
      } else {
        const editTxt = st.edited_count > 0 ? `<span class="num-muted">·</span><span class="num-new">${st.edited_count} 修订</span>` : '';
        const imgTxt = st.new_image_count > 0 ? `<span class="num-muted">·</span><span>${st.new_image_count} 图</span>` : '';
        metaEl.innerHTML = `<span>共 ${st.total} 句</span><span class="num-muted">·</span><span class="num-skip">已存 ${st.already_synced}</span><span class="num-muted">·</span><span class="num-new">+${st.new_count} 新增</span>${editTxt}${imgTxt}`;
      }
    } else {
      const imgTotal = previewData.messages.reduce((acc, m) => acc + (m.images ? m.images.length : 0), 0);
      metaEl.textContent = `已识别 ${total} 句${imgTotal ? ` · ${imgTotal} 图` : ''}（本地桥未启动，将直接下载 .md）`;
    }
  } catch (e) {
    platformTag.textContent = 'NONE';
    titleEl.textContent = '未检测到受支持的对话页';
    metaEl.textContent = String(e.message || e);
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

btnPack.addEventListener('click', async () => {
  if (!currentTab || !currentTab.id) return;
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

    await refreshPageStatus();
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnPack.disabled = false;
    packLabel.textContent = '打包 .md';
  }
});

btnInject.addEventListener('click', async () => {
  if (!currentTab || !currentTab.id) return;
  if (!bridgeOnline) {
    showResult('请先启动 <code>启动记忆桥.bat</code> 再合成注入热脑包', 'warn');
    return;
  }

  btnInject.disabled = true;
  injectLabel.textContent = '合成中...';
  resultBox.style.display = 'none';

  try {
    const r = await fetch(`${BRIDGE_URL}/api/hotbrain`, { cache: 'no-store' });
    const hb = await r.json();
    if (!r.ok || !hb.ok) throw new Error(hb.error || '合成热脑包失败');

    injectLabel.textContent = '挂载中...';
    const inj = await sendToTab(currentTab.id, { type: 'INJECT_HOTBRAIN', hotbrain: hb });
    if (!inj || !inj.ok) throw new Error((inj && inj.error) || '注入失败');

    const st = hb.stats || {};
    showResult(
      `<div class="res-line"><b>热脑包已挂载</b> · <code>${escapeHtml(hb.filename)}</code> (${hb.size_kb} KB)</div>` +
      `<div class="res-line">灵魂 ${st.has_soul ? '已载' : '无'} · 主脑 ${st.has_master ? '已载' : '无'} · C端动态 ${st.recent_diary_entries || 0} 条 · 星盘 ${st.mem0_stars || 0} 颗</div>` +
      `<div class="res-line" style="color:#E5E7EB">直接在输入框打字回车即可，不会自动发送。</div>`
    );
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnInject.disabled = false;
    injectLabel.textContent = '注入记忆';
  }
});

async function doRecall() {
  if (!currentTab || !currentTab.id) return;
  if (!bridgeOnline) {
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

btnGear.addEventListener('click', () => {
  const isOpen = settingsPanel.classList.toggle('open');
  btnGear.classList.toggle('active', isOpen);
});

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
  const patch = {
    diary_path: cfgDiary.value.trim(),
    llm_model: cfgModel.value.trim() || 'gpt-6-luna',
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
      showResult(`已保存绑定：<code>${escapeHtml(res.config.diary_path)}</code>`);
      await fetchHealthAndConfig();
    }
  } catch (e) {
    showResult(`保存失败：${escapeHtml(e.message || e)}`, 'err');
  }
});

function formatDur(sec) {
  if (!sec || !Number.isFinite(sec)) return '';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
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
  currentMediaItem = item && (item.video || item.audio) ? item : null;
  if (!currentMediaItem) {
    mediaChipVideo.classList.add('is-empty');
    mediaChipAudio.classList.add('is-empty');
    mediaChkVideo.disabled = true;
    mediaChkAudio.disabled = true;
    mediaChkVideo.checked = false;
    mediaChkAudio.checked = false;
    mediaVideoSize.textContent = '待导入';
    mediaAudioSize.textContent = '待导入';
    mediaMetaLine.classList.remove('show');
    syncMediaChecks();
    return;
  }

  if (currentMediaItem.video) {
    mediaChipVideo.classList.remove('is-empty');
    mediaChkVideo.disabled = false;
    if (!preserveChecks) mediaChkVideo.checked = true;
    mediaVideoSize.textContent = `${currentMediaItem.video.size_mb} MB`;
  } else {
    mediaChipVideo.classList.add('is-empty');
    mediaChkVideo.disabled = true;
    mediaChkVideo.checked = false;
    mediaVideoSize.textContent = '无视频';
  }

  if (currentMediaItem.audio) {
    mediaChipAudio.classList.remove('is-empty');
    mediaChkAudio.disabled = false;
    if (!preserveChecks) mediaChkAudio.checked = true;
    mediaAudioSize.textContent = `${currentMediaItem.audio.size_mb} MB`;
  } else {
    mediaChipAudio.classList.add('is-empty');
    mediaChkAudio.disabled = true;
    mediaChkAudio.checked = false;
    mediaAudioSize.textContent = '无音轨';
  }

  const dur = formatDur(currentMediaItem.duration_sec);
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
  const isAiChatPage = /gemini\.google\.com|chatgpt\.com|openai\.com|claude\.ai|doubao\.com|deepseek\.com/i.test(tabUrl);
  if (/^https?:\/\//i.test(tabUrl) && !isAiChatPage) {
    mediaUrlInput.value = tabUrl;
  } else if (isAiChatPage && !mediaUrlInput.value.trim()) {
    showResult('当前在对话页，请直接在输入框粘贴 B 站 / YouTube / 抖音视频链接再点「提取」', 'warn');
  }
  mediaUrlInput.focus();
  mediaUrlInput.select();
});

async function runMediaUrlImport() {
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
  btnMediaFetch.textContent = '提取中';
  btnMediaUrlToggle.disabled = true;
  btnMediaLocal.disabled = true;
  resultBox.style.display = 'none';
  try {
    const resp = await chrome.runtime.sendMessage({
      type: 'BG_MEDIA_IMPORT_URL',
      url,
      tabId: currentTab && currentTab.id ? currentTab.id : null,
    });
    if (!resp || !resp.ok) throw new Error((resp && resp.error) || '视频下载提取失败');
    renderMediaItem(resp.item);
    mediaUrlInput.value = '';
    const warnHtml = (resp.item.warnings && resp.item.warnings.length)
      ? `<div class="res-line" style="color:#FBBF24">${escapeHtml(resp.item.warnings.join('；'))}</div>`
      : '';
    showResult(
      `<div class="res-line"><b>视频与音频已备好</b> · <code>${escapeHtml(resp.item.title)}</code></div>` +
      `<div class="res-line">勾选下方要发送的文件，点「确认填入聊天」即可！</div>` + warnHtml
    );
  } catch (e) {
    showResult(escapeHtml(e.message || e), 'err');
  } finally {
    btnMediaFetch.disabled = false;
    btnMediaFetch.textContent = '提取';
    btnMediaUrlToggle.disabled = false;
    btnMediaLocal.disabled = false;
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

btnMediaClear.addEventListener('click', async () => {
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

(async () => {
  await fetchHealthAndConfig();
  await Promise.all([refreshPageStatus(), fetchLatestMedia()]);
})();
