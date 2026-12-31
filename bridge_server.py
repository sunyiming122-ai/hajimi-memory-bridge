import base64
import datetime
import hashlib
import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

ROOT = os.path.dirname(os.path.abspath(__file__))
LOCAL_ENV_PATH = os.path.join(ROOT, ".env")
MEM0_ENV_PATH = r"D:\hajimi\mem0_local\.env"
CONFIG_PATH = os.path.join(ROOT, "config.json")
STATE_PATH = os.path.join(ROOT, "sync_state.json")
COMPRESS_STATE_PATH = os.path.join(ROOT, "compress_state.json")
PENDING_MEM0_PATH = os.path.join(ROOT, "pending_mem0.json")

DEFAULT_PORT = 8769
BRIDGE_VERSION = "1.7.1"
AGY_SYNC_LOCK = threading.Lock()
MEDIA_LOCK = threading.Lock()
MEDIA_TASK_LOCK = threading.Lock()
MEDIA_ACTIVE_TASK = None
COMPRESS_LOCK = threading.Lock()
COMPRESS_RUNNING = False
LLM_STATUS_LOCK = threading.Lock()
LLM_RUNTIME_STATUS = {
    "status": "ready",
    "active_name": "",
    "active_model": "",
    "active_base_url": "",
    "last_ok_at": "",
    "last_error": "",
    "last_latency_ms": None,
    "failover_from": "",
}
NO_WINDOW_FLAGS = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0

CN_DIRECT_VIDEO_HOSTS = (
    "bilibili.com",
    "b23.tv",
    "bilivideo.com",
    "acfun.cn",
    "douyin.com",
    "iesdouyin.com",
    "ixigua.com",
    "toutiao.com",
    "weibo.com",
    "weibo.cn",
    "xiaohongshu.com",
    "xhslink.com",
    "kuaishou.com",
    "qq.com",
    "youku.com",
    "iqiyi.com",
    "mgtv.com",
    "163.com",
)


def _build_default_config():
    # Auto-detect Master's D:\hajimi workspace vs portable clean install on any other PC
    has_hajimi_ws = os.path.isdir(r"D:\hajimi\AI（爱）猫猫")
    if has_hajimi_ws:
        return {
            "diary_path": r"D:\hajimi\AI（爱）猫猫\C端记忆汇流.md",
            "soul_path": r"D:\hajimi\SOUL_HAJIMI.md",
            "memory_master_path": r"D:\hajimi\AI（爱）猫猫\记忆总汇V2.txt",
            "inbox_dir": r"D:\hajimi\AI（爱）猫猫\c_end_inbox",
            "live_transcript_dir": r"D:\hajimi\AI（爱）猫猫\live_transcript",
            "backup_dir": os.path.join(ROOT, "diary_backups"),
            "sync_mem0": True,
            "mem0_url": "http://127.0.0.1:8766",
            "mem0_user_id": "hajimi_master",
            "llm_enabled": True,
            "llm_model": "gpt-6-luna",
            "llm_base_url": "",
            "llm_providers": [],
            "compress_enabled": True,
            "compress_threshold_value": 60,
            "compress_threshold_unit": "KB",
            "compress_keep_recent_entries": 4,
            "compress_api_base_url": "",
            "compress_api_key": "",
            "compress_model": "",
            "rolling_digest_path": r"D:\hajimi\AI（爱）猫猫\记忆滚动摘要.md",
            "auto_size_guard_kb": 120,
            "browser_download_copy": False,
            "auto_inject_blank_chat": True,
            "auto_sync_c_end": True,
            "include_agy_verbatim_in_hotbrain": True,
            "hotbrain_agy_max_kb": 90,
            "agy_providers_root": "",
            "inject_recent_entries": 6,
            "inject_mem0_stars": 8,
        }
    data_dir = os.path.join(ROOT, "data")
    return {
        "diary_path": os.path.join(data_dir, "diary.md"),
        "soul_path": os.path.join(data_dir, "soul.md"),
        "memory_master_path": os.path.join(data_dir, "memory_master.md"),
        "inbox_dir": os.path.join(data_dir, "inbox"),
        "live_transcript_dir": os.path.join(data_dir, "live_transcript"),
        "backup_dir": os.path.join(ROOT, "diary_backups"),
        "sync_mem0": False,
        "mem0_url": "http://127.0.0.1:8766",
        "mem0_user_id": "default_user",
        "llm_enabled": True,
        "llm_model": "gpt-4o-mini",
        "llm_base_url": "",
        "llm_providers": [],
        "compress_enabled": True,
        "compress_threshold_value": 60,
        "compress_threshold_unit": "KB",
        "compress_keep_recent_entries": 4,
        "compress_api_base_url": "",
        "compress_api_key": "",
        "compress_model": "",
        "rolling_digest_path": os.path.join(data_dir, "rolling_digest.md"),
        "auto_size_guard_kb": 120,
        "browser_download_copy": False,
        "auto_inject_blank_chat": True,
        "auto_sync_c_end": True,
        "include_agy_verbatim_in_hotbrain": True,
        "hotbrain_agy_max_kb": 90,
        "agy_providers_root": "",
        "inject_recent_entries": 6,
        "inject_mem0_stars": 8,
    }


DEFAULT_CONFIG = _build_default_config()

STATE_LOCK = threading.Lock()


def load_dotenv(path):
    env = {}
    if not os.path.exists(path):
        return env
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def atomic_write_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def load_config():
    cfg = dict(DEFAULT_CONFIG)
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                user_cfg = json.load(f)
            if isinstance(user_cfg, dict):
                cfg.update(user_cfg)
        except Exception:
            pass
    else:
        atomic_write_json(CONFIG_PATH, cfg)
    return cfg


def save_config(patch):
    with STATE_LOCK:
        cfg = load_config()
        allowed = set(DEFAULT_CONFIG.keys())
        for k, v in (patch or {}).items():
            if k in allowed:
                cfg[k] = v
        atomic_write_json(CONFIG_PATH, cfg)
        return cfg


def load_state():
    if os.path.exists(STATE_PATH):
        try:
            with open(STATE_PATH, "r", encoding="utf-8") as f:
                st = json.load(f)
            if isinstance(st, dict) and isinstance(st.get("chats"), dict):
                return st
        except Exception:
            pass
    return {"version": 1, "chats": {}}


def save_state(st):
    atomic_write_json(STATE_PATH, st)


def load_pending_mem0():
    if os.path.exists(PENDING_MEM0_PATH):
        try:
            with open(PENDING_MEM0_PATH, "r", encoding="utf-8") as f:
                arr = json.load(f)
            if isinstance(arr, list):
                return arr
        except Exception:
            pass
    return []


def save_pending_mem0(arr):
    atomic_write_json(PENDING_MEM0_PATH, arr)


def _normalize_api_base(raw_url):
    u = (raw_url or "").strip().rstrip("/")
    if not u:
        return ""
    if not re.match(r"^https?://", u, re.I):
        u = "https://" + u
    if u.endswith("/chat/completions"):
        u = u[: -len("/chat/completions")].rstrip("/")
    if u.endswith("/models"):
        u = u[: -len("/models")].rstrip("/")
    return u


def _api_v1_url(base_url, endpoint):
    b = _normalize_api_base(base_url)
    ep = "/" + endpoint.lstrip("/")
    if not b:
        return ""
    if re.search(r"/v\d+(?:alpha|beta)?$", b, re.I):
        return b + ep
    return b + "/v1" + ep


def _get_env_fallback_provider(cfg):
    env_legacy = load_dotenv(MEM0_ENV_PATH)
    env_local = load_dotenv(LOCAL_ENV_PATH)

    def pick(*keys, default=""):
        for k in keys:
            v = (env_local.get(k) or os.environ.get(k) or env_legacy.get(k) or "").strip()
            if v:
                return v
        return default

    base_url = _normalize_api_base(
        (cfg.get("llm_base_url") or "").strip()
        or pick("LLM_BASE_URL", "OPENAI_BASE_URL", "XYANG_BASE_URL", default="https://api.openai.com/v1")
    )
    api_key = pick("LLM_API_KEY", "OPENAI_API_KEY", "XYANG_API_KEY", default="")
    model = (cfg.get("llm_model") or "").strip() or pick(
        "LLM_MODEL", "OPENAI_MODEL", "XYANG_MODEL", default="gpt-4o-mini"
    )
    host = urllib.parse.urlparse(base_url).hostname or "env"
    return {
        "id": "env_default",
        "name": f"本机默认 ({host})",
        "base_url": base_url,
        "api_key": api_key,
        "model": model,
        "enabled": True,
        "source": "env",
    }


def get_llm_provider_chain(cfg):
    chain = []
    seen = set()
    raw_list = cfg.get("llm_providers") or []
    if isinstance(raw_list, list):
        for i, p in enumerate(raw_list):
            if not isinstance(p, dict) or p.get("enabled") is False:
                continue
            b = _normalize_api_base(p.get("base_url") or "")
            k = (p.get("api_key") or "").strip()
            m = (p.get("model") or cfg.get("llm_model") or "").strip()
            if not b or not k:
                continue
            sig = (b, k, m)
            if sig in seen:
                continue
            seen.add(sig)
            chain.append({
                "id": str(p.get("id") or f"p_{i+1}"),
                "name": (p.get("name") or f"线路 {i+1}").strip(),
                "base_url": b,
                "api_key": k,
                "model": m or "gpt-4o-mini",
                "enabled": True,
                "source": "config",
            })

    env_p = _get_env_fallback_provider(cfg)
    if env_p["api_key"] and env_p["base_url"]:
        sig = (env_p["base_url"], env_p["api_key"], env_p["model"])
        if sig not in seen:
            chain.append(env_p)
    return chain


def get_llm_credentials(cfg):
    chain = get_llm_provider_chain(cfg)
    if chain:
        p = chain[0]
        return p["base_url"].rstrip("/"), p["api_key"], p["model"]
    env_p = _get_env_fallback_provider(cfg)
    return env_p["base_url"].rstrip("/"), env_p["api_key"], env_p["model"]


def _format_http_err(err):
    if isinstance(err, urllib.error.HTTPError):
        body = ""
        try:
            body = err.read().decode("utf-8", errors="ignore")[:180].strip()
        except Exception:
            pass
        code = err.code
        hint = {
            401: "Key 无效或已失效",
            402: "余额不足",
            403: "无权限或被拦截",
            404: "接口地址或模型不存在",
            429: "触发限流/额度用尽",
        }.get(code, f"HTTP {code}")
        return f"{hint} ({code})" + (f": {body[:80]}" if body else "")
    return str(err)[:160]


def fetch_provider_models(cfg, base_url, api_key, use_env=False):
    b = _normalize_api_base(base_url)
    k = (api_key or "").strip()
    if (not k or not b) and use_env:
        env_p = _get_env_fallback_provider(cfg)
        b = b or env_p["base_url"]
        k = k or env_p["api_key"]
    if not b:
        return {"ok": False, "error": "请先填写 API 请求地址（如 https://xyang.cc）"}, 400
    if not k:
        return {"ok": False, "error": "请先填写 API Key"}, 400

    t0 = time.monotonic()
    candidates = [_api_v1_url(b, "/models")]
    alt = b.rstrip("/") + "/models"
    if alt not in candidates:
        candidates.append(alt)

    last_err = ""
    for url in candidates:
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "Authorization": f"Bearer {k}",
                    "User-Agent": "HajimiCBridge/1.6",
                    "Accept": "application/json",
                },
                method="GET",
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="replace"))
            raw_items = data.get("data") if isinstance(data, dict) else (data if isinstance(data, list) else [])
            models = []
            seen = set()
            for it in raw_items or []:
                mid = (it.get("id") if isinstance(it, dict) else str(it or "")).strip()
                if mid and mid not in seen:
                    seen.add(mid)
                    models.append(mid)
            models.sort(key=lambda s: s.lower())
            ms = int((time.monotonic() - t0) * 1000)
            return {"ok": True, "models": models, "count": len(models), "elapsed_ms": ms, "endpoint": url}, 200
        except Exception as e:
            last_err = _format_http_err(e)
    return {"ok": False, "error": f"拉取模型失败：{last_err}"}, 422


def test_provider_connection(cfg, base_url, api_key, model, name="", use_env=False):
    b = _normalize_api_base(base_url)
    k = (api_key or "").strip()
    m = (model or "").strip()
    if (not k or not b or not m) and use_env:
        env_p = _get_env_fallback_provider(cfg)
        b = b or env_p["base_url"]
        k = k or env_p["api_key"]
        m = m or env_p["model"]
    if not b:
        return {"ok": False, "error": "请先填写 API 请求地址"}, 400
    if not k:
        return {"ok": False, "error": "请先填写 API Key"}, 400
    if not m:
        return {"ok": False, "error": "请先选择或填写模型名"}, 400

    url = _api_v1_url(b, "/chat/completions")
    payload = {
        "model": m,
        "messages": [{"role": "user", "content": "Reply with OK"}],
        "temperature": 0,
        "max_tokens": 32,
    }
    t0 = time.monotonic()
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {k}",
                "User-Agent": "HajimiCBridge/1.6",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="replace"))
        ms = int((time.monotonic() - t0) * 1000)
        reply = ""
        try:
            reply = str(data["choices"][0]["message"]["content"] or "").strip()[:40]
        except Exception:
            pass
        actual_model = data.get("model") or m
        with LLM_STATUS_LOCK:
            LLM_RUNTIME_STATUS.update({
                "status": "ok",
                "active_name": name or (urllib.parse.urlparse(b).hostname or "API"),
                "active_model": actual_model,
                "active_base_url": b,
                "last_ok_at": datetime.datetime.now().strftime("%H:%M:%S"),
                "last_error": "",
                "last_latency_ms": ms,
                "failover_from": "",
            })
        return {"ok": True, "elapsed_ms": ms, "model": actual_model, "reply": reply}, 200
    except Exception as e:
        err_msg = _format_http_err(e)
        return {"ok": False, "error": err_msg, "elapsed_ms": int((time.monotonic() - t0) * 1000)}, 422


def get_llm_health_summary(cfg):
    chain = get_llm_provider_chain(cfg)
    env_p = _get_env_fallback_provider(cfg)
    primary = chain[0] if chain else None
    with LLM_STATUS_LOCK:
        rt = dict(LLM_RUNTIME_STATUS)
    if not chain:
        return {
            "status": "missing_key",
            "active_name": "未配置 API Key",
            "active_model": cfg.get("llm_model") or "",
            "active_base_url": "",
            "total_providers": 0,
            "has_env_fallback": False,
            "env_host": urllib.parse.urlparse(env_p["base_url"]).hostname or "",
            "last_ok_at": "",
            "last_error": rt.get("last_error") or "",
            "last_latency_ms": None,
            "failover_from": "",
        }
    return {
        "status": rt.get("status") or "ready",
        "active_name": rt.get("active_name") or primary["name"],
        "active_model": rt.get("active_model") or primary["model"],
        "active_base_url": rt.get("active_base_url") or primary["base_url"],
        "total_providers": len(chain),
        "has_env_fallback": bool(env_p["api_key"]),
        "env_host": urllib.parse.urlparse(env_p["base_url"]).hostname or "",
        "env_model": env_p["model"],
        "last_ok_at": rt.get("last_ok_at") or "",
        "last_error": rt.get("last_error") or "",
        "last_latency_ms": rt.get("last_latency_ms"),
        "failover_from": rt.get("failover_from") or "",
    }


def get_recent_synced_chats(limit=5):
    with STATE_LOCK:
        st = load_state()
    chats = st.get("chats") or {}
    rows = []
    for k, v in chats.items():
        if not isinstance(v, dict):
            continue
        rows.append({
            "chat_key": k,
            "platform": (v.get("platform") or k.split(":", 1)[0]).lower(),
            "title": (v.get("title") or "未命名对话").strip(),
            "count": len(v.get("hashes") or []),
            "last_synced_at": v.get("last_synced_at") or "",
            "archive_path": v.get("archive_path") or "",
        })
    rows.sort(key=lambda x: x["last_synced_at"], reverse=True)
    return rows[:limit]


def sanitize_filename(name, max_len=36):
    s = re.sub(r'[\\/:*?"<>|\r\n\t]+', "_", (name or "chat").strip())
    s = re.sub(r"_+", "_", s).strip("_. ")
    if not s:
        s = "chat"
    out = s[:max_len].rstrip(" .")
    return out or "chat"


def normalize_text(text):
    return re.sub(r"\s+", " ", (text or "").strip())


def image_fingerprint(img_obj):
    if not isinstance(img_obj, dict):
        return ""
    src = (img_obj.get("src") or "").strip()
    if src.startswith(("http://", "https://")):
        return "url:" + hashlib.sha256(src.encode("utf-8", errors="ignore")).hexdigest()[:12]
    data_url = img_obj.get("data_url") or ""
    if data_url.startswith("data:image/") and "," in data_url:
        payload = data_url.split(",", 1)[1]
        return "b64:" + hashlib.sha256(payload.encode("ascii", errors="ignore")).hexdigest()[:12]
    if src:
        return "url:" + hashlib.sha256(src.encode("utf-8", errors="ignore")).hexdigest()[:12]
    return ""


def compute_msg_hash(msg):
    role = (msg.get("role") or "unknown").strip().lower()
    norm = normalize_text(msg.get("text") or "")
    imgs = msg.get("images") or []
    img_fps = sorted(fp for fp in (image_fingerprint(im) for im in imgs) if fp)
    raw = f"{role}||{norm}||{'|'.join(img_fps)}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def diff_messages(chat_key, messages, state):
    chat_st = state.get("chats", {}).get(chat_key) or {}
    old_hashes = list(chat_st.get("hashes") or [])
    old_set = set(old_hashes)

    delta = []
    skipped = 0
    new_count = 0
    edited_count = 0
    all_hashes = []

    for idx, msg in enumerate(messages):
        h = compute_msg_hash(msg)
        all_hashes.append(h)
        if h in old_set:
            skipped += 1
            continue
        is_edited = idx < len(old_hashes)
        if is_edited:
            edited_count += 1
        else:
            new_count += 1
        delta.append({
            "index": idx + 1,
            "hash": h,
            "is_edited": is_edited,
            "role": (msg.get("role") or "unknown").strip().lower(),
            "text": (msg.get("text") or "").strip(),
            "images": msg.get("images") or [],
        })

    return {
        "total": len(messages),
        "already_synced": skipped,
        "new_count": new_count,
        "edited_count": edited_count,
        "delta": delta,
        "all_hashes": all_hashes,
        "prev_sync_count": int(chat_st.get("sync_count") or 0),
        "prev_archive_path": chat_st.get("archive_path") or "",
    }


def save_multimodal_images(inbox_dir, platform, chat_id, delta_messages):
    safe_cid = sanitize_filename(f"{platform}_{chat_id}", 48)
    media_dir = os.path.join(inbox_dir, "media", safe_cid)
    saved_paths = []
    data_uris_for_llm = []

    for m in delta_messages:
        local_imgs = []
        for img in m.get("images") or []:
            data_url = img.get("data_url") or ""
            alt = (img.get("alt") or "image").strip()[:60]
            if data_url.startswith("data:image/") and "," in data_url:
                header, b64_part = data_url.split(",", 1)
                ext_m = re.search(r"data:image/([a-zA-Z0-9+.-]+)", header)
                ext = (ext_m.group(1).lower() if ext_m else "png").replace("jpeg", "jpg")
                if ext not in ("png", "jpg", "webp", "gif"):
                    ext = "png"
                try:
                    raw_bytes = base64.b64decode(b64_part)
                except Exception:
                    continue
                if len(raw_bytes) < 64:
                    continue
                os.makedirs(media_dir, exist_ok=True)
                digest = hashlib.sha256(raw_bytes).hexdigest()[:10]
                fname = f"img_{digest}.{ext}"
                fpath = os.path.join(media_dir, fname)
                if not os.path.exists(fpath):
                    with open(fpath, "wb") as fp:
                        fp.write(raw_bytes)
                local_imgs.append({"path": fpath, "alt": alt, "size": len(raw_bytes)})
                if fpath not in saved_paths:
                    saved_paths.append(fpath)
                # Keep up to 3 compact images (< 1.8MB) for vision summarization
                if len(data_uris_for_llm) < 3 and len(raw_bytes) <= 1_800_000:
                    data_uris_for_llm.append((fpath, f"data:image/{'jpeg' if ext == 'jpg' else ext};base64,{b64_part}"))
            elif img.get("src"):
                local_imgs.append({"path": img["src"], "alt": alt, "remote_only": True})
        m["saved_images"] = local_imgs
    return saved_paths, data_uris_for_llm


def write_or_append_archive_md(inbox_dir, platform, chat_id, title, url, now_str, diff_info):
    os.makedirs(inbox_dir, exist_ok=True)
    prev_path = diff_info.get("prev_archive_path") or ""
    is_append = bool(prev_path and os.path.exists(prev_path))
    sync_num = diff_info["prev_sync_count"] + 1

    if is_append:
        archive_path = prev_path
    else:
        date_tag = datetime.datetime.now().strftime("%Y-%m-%d")
        cid_short = hashlib.sha256(f"{platform}:{chat_id}".encode("utf-8")).hexdigest()[:8]
        safe_title = sanitize_filename(title or platform, 28)
        archive_path = os.path.join(inbox_dir, f"{date_tag}_{platform}_{safe_title}_{cid_short}.md")

    lines = []
    if not is_append:
        lines.extend([
            "---",
            "schema: hajimi-c-bridge/v1",
            f"platform: {platform}",
            f"chat_id: {chat_id}",
            f"title: {title or 'Untitled'}",
            f"source_url: {url or ''}",
            f"created_at: {now_str}",
            "status: archived_and_synced",
            "---",
            "",
            f"# {title or 'C端会话归档'}（{platform}）",
            "",
        ])

    lines.append(
        f"## 同步批次 #{sync_num} · {now_str}（新增 {diff_info['new_count']} 句"
        + (f" · 修订 {diff_info['edited_count']} 句" if diff_info["edited_count"] else "")
        + "）"
    )
    lines.append("")

    for m in diff_info["delta"]:
        role_label = "用户 (Master)" if m["role"] == "user" else "AI 助手"
        edit_tag = " `[修订]`" if m["is_edited"] else ""
        lines.append(f"### #{m['index']} {role_label}{edit_tag}")
        if m["text"]:
            lines.append(m["text"])
        for im in m.get("saved_images") or []:
            p = im["path"]
            alt = im.get("alt") or "image"
            if im.get("remote_only"):
                lines.append(f"- [图片链接] `{p}`")
            else:
                lines.append(f"- ![{alt}]({p})")
                lines.append(f"  - 本地图片路径：`{p}`")
        lines.append("")

    chunk = "\n".join(lines) + "\n"
    mode = "a" if is_append else "w"
    with open(archive_path, mode, encoding="utf-8") as f:
        f.write(chunk)

    return archive_path, chunk, sync_num


# ===========================================================================
# V1.3 VERBATIM TWO-WAY LIVE TRANSCRIPT (C-END <-> ANTIGRAVITY, ZERO LOSS!)
# ===========================================================================
def _get_live_dir(cfg):
    d = (cfg.get("live_transcript_dir") or DEFAULT_CONFIG["live_transcript_dir"]).strip()
    os.makedirs(d, exist_ok=True)
    return d


def _append_live_entries(file_path, header_title, entries):
    if not entries:
        return 0
    os.makedirs(os.path.dirname(file_path), exist_ok=True)
    is_new = not os.path.exists(file_path) or os.path.getsize(file_path) == 0
    lines = []
    if is_new:
        lines.extend([f"# {header_title}", "", "> 自动逐句原话流水（带精确时间戳，一句不漏，供双端无缝互通读取）", ""])
    for ent in entries:
        ts = ent["ts"]
        role = ent["role"]
        tag = ent.get("tag") or ""
        text = (ent.get("text") or "").strip()
        extra = ent.get("extra") or ""
        hdr = f"### [{ts}] {role}" + (f" · {tag}" if tag else "")
        lines.append(hdr)
        if text:
            lines.append(text)
        if extra:
            lines.append(extra)
        lines.append("")
    with open(file_path, "a", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return len(entries)


def append_c_end_live_transcript(cfg, platform, chat_id, title, now_str, diff_info):
    delta = diff_info.get("delta") or []
    if not delta:
        return {"path": "", "written": 0}
    live_dir = _get_live_dir(cfg)
    date_slug = datetime.datetime.now().strftime("%Y-%m-%d")
    live_path = os.path.join(live_dir, f"{date_slug}_c_end.md")
    cid_short = hashlib.sha256(f"{platform}:{chat_id}".encode("utf-8")).hexdigest()[:6]
    entries = []
    for m in delta:
        role_label = "主人 (A)" if m["role"] == "user" else "哈基米 (B)"
        edit_tag = " [修订]" if m.get("is_edited") else ""
        tag = f"{platform}/{title or cid_short}{edit_tag}"
        img_lines = []
        for im in m.get("saved_images") or []:
            p = im["path"]
            img_lines.append(f"- [图片] `{p}`")
        entries.append({
            "ts": now_str,
            "role": role_label,
            "tag": tag,
            "text": m.get("text") or "",
            "extra": "\n".join(img_lines),
        })
    written = _append_live_entries(live_path, f"{date_slug} · C 端逐句全量对话流水", entries)
    return {"path": live_path, "written": written}


def _iso_utc_to_local(iso_str):
    if not iso_str:
        dt = datetime.datetime.now()
        return dt.strftime("%Y-%m-%d"), dt.strftime("%Y/%m/%d %H:%M:%S")
    try:
        s = str(iso_str).strip()
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        dt = datetime.datetime.fromisoformat(s)
        if dt.tzinfo is not None:
            dt = dt.astimezone()
        return dt.strftime("%Y-%m-%d"), dt.strftime("%Y/%m/%d %H:%M:%S")
    except Exception:
        dt = datetime.datetime.now()
        return dt.strftime("%Y-%m-%d"), dt.strftime("%Y/%m/%d %H:%M:%S")


def _clean_agy_user_text(raw):
    if not raw:
        return ""
    s = str(raw)
    # Strip host/system envelopes while preserving 100% of user's own words + image refs
    req_matches = re.findall(r"<USER_REQUEST>(.*?)</USER_REQUEST>", s, flags=re.S)
    if req_matches:
        inner = req_matches[-1]
        ur_matches = re.findall(r"<user_request>(.*?)</user_request>", inner, flags=re.S)
        s = ur_matches[-1] if ur_matches else inner
    s = re.sub(r"<t3_code_instructions>.*?</t3_code_instructions>", "", s, flags=re.S)
    s = re.sub(r"<runtime_info>.*?</runtime_info>", "", s, flags=re.S)
    s = re.sub(r"<workspace_folders>.*?</workspace_folders>", "", s, flags=re.S)
    s = re.sub(r"<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>", "", s, flags=re.S)
    s = re.sub(r"<USER_SETTINGS_CHANGE>.*?</USER_SETTINGS_CHANGE>", "", s, flags=re.S)
    s = re.sub(r"<t3_context\b[^>]*>.*?</t3_context>", "", s, flags=re.S)
    # Keep short image marker instead of long raw temp path clutter
    s = re.sub(r"\[Attached image \"([^\"]+)\" is saved at:[^\]]+\]", r"[附图片: \1]", s)
    s = re.sub(r"\[Image:\s*([^;\]]+);[^\]]+\]", r"[附图片: \1]", s)
    s = re.sub(r"\n{3,}", "\n\n", s).strip()
    return s


def _read_full_step_content(full_path, target_step_idx):
    if not full_path or not os.path.exists(full_path):
        return None
    try:
        with open(full_path, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                if f'"step_index": {target_step_idx}' in line or f'"step_index":{target_step_idx}' in line:
                    try:
                        obj = json.loads(line)
                    except Exception:
                        continue
                    if obj.get("step_index") == target_step_idx:
                        return obj.get("content")
    except Exception:
        pass
    return None


def _find_agy_transcript_files(cfg, lookback_hours=48):
    root = (cfg.get("agy_providers_root") or "").strip()
    if not root:
        root = os.path.join(os.path.expanduser("~"), ".t3", "userdata", "providers", "antigravity")
    if not os.path.isdir(root):
        return []
    cutoff = datetime.datetime.now().timestamp() - lookback_hours * 3600
    found = []
    try:
        for prov in os.listdir(root):
            brain = os.path.join(root, prov, "antigravity-acp", "brain")
            if not os.path.isdir(brain):
                continue
            for conv in os.listdir(brain):
                tpath = os.path.join(brain, conv, ".system_generated", "logs", "transcript.jsonl")
                if not os.path.isfile(tpath):
                    continue
                try:
                    st = os.stat(tpath)
                except OSError:
                    continue
                if st.st_mtime < cutoff:
                    continue
                fpath = os.path.join(brain, conv, ".system_generated", "logs", "transcript_full.jsonl")
                found.append((conv, tpath, fpath if os.path.isfile(fpath) else "", st.st_mtime, st.st_size))
    except Exception:
        pass
    found.sort(key=lambda x: x[3])
    return found


def sync_antigravity_live_transcript(cfg, lookback_hours=48):
    if not AGY_SYNC_LOCK.acquire(blocking=False):
        return {"ok": True, "skipped": "busy", "written": 0}
    try:
        live_dir = _get_live_dir(cfg)
        files = _find_agy_transcript_files(cfg, lookback_hours=lookback_hours)
        if not files:
            return {"ok": True, "files": 0, "written": 0}

        with STATE_LOCK:
            state = load_state()
            agy_meta = state.setdefault("agy_live_sync", {})

        to_append_by_date = {}
        dirty = False
        new_meta_updates = {}

        for conv, tpath, fpath, mtime, size in files:
            prev = agy_meta.get(conv) or {}
            if prev.get("mtime") == mtime and prev.get("size") == size:
                continue
            seen_steps = set(int(x) for x in (prev.get("seen_steps") or []))
            try:
                with open(tpath, "r", encoding="utf-8", errors="replace") as f:
                    raw_lines = f.read().splitlines()
            except Exception:
                continue

            for line in raw_lines:
                if not line.strip():
                    continue
                try:
                    obj = json.loads(line)
                except Exception:
                    continue
                step_idx = obj.get("step_index")
                if step_idx is None or int(step_idx) in seen_steps:
                    continue
                tp = obj.get("type")
                src = obj.get("source")
                content = obj.get("content")
                if tp == "USER_INPUT" and src == "USER_EXPLICIT":
                    if "content" in (obj.get("truncated_fields") or []):
                        full_c = _read_full_step_content(fpath, int(step_idx))
                        if full_c:
                            content = full_c
                    cleaned = _clean_agy_user_text(content)
                    seen_steps.add(int(step_idx))
                    if not cleaned:
                        continue
                    d_slug, ts_str = _iso_utc_to_local(obj.get("created_at"))
                    to_append_by_date.setdefault(d_slug, []).append({
                        "sort_key": (obj.get("created_at") or "", int(step_idx)),
                        "ts": ts_str,
                        "role": "主人 (A)",
                        "tag": f"反重力/{conv[:6]}",
                        "text": cleaned,
                    })
                elif tp == "PLANNER_RESPONSE" and src == "MODEL" and content:
                    if "content" in (obj.get("truncated_fields") or []):
                        full_c = _read_full_step_content(fpath, int(step_idx))
                        if full_c:
                            content = full_c
                    cleaned = str(content).strip()
                    seen_steps.add(int(step_idx))
                    if not cleaned:
                        continue
                    d_slug, ts_str = _iso_utc_to_local(obj.get("created_at"))
                    to_append_by_date.setdefault(d_slug, []).append({
                        "sort_key": (obj.get("created_at") or "", int(step_idx)),
                        "ts": ts_str,
                        "role": "哈基米 (B)",
                        "tag": f"反重力/{conv[:6]}",
                        "text": cleaned,
                    })

            new_meta_updates[conv] = {
                "mtime": mtime,
                "size": size,
                "seen_steps": sorted(seen_steps),
            }
            dirty = True

        total_written = 0
        for d_slug, ents in sorted(to_append_by_date.items()):
            ents.sort(key=lambda e: e["sort_key"])
            out_path = os.path.join(live_dir, f"{d_slug}_antigravity.md")
            total_written += _append_live_entries(out_path, f"{d_slug} · 反重力（T3 Code）逐句全量对话流水", ents)

        if dirty:
            with STATE_LOCK:
                st2 = load_state()
                meta2 = st2.setdefault("agy_live_sync", {})
                meta2.update(new_meta_updates)
                save_state(st2)

        return {"ok": True, "files": len(files), "written": total_written}
    except Exception as e:
        return {"ok": False, "error": str(e)}
    finally:
        AGY_SYNC_LOCK.release()


def _read_agy_verbatim_tail(cfg, date_slug, max_kb=90):
    live_dir = _get_live_dir(cfg)
    p = os.path.join(live_dir, f"{date_slug}_antigravity.md")
    if not os.path.exists(p):
        # Also fall back to yesterday if today just rolled over past midnight and is empty
        y_slug = (datetime.datetime.now() - datetime.timedelta(days=1)).strftime("%Y-%m-%d")
        yp = os.path.join(live_dir, f"{y_slug}_antigravity.md")
        if os.path.exists(yp):
            p, date_slug = yp, y_slug
        else:
            return "", "", 0
    raw = open(p, "r", encoding="utf-8", errors="ignore").read().strip()
    total_kb = round(len(raw.encode("utf-8")) / 1024.0, 2)
    max_bytes = int(max_kb) * 1024
    if len(raw.encode("utf-8")) <= max_bytes:
        return raw, p, total_kb
    # Trim cleanly on a `### [` message boundary keeping the latest verbatim turns
    tail_bytes = raw.encode("utf-8")[-max_bytes:]
    tail = tail_bytes.decode("utf-8", errors="ignore")
    cut = tail.find("\n### [")
    if cut >= 0:
        tail = tail[cut + 1 :]
    note = f"> （今日全文共 {total_kb} KB，已保留最新 {max_kb} KB 逐句原文；完整原档：`{p}`）\n\n"
    return note + tail, p, total_kb


def _agy_bg_watcher_loop():
    tick = 0
    while True:
        try:
            cfg = load_config()
            sync_antigravity_live_transcript(cfg, lookback_hours=48)
            if tick % 4 == 0 and cfg.get("compress_enabled", True):
                maybe_auto_compress_async(cfg, reason="bg_watch")
        except Exception:
            pass
        tick += 1
        threading.Event().wait(45)


# ===========================================================================
# AUTO MEMORY COMPRESSOR (Threshold KB/MB + Dedicated API + Rolling Digest)
# ===========================================================================

def _load_compress_state():
    if os.path.exists(COMPRESS_STATE_PATH):
        try:
            with open(COMPRESS_STATE_PATH, "r", encoding="utf-8") as f:
                d = json.load(f)
            if isinstance(d, dict):
                d.setdefault("compressed_days", {})
                d.setdefault("total_runs", 0)
                return d
        except Exception:
            pass
    return {
        "compressed_days": {},
        "total_runs": 0,
        "last_run_at": "",
        "last_model": "",
        "last_summary": "",
        "last_error": "",
    }


def _save_compress_state(st):
    atomic_write_json(COMPRESS_STATE_PATH, st)


def _get_compress_threshold_bytes(cfg):
    try:
        val = float(cfg.get("compress_threshold_value") or 60)
    except Exception:
        val = 60.0
    val = max(4.0, min(500.0, val))
    unit = (cfg.get("compress_threshold_unit") or "KB").strip().upper()
    if unit == "MB":
        return int(val * 1024 * 1024), val, "MB"
    return int(val * 1024), val, "KB"


def _get_rolling_digest_path(cfg):
    p = (cfg.get("rolling_digest_path") or "").strip()
    if p:
        return p
    diary = (cfg.get("diary_path") or "").strip()
    if diary:
        return os.path.join(os.path.dirname(diary), "记忆滚动摘要.md")
    return os.path.join(ROOT, "data", "rolling_digest.md")


def _get_compress_provider_chain(cfg):
    chain = []
    c_base = _normalize_api_base(cfg.get("compress_api_base_url") or "")
    c_key = (cfg.get("compress_api_key") or "").strip()
    c_model = (cfg.get("compress_model") or "").strip()
    if c_base and c_key:
        chain.append({
            "id": "compress_dedicated",
            "name": "压缩专用线路",
            "base_url": c_base,
            "api_key": c_key,
            "model": c_model or cfg.get("llm_model") or "gpt-6-luna",
            "source": "compress_dedicated",
        })
    for p in get_llm_provider_chain(cfg):
        if c_base and c_key and p["base_url"] == c_base and p["api_key"] == c_key:
            continue
        p_copy = dict(p)
        if c_model and not c_key:
            p_copy["model"] = c_model
        chain.append(p_copy)
    return chain


def _call_compressor_llm(cfg, sys_prompt, user_text, max_tokens=1100):
    chain = _get_compress_provider_chain(cfg)
    if not chain:
        return None, "", "未配置可用的压缩模型 API Key"
    last_err = ""
    for prov in chain:
        url = _api_v1_url(prov["base_url"], "/chat/completions")
        payload = {
            "model": prov["model"],
            "messages": [
                {"role": "system", "content": sys_prompt},
                {"role": "user", "content": user_text},
            ],
            "temperature": 0.2,
            "max_tokens": max_tokens,
        }
        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {prov['api_key']}",
                    "User-Agent": "HajimiCBridge/1.7",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="replace"))
            txt = str(data["choices"][0]["message"]["content"] or "").strip()
            if txt:
                actual_model = data.get("model") or prov["model"]
                return txt, actual_model, ""
        except Exception as e:
            last_err = f"{prov['name']}: {_format_http_err(e)}"
            continue
    return None, "", last_err or "压缩模型请求失败"


def _find_pending_past_days(cfg, comp_state, max_days=7):
    live_dir = _get_live_dir(cfg)
    today_slug = datetime.datetime.now().strftime("%Y-%m-%d")
    if not os.path.isdir(live_dir):
        return []
    day_files = {}
    for fn in os.listdir(live_dir):
        m = re.match(r"^(\d{4}-\d{2}-\d{2})_(c_end|antigravity)\.md$", fn)
        if not m:
            continue
        ds, src_kind = m.group(1), m.group(2)
        if ds >= today_slug:
            continue
        fp = os.path.join(live_dir, fn)
        try:
            sz = os.path.getsize(fp)
        except Exception:
            sz = 0
        if sz < 512:
            continue
        day_files.setdefault(ds, []).append((fp, sz, src_kind))

    pending = []
    done_map = comp_state.get("compressed_days") or {}
    for ds in sorted(day_files.keys(), reverse=True)[:max_days]:
        total_sz = sum(sz for _, sz, _ in day_files[ds])
        c_end_sz = sum(sz for _, sz, k in day_files[ds] if k == "c_end")
        agy_sz = sum(sz for _, sz, k in day_files[ds] if k == "antigravity")
        prev = done_map.get(ds) or {}
        if int(prev.get("source_bytes") or 0) < total_sz - 256:
            pending.append((ds, day_files[ds], total_sz, c_end_sz, agy_sz))
    pending.sort(key=lambda x: x[0])  # oldest pending first
    return pending


def _append_rolling_digest_section(digest_path, heading, body_text):
    os.makedirs(os.path.dirname(digest_path), exist_ok=True)
    if not os.path.exists(digest_path):
        header = (
            "# 哈基米 · 自动滚动记忆压缩摘要（由压缩模型自动维护）\n\n"
            "> 本文件按宿主设定的体积阈值自动滚动压缩生成，确保昨天、前天与近期重要记忆常驻热脑而不膨胀；所有原始逐句原文均完整保留在本地硬盘。\n\n---\n\n"
        )
        with open(digest_path, "w", encoding="utf-8") as f:
            f.write(header)
    block = f"\n### {heading}\n{body_text.strip()}\n"
    with open(digest_path, "a", encoding="utf-8") as f:
        f.write(block)


def _split_markdown_h3_sections(raw_text):
    parts = re.split(r"(?m)(?=^### )", raw_text or "")
    header = parts[0] if parts else ""
    entries = [p.strip() for p in parts[1:] if p.strip()]
    return header, entries


def get_compress_status(cfg):
    thresh_b, thresh_val, thresh_unit = _get_compress_threshold_bytes(cfg)
    diary_path = (cfg.get("diary_path") or "").strip()
    digest_path = _get_rolling_digest_path(cfg)
    diary_b = os.path.getsize(diary_path) if (diary_path and os.path.isfile(diary_path)) else 0
    digest_b = os.path.getsize(digest_path) if (digest_path and os.path.isfile(digest_path)) else 0
    st = _load_compress_state()
    pending_days = _find_pending_past_days(cfg, st, max_days=7)
    pending_day_bytes = sum(x[2] for x in pending_days)
    pending_c_end_b = sum(x[3] for x in pending_days)
    pending_agy_b = sum(x[4] for x in pending_days)
    # Monitor size = max of diary, digest, or pending past-day verbatim transcripts
    monitored_b = max(diary_b, digest_b, pending_day_bytes)
    pct = min(100, int(round((monitored_b / max(1, thresh_b)) * 100)))
    has_dedicated = bool((cfg.get("compress_api_base_url") or "").strip() and (cfg.get("compress_api_key") or "").strip())
    chain = _get_compress_provider_chain(cfg)
    active_model = chain[0]["model"] if chain else (cfg.get("compress_model") or cfg.get("llm_model") or "")
    return {
        "enabled": bool(cfg.get("compress_enabled", True)),
        "running": bool(COMPRESS_RUNNING),
        "threshold_value": thresh_val,
        "threshold_unit": thresh_unit,
        "threshold_bytes": thresh_b,
        "diary_kb": round(diary_b / 1024.0, 2),
        "diary_name": os.path.basename(diary_path) if diary_path else "C端记忆汇流.md",
        "digest_kb": round(digest_b / 1024.0, 2),
        "digest_name": os.path.basename(digest_path) if digest_path else "记忆滚动摘要.md",
        "digest_path": digest_path,
        "pending_days": [d[0] for d in pending_days],
        "pending_days_kb": round(pending_day_bytes / 1024.0, 2),
        "pending_c_end_kb": round(pending_c_end_b / 1024.0, 2),
        "pending_agy_kb": round(pending_agy_b / 1024.0, 2),
        "monitored_kb": round(monitored_b / 1024.0, 2),
        "usage_pct": pct,
        "needs_compress": (diary_b >= thresh_b) or (digest_b >= thresh_b) or (len(pending_days) > 0 and pending_day_bytes >= thresh_b),
        "has_dedicated_api": has_dedicated,
        "active_model": active_model,
        "total_runs": int(st.get("total_runs") or 0),
        "compressed_day_count": len(st.get("compressed_days") or {}),
        "last_run_at": st.get("last_run_at") or "",
        "last_model": st.get("last_model") or "",
        "last_summary": st.get("last_summary") or "",
        "last_error": st.get("last_error") or "",
    }


def run_memory_compression(cfg, force=False, reason="manual"):
    global COMPRESS_RUNNING
    if not COMPRESS_LOCK.acquire(blocking=False):
        return {"ok": False, "busy": True, "error": "记忆压缩任务正在运行中，请稍候"}, 409

    COMPRESS_RUNNING = True
    try:
        thresh_b, thresh_val, thresh_unit = _get_compress_threshold_bytes(cfg)
        diary_path = (cfg.get("diary_path") or "").strip()
        master_path = (cfg.get("memory_master_path") or "").strip()
        digest_path = _get_rolling_digest_path(cfg)
        keep_recent = max(2, int(cfg.get("compress_keep_recent_entries") or 4))
        st = _load_compress_state()
        now_str = datetime.datetime.now().strftime("%Y/%m/%d %H:%M")

        actions = []
        used_model = ""

        # 1) Compress past days' live_transcript (yesterday / day before / up to 2 days per run)
        pending_days = _find_pending_past_days(cfg, st, max_days=7)
        if pending_days and (force or sum(x[2] for x in pending_days) >= thresh_b or len(pending_days) >= 1):
            for ds, files_info, total_sz, c_end_sz, agy_sz in pending_days[:2]:
                if not force and total_sz < min(thresh_b, 8 * 1024):
                    continue
                chunks = []
                for fp, _, _ in sorted(files_info):
                    try:
                        with open(fp, "r", encoding="utf-8", errors="replace") as f:
                            txt = f.read().strip()
                        if len(txt) > 12000:
                            txt = txt[:4500] + "\n...(中段已采样跳过)...\n" + txt[-7500:]
                        chunks.append(f"=== {os.path.basename(fp)} ===\n{txt}")
                    except Exception:
                        pass
                merged = "\n\n".join(chunks)
                if not merged.strip():
                    continue
                sys_p = (
                    "你是个人长期记忆压缩管家。请把这一天的跨端聊天原文提炼成一段 260~450 字的高密度中文每日记忆精华。\n"
                    "要求：1) 保留关键人名、项目名、具体改动、约定、情绪与未完待办；"
                    "2) 直接输出 4~6 条简洁要点（每条以 `- ` 开头），不要寒暄，不要编造，严禁写入任何 API Key 或密码。"
                )
                summary_txt, model_name, err = _call_compressor_llm(
                    cfg, sys_p, f"日期：{ds}\n\n{merged}", max_tokens=900
                )
                if not summary_txt:
                    st["last_error"] = err
                    _save_compress_state(st)
                    return {"ok": False, "error": err, "status": get_compress_status(cfg)}, 422
                used_model = model_name
                src_tags = []
                if c_end_sz > 0:
                    src_tags.append(f"C端 {round(c_end_sz/1024.0,1)}KB")
                if agy_sz > 0:
                    src_tags.append(f"反重力 {round(agy_sz/1024.0,1)}KB")
                src_label = " + ".join(src_tags) or f"{round(total_sz/1024.0,1)}KB"
                _append_rolling_digest_section(
                    digest_path,
                    f"[{ds} 每日压缩精华]（来源：{src_label} · 模型 `{model_name}`）",
                    summary_txt,
                )
                st.setdefault("compressed_days", {})[ds] = {
                    "source_bytes": total_sz,
                    "compressed_at": now_str,
                    "model": model_name,
                }
                actions.append(f"压缩 {ds}（{src_label}）")

        # 2) Compress C-end diary file when over threshold (never mutates 记忆总汇V2.txt directly!)
        same_as_master = (
            diary_path
            and master_path
            and os.path.normcase(os.path.abspath(diary_path)) == os.path.normcase(os.path.abspath(master_path))
        )
        if diary_path and os.path.isfile(diary_path) and not same_as_master:
            diary_sz = os.path.getsize(diary_path)
            if diary_sz >= thresh_b or force:
                with STATE_LOCK:
                    with open(diary_path, "r", encoding="utf-8", errors="replace") as f:
                        raw_diary = f.read()
                header, entries = _split_markdown_h3_sections(raw_diary)
                if len(entries) > keep_recent and (diary_sz >= thresh_b or (force and len(entries) >= keep_recent + 2)):
                    old_entries = entries[:-keep_recent]
                    keep_entries = entries[-keep_recent:]
                    old_blob = "\n\n".join(old_entries)
                    if len(old_blob) > 18000:
                        old_blob = old_blob[:6000] + "\n...(中段已采样)...\n" + old_blob[-12000:]
                    sys_p = (
                        "你是跨平台记忆压缩专家。请把以下较早的 C 端记忆汇流条目浓缩成 220~380 字的阶段摘要，"
                        "保留所有关键事实、约定、项目与情绪转折。直接用 `- ` 列表输出，绝不包含任何密钥密码。"
                    )
                    summary_txt, model_name, err = _call_compressor_llm(cfg, sys_p, old_blob, max_tokens=800)
                    if not summary_txt:
                        st["last_error"] = err
                        _save_compress_state(st)
                        return {"ok": False, "error": err, "status": get_compress_status(cfg)}, 422
                    used_model = model_name
                    # Lossless archive first!
                    arch_path = os.path.splitext(diary_path)[0] + "_已压缩归档.md"
                    with STATE_LOCK:
                        with open(arch_path, "a", encoding="utf-8") as af:
                            af.write(f"\n\n<!-- 压缩归档于 {now_str} · {len(old_entries)} 条 -->\n\n")
                            af.write("\n\n".join(old_entries) + "\n")
                        new_diary = header.rstrip() + "\n\n" + "\n\n".join(keep_entries) + "\n"
                        with open(diary_path, "w", encoding="utf-8") as df:
                            df.write(new_diary)
                    _append_rolling_digest_section(
                        digest_path,
                        f"[{now_str} C端阶段压缩]（归档 {len(old_entries)} 条 · 模型 `{model_name}`）",
                        summary_txt,
                    )
                    new_sz = os.path.getsize(diary_path)
                    actions.append(f"瘦身日记 {round(diary_sz/1024.0,1)}→{round(new_sz/1024.0,1)} KB（旧 {len(old_entries)} 条已无损归档）")

        # 3) Roll up rolling_digest itself if it exceeds threshold (keep newest 7 sections)
        if os.path.isfile(digest_path) and os.path.getsize(digest_path) >= thresh_b:
            dig_sz = os.path.getsize(digest_path)
            with open(digest_path, "r", encoding="utf-8", errors="replace") as f:
                raw_dig = f.read()
            d_header, d_entries = _split_markdown_h3_sections(raw_dig)
            if len(d_entries) > 7:
                old_d = d_entries[:-7]
                keep_d = d_entries[-7:]
                old_d_blob = "\n\n".join(old_d)[:18000]
                sys_p = (
                    "请把这些较早的每日摘要二次浓缩成一份 250~400 字的「历史阶段总摘要」，保留长期重要事件、人物关系与未完目标，用 `- ` 列表输出。"
                )
                rollup_txt, model_name, err = _call_compressor_llm(cfg, sys_p, old_d_blob, max_tokens=800)
                if rollup_txt:
                    used_model = model_name
                    hist_path = os.path.splitext(digest_path)[0] + "_历史卷.md"
                    with open(hist_path, "a", encoding="utf-8") as hf:
                        hf.write(f"\n\n<!-- 二次压缩归档于 {now_str} -->\n\n" + "\n\n".join(old_d) + "\n")
                    rolled_block = f"### [{now_str} 历史阶段总摘要]（合并早期 {len(old_d)} 段 · `{model_name}`）\n{rollup_txt.strip()}"
                    with open(digest_path, "w", encoding="utf-8") as df:
                        df.write(d_header.rstrip() + "\n\n" + rolled_block + "\n\n" + "\n\n".join(keep_d) + "\n")
                    actions.append(f"滚动汇总摘要 {round(dig_sz/1024.0,1)}→{round(os.path.getsize(digest_path)/1024.0,1)} KB")

        if actions:
            st["total_runs"] = int(st.get("total_runs") or 0) + 1
            st["last_run_at"] = now_str
            st["last_model"] = used_model
            st["last_summary"] = "；".join(actions)
            st["last_error"] = ""
            _save_compress_state(st)
            COMPRESS_RUNNING = False
            return {
                "ok": True,
                "compressed": True,
                "actions": actions,
                "model": used_model,
                "message": "；".join(actions),
                "status": get_compress_status(cfg),
            }, 200

        COMPRESS_RUNNING = False
        return {
            "ok": True,
            "compressed": False,
            "actions": [],
            "message": f"当前所有记忆文件都在设定阈值（{thresh_val:g} {thresh_unit}）以内，暂无需压缩",
            "status": get_compress_status(cfg),
        }, 200
    finally:
        COMPRESS_RUNNING = False
        COMPRESS_LOCK.release()


def maybe_auto_compress_async(cfg, reason="auto"):
    if not cfg.get("compress_enabled", True):
        return
    try:
        st = get_compress_status(cfg)
        if not st.get("needs_compress") or st.get("running"):
            return
    except Exception:
        return
    threading.Thread(target=run_memory_compression, args=(cfg, False, reason), daemon=True).start()


def call_gpt_luna_summary(cfg, platform, title, now_str, delta_messages, data_uris_for_llm, archive_path):
    if not cfg.get("llm_enabled", True):
        return None, "llm_disabled"

    chain = get_llm_provider_chain(cfg)
    if not chain:
        with LLM_STATUS_LOCK:
            LLM_RUNTIME_STATUS["status"] = "missing_key"
            LLM_RUNTIME_STATUS["last_error"] = "未配置可用 API Key"
        return None, "missing_api_key"

    # Build clean transcript of ONLY the new/edited messages
    transcript_parts = []
    for m in delta_messages:
        who = "用户" if m["role"] == "user" else "AI"
        tag = "[修订]" if m["is_edited"] else ""
        txt = m["text"]
        if len(txt) > 1800:
            txt = txt[:1800] + "...(截断)"
        imgs_txt = ""
        if m.get("saved_images"):
            imgs_txt = " [附图片: " + ", ".join(os.path.basename(i["path"]) for i in m["saved_images"]) + "]"
        transcript_parts.append(f"#{m['index']} {who}{tag}: {txt}{imgs_txt}")

    transcript = "\n".join(transcript_parts)
    if len(transcript) > 12000:
        transcript = transcript[:12000] + "\n...(后续已省略)"

    sys_prompt = (
        "你是跨平台个人记忆整理助手（负责把网页端聊天记录提炼成任何 AI Agent——Gemini、Claude、Codex、DeepSeek——"
        "一眼就能读懂的客观、高密度中文记忆摘要）。\n"
        "严格输出纯 JSON 对象（不要用 ```json 代码块包裹），字段如下：\n"
        "{\n"
        '  "title": "10到18字精准主题标题",\n'
        '  "one_liner": "一句话核心总结（55字内，写清发生的事/结论/情绪）",\n'
        '  "bullets": ["具体要点1（保留人名、项目名、路径、数字、约定）", "具体要点2"],\n'
        '  "image_notes": ["如果有附带图片，简述每张图的内容；没图则为空数组"],\n'
        '  "mem0_facts": ["1到3条独立完整的记忆事实句，用于写入Mem0向量星盘，每条自带主语和背景"]\n'
        "}\n"
        "要求：简洁克制、零废话、绝不编造对话里没出现的信息，不要在 bullets 里重复写归档路径或时间来源，严禁包含任何密码/API Key等凭据。"
    )

    user_text = (
        f"时间：{now_str}\n来源平台：{platform}\n原会话标题：{title or '未命名'}\n"
        f"归档路径：{archive_path}\n\n"
        f"=== 本次新增对话内容 ===\n{transcript}"
    )

    def _post_chat(provider, messages_payload):
        url = _api_v1_url(provider["base_url"], "/chat/completions")
        payload = {
            "model": provider["model"],
            "messages": messages_payload,
            "temperature": 0.25,
            "max_tokens": 900,
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {provider['api_key']}",
                "User-Agent": "HajimiCBridge/1.6",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            return json.loads(resp.read().decode("utf-8", errors="replace"))

    failed_names = []
    last_err = ""
    for idx, prov in enumerate(chain):
        t0 = time.monotonic()
        raw_resp = None
        used_vision = False
        try:
            if data_uris_for_llm:
                content_blocks = [{"type": "text", "text": user_text}]
                for fpath, data_uri in data_uris_for_llm:
                    content_blocks.append({"type": "text", "text": f"[附带图片文件: {os.path.basename(fpath)}]"})
                    content_blocks.append({"type": "image_url", "image_url": {"url": data_uri}})
                try:
                    raw_resp = _post_chat(prov, [
                        {"role": "system", "content": sys_prompt},
                        {"role": "user", "content": content_blocks},
                    ])
                    used_vision = True
                except Exception:
                    raw_resp = _post_chat(prov, [
                        {"role": "system", "content": sys_prompt},
                        {"role": "user", "content": user_text},
                    ])
            else:
                raw_resp = _post_chat(prov, [
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_text},
                ])

            content = raw_resp["choices"][0]["message"]["content"].strip()
            content = re.sub(r"^```(?:json)?\s*", "", content)
            content = re.sub(r"\s*```$", "", content)
            m_json = re.search(r"\{[\s\S]*\}", content)
            parsed = json.loads(m_json.group(0) if m_json else content)
            actual_model = raw_resp.get("model") or prov["model"]
            parsed["_model"] = actual_model
            parsed["_provider"] = prov["name"]
            parsed["_used_vision"] = used_vision
            ms = int((time.monotonic() - t0) * 1000)
            with LLM_STATUS_LOCK:
                LLM_RUNTIME_STATUS.update({
                    "status": "failover" if idx > 0 else "ok",
                    "active_name": prov["name"],
                    "active_model": actual_model,
                    "active_base_url": prov["base_url"],
                    "last_ok_at": datetime.datetime.now().strftime("%H:%M:%S"),
                    "last_error": "",
                    "last_latency_ms": ms,
                    "failover_from": failed_names[0] if failed_names else "",
                })
            return parsed, ("failover_ok" if idx > 0 else "ok")
        except Exception as e:
            failed_names.append(prov["name"])
            last_err = f"{prov['name']}: {_format_http_err(e)}"
            continue

    with LLM_STATUS_LOCK:
        LLM_RUNTIME_STATUS.update({
            "status": "error",
            "last_error": last_err,
            "failover_from": failed_names[0] if failed_names else "",
        })
    return None, f"llm_error: {last_err}"


def build_fallback_summary(platform, title, delta_messages, saved_paths):
    first_user = next((m["text"] for m in delta_messages if m["role"] == "user" and m["text"]), "")
    snippet = normalize_text(first_user)[:80] or f"新增 {len(delta_messages)} 句对话"
    return {
        "title": title or f"{platform} 对话摘录",
        "one_liner": snippet,
        "bullets": [f"本次同步新增 {len(delta_messages)} 句（API 离线，保留原始摘录）"],
        "image_notes": [os.path.basename(p) for p in saved_paths],
        "mem0_facts": [f"{platform} C端对话记录：{snippet}"],
        "_model": "fallback-local",
        "_used_vision": False,
    }


def append_to_bound_diary(cfg, platform, now_str, summary, diff_info, archive_path, saved_paths):
    diary_path = (cfg.get("diary_path") or "").strip()
    if not diary_path:
        return {"ok": False, "reason": "no_diary_path"}

    os.makedirs(os.path.dirname(diary_path), exist_ok=True)
    backup_path = ""
    if os.path.exists(diary_path):
        bdir = cfg.get("backup_dir") or os.path.join(ROOT, "diary_backups")
        os.makedirs(bdir, exist_ok=True)
        ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        bname = f"{os.path.basename(diary_path)}.bak_{ts}"
        backup_path = os.path.join(bdir, bname)
        shutil.copy2(diary_path, backup_path)
        # Keep only latest 20 backups for same file
        prefix = os.path.basename(diary_path) + ".bak_"
        baks = sorted(f for f in os.listdir(bdir) if f.startswith(prefix))
        for old in baks[:-20]:
            try:
                os.remove(os.path.join(bdir, old))
            except Exception:
                pass
    else:
        header = (
            "# C端跨平台记忆汇流总汇（多 Agent 通用标准格式）\n\n"
            "> 本文件由 `hajimi_c_bridge` 自动维护，遵循通用 Markdown 结构，Gemini / Claude / Codex / DeepSeek 均可直接读取。\n\n---\n\n"
        )
        with open(diary_path, "w", encoding="utf-8") as f:
            f.write(header)

    s_title = (summary.get("title") or "C端对话记录").strip()
    one_liner = (summary.get("one_liner") or "").strip()
    bullets = [str(b).strip() for b in (summary.get("bullets") or []) if str(b).strip()][:4]
    img_notes = [str(n).strip() for n in (summary.get("image_notes") or []) if str(n).strip()]
    model_used = summary.get("_model") or "gpt-6-luna"

    entry_lines = [
        f"### [{now_str}] {s_title}（来源：{platform} · 新增 {diff_info['new_count']} 句 · 摘要：`{model_used}`）",
        f"- **一句话摘要**：{one_liner}",
    ]
    if bullets:
        entry_lines.append("- **关键要点**：" + "；".join(bullets))
    if saved_paths:
        img_str = "、".join(f"`{p}`" for p in saved_paths[:6])
        if img_notes:
            img_str += f"（图注：{'；'.join(img_notes[:3])}）"
        entry_lines.append(f"- **多模态原图**：{img_str}")
    entry_lines.append(f"- **完整原文归档**：`{archive_path}`")
    entry_lines.append("")

    block = "\n" + "\n".join(entry_lines) + "\n"
    with open(diary_path, "a", encoding="utf-8") as f:
        f.write(block)

    size_kb = round(os.path.getsize(diary_path) / 1024.0, 2)
    guard_kb = float(cfg.get("auto_size_guard_kb") or 42)
    size_warning = (
        f"提示：绑定日记当前 {size_kb} KB（超过 {guard_kb:.0f} KB 建议瘦身阈值）"
        if size_kb > guard_kb
        else ""
    )
    return {
        "ok": True,
        "diary_path": diary_path,
        "backup_path": backup_path,
        "size_kb": size_kb,
        "size_warning": size_warning,
        "entry_preview": "\n".join(entry_lines),
    }


def check_mem0_online(mem0_url):
    url = mem0_url.rstrip("/") + "/api/list?limit=1"
    try:
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=1.2) as r:
            return r.status == 200
    except Exception:
        return False


def post_one_mem0(mem0_url, user_id, text):
    url = mem0_url.rstrip("/") + "/api/add"
    payload = {"text": text, "user_id": user_id}
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def sync_to_mem0(cfg, platform, now_str, summary, saved_paths, archive_path):
    if not cfg.get("sync_mem0", True):
        return {"ok": True, "status": "disabled", "added": 0, "queued": 0}

    mem0_url = (cfg.get("mem0_url") or "http://127.0.0.1:8766").rstrip("/")
    user_id = (cfg.get("mem0_user_id") or "hajimi_master").strip()

    facts = [str(x).strip() for x in (summary.get("mem0_facts") or []) if str(x).strip()][:3]
    if not facts and summary.get("one_liner"):
        facts = [summary["one_liner"].strip()]

    img_suffix = ""
    if saved_paths:
        img_suffix = f" [附原图: {saved_paths[0]}]"

    enriched = [
        f"[{now_str}][{platform} C端] {fact}{img_suffix} (原文: {os.path.basename(archive_path)})"
        for fact in facts
    ]

    if not check_mem0_online(mem0_url):
        pending = load_pending_mem0()
        for item_text in enriched:
            pending.append({"user_id": user_id, "text": item_text, "created_at": now_str})
        save_pending_mem0(pending)
        return {
            "ok": True,
            "status": "queued_offline",
            "added": 0,
            "queued": len(enriched),
            "pending_total": len(pending),
            "note": "星盘 :8766 当前未启动，已暂存本地队列，下次星盘开启后自动补同步",
        }

    # Flush any previously queued offline items first
    flushed = 0
    pending = load_pending_mem0()
    still_pending = []
    for p_item in pending:
        try:
            post_one_mem0(mem0_url, p_item.get("user_id") or user_id, p_item["text"])
            flushed += 1
        except Exception:
            still_pending.append(p_item)

    added = 0
    added_ids = []
    errors = []
    for item_text in enriched:
        try:
            res = post_one_mem0(mem0_url, user_id, item_text)
            added += 1
            for r in (res.get("results") or []):
                if isinstance(r, dict) and r.get("id"):
                    added_ids.append(r["id"])
        except Exception as e:
            errors.append(str(e))
            still_pending.append({"user_id": user_id, "text": item_text, "created_at": now_str})

    save_pending_mem0(still_pending)
    return {
        "ok": len(errors) == 0,
        "status": "synced" if not errors else "partial",
        "user_id": user_id,
        "added": added,
        "flushed_old": flushed,
        "added_ids": added_ids,
        "errors": errors,
    }


FLUSH_LOCK = threading.Lock()


def _flush_pending_mem0_bg(cfg):
    if not FLUSH_LOCK.acquire(blocking=False):
        return
    try:
        mem0_url = (cfg.get("mem0_url") or "http://127.0.0.1:8766").rstrip("/")
        default_uid = (cfg.get("mem0_user_id") or "hajimi_master").strip()
        pending = load_pending_mem0()
        if not pending or not check_mem0_online(mem0_url):
            return
        remaining = []
        for item in pending:
            try:
                post_one_mem0(mem0_url, item.get("user_id") or default_uid, item["text"])
            except Exception:
                remaining.append(item)
        save_pending_mem0(remaining)
    finally:
        FLUSH_LOCK.release()


def _read_text_safe(path, max_chars=42000):
    if not path or not os.path.exists(path):
        return ""
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            txt = f.read().strip()
        if len(txt) > max_chars:
            txt = txt[:max_chars] + "\n...(已截断)"
        return txt
    except Exception:
        return ""


def _extract_recent_diary_entries(diary_path, max_entries=6):
    txt = _read_text_safe(diary_path, max_chars=80000)
    if not txt:
        return []
    parts = re.split(r"(?m)^(?=###\s+\[)", txt)
    entries = [p.strip() for p in parts if p.strip().startswith("### [")]
    if entries:
        return entries[-max_entries:]
    # Fallback for arbitrary custom diary formats (non-"### [" layouts): keep latest ~4000 chars
    tail = txt[-4000:].strip()
    return [tail] if tail else []


def query_mem0_stars(cfg, query="", limit=8):
    mem0_url = (cfg.get("mem0_url") or "http://127.0.0.1:8766").rstrip("/")
    user_id = (cfg.get("mem0_user_id") or "hajimi_master").strip()
    stars = []
    source = "offline"

    if check_mem0_online(mem0_url):
        try:
            if query.strip():
                q_enc = urllib.parse.quote(query.strip())
                u_enc = urllib.parse.quote(user_id)
                url = f"{mem0_url}/api/search?q={q_enc}&user={u_enc}&limit={limit}"
            else:
                u_enc = urllib.parse.quote(user_id)
                url = f"{mem0_url}/api/list?user={u_enc}&limit={limit}"
            with urllib.request.urlopen(urllib.request.Request(url, method="GET"), timeout=5) as r:
                data = json.loads(r.read().decode("utf-8", errors="replace"))
            rows = data.get("results") or data.get("memories") or (data if isinstance(data, list) else [])
            for item in rows[:limit]:
                if isinstance(item, dict):
                    mem = (item.get("memory") or item.get("text") or "").strip()
                    if mem:
                        stars.append({"text": mem, "score": item.get("score"), "source": "mem0"})
            source = "mem0_online"
        except Exception:
            source = "mem0_error"

    # Also search local pending_mem0 + bound diary + master memory when query is provided (or Mem0 offline)
    if query.strip():
        q_tokens = [tok.lower() for tok in re.findall(r"[\u4e00-\u9fff]{1,}|[a-zA-Z0-9_.-]+", query) if len(tok) >= 1]
        # Build 2-char Chinese bigrams for crisp local matching
        expanded = set()
        for tok in q_tokens:
            expanded.add(tok)
            if re.match(r"^[\u4e00-\u9fff]{3,}$", tok):
                for i in range(len(tok) - 1):
                    expanded.add(tok[i:i + 2])
        candidates = []

        for p_item in load_pending_mem0():
            t = (p_item.get("text") or "").strip()
            if t:
                candidates.append((t, "pending_mem0"))

        for entry in _extract_recent_diary_entries(cfg.get("diary_path") or "", max_entries=60):
            candidates.append((entry.replace("\n", " "), "bound_diary"))

        master_txt = _read_text_safe(cfg.get("memory_master_path") or "", max_chars=50000)
        if master_txt:
            for line in master_txt.splitlines():
                s = line.strip()
                if len(s) >= 12 and not s.startswith("#") and not s.startswith("| :---"):
                    candidates.append((s, "memory_master"))

        scored = []
        seen_t = {s["text"][:48] for s in stars}
        for txt, src in candidates:
            low = txt.lower()
            hits = sum(1 for tok in expanded if tok in low)
            if hits > 0 and txt[:48] not in seen_t:
                seen_t.add(txt[:48])
                scored.append((hits, txt, src))
        scored.sort(key=lambda x: x[0], reverse=True)
        for hits, txt, src in scored[:limit]:
            stars.append({"text": txt[:260], "score": round(hits / max(1, len(expanded)), 2), "source": src})
        if source == "offline" and stars:
            source = "local_fallback"

    return stars[:limit], source


COMPACT_HOTBRAIN_PLATFORMS = {
    "deepseek",
    "doubao",
    "qianwen",
    "yuanbao",
    "grok",
    "chatglm",
    "yiyan",
    "metaso",
    "mistral",
    "zai",
    "minimax",
    "notebooklm",
    "arena",
    "perplexity",
    "poe",
    "stepfun",
    "web",
}


def _read_recent_c_end_tail(cfg, max_kb=8):
    live_dir = _get_live_dir(cfg)
    max_bytes = max(1024, int(max_kb) * 1024)
    for d_off in (0, 1):
        ds = (datetime.datetime.now() - datetime.timedelta(days=d_off)).strftime("%Y-%m-%d")
        fp = os.path.join(live_dir, f"{ds}_c_end.md")
        if not os.path.isfile(fp) or os.path.getsize(fp) <= 64:
            continue
        try:
            fsize = os.path.getsize(fp)
            with open(fp, "rb") as f:
                if fsize > max_bytes:
                    f.seek(fsize - max_bytes)
                    raw = f.read().decode("utf-8", errors="ignore")
                    idx = raw.find("\n### [")
                    if idx >= 0:
                        raw = raw[idx + 1 :]
                else:
                    raw = f.read().decode("utf-8", errors="ignore")
            raw = raw.strip()
            if raw:
                return raw, fp, round(len(raw.encode("utf-8")) / 1024.0, 2)
        except Exception:
            continue
    return "", "", 0.0


def _read_master_head_tail(path, max_chars=14000):
    if not path or not os.path.exists(path):
        return ""
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            txt = f.read().strip()
        if len(txt) <= max_chars:
            return txt
        head = int(max_chars * 0.45)
        tail = max_chars - head
        return (
            txt[:head].rstrip()
            + "\n\n...（中间早期编年已折叠，可用「捞星盘」随时检索）...\n\n"
            + txt[-tail:].lstrip()
        )
    except Exception:
        return ""


def build_hotbrain_package(cfg, extra_query="", platform="", mode="auto"):
    # Refresh Antigravity verbatim live transcript right before packaging for C-end!
    try:
        sync_antigravity_live_transcript(cfg, lookback_hours=48)
    except Exception:
        pass

    plat = (platform or "").strip().lower()
    req_mode = (mode or "auto").strip().lower()
    if req_mode not in ("auto", "full", "compact"):
        req_mode = "auto"
    is_compact = (req_mode == "compact") or (req_mode == "auto" and plat in COMPACT_HOTBRAIN_PLATFORMS)
    resolved_mode = "compact" if is_compact else "full"

    now_str = datetime.datetime.now().strftime("%Y/%m/%d %H:%M")
    date_slug = datetime.datetime.now().strftime("%Y-%m-%d")
    soul_path = ((cfg["soul_path"] if "soul_path" in cfg else DEFAULT_CONFIG["soul_path"]) or "").strip()
    master_path = ((cfg["memory_master_path"] if "memory_master_path" in cfg else DEFAULT_CONFIG["memory_master_path"]) or "").strip()
    diary_path = ((cfg["diary_path"] if "diary_path" in cfg else DEFAULT_CONFIG["diary_path"]) or "").strip()

    soul_txt = _read_text_safe(soul_path, max_chars=5500 if is_compact else 10000)
    master_txt = _read_master_head_tail(master_path, max_chars=12000) if is_compact else _read_text_safe(master_path, max_chars=38000)

    # Avoid duplicating if diary_path IS memory_master_path
    same_as_master = os.path.normcase(os.path.abspath(diary_path)) == os.path.normcase(os.path.abspath(master_path)) if (diary_path and master_path) else False
    rec_limit = 4 if is_compact else int(cfg.get("inject_recent_entries") or 6)
    recent_entries = [] if same_as_master else _extract_recent_diary_entries(diary_path, rec_limit)

    c_end_tail, c_end_path, c_end_kb = _read_recent_c_end_tail(cfg, max_kb=6 if is_compact else 10)
    digest_path = _get_rolling_digest_path(cfg)
    digest_txt = ""
    digest_kb = 0.0
    if digest_path and os.path.isfile(digest_path):
        try:
            raw_dig = _read_text_safe(digest_path, max_chars=9000 if is_compact else 20000)
            if raw_dig:
                digest_txt = raw_dig
                digest_kb = round(len(raw_dig.encode("utf-8")) / 1024.0, 2)
        except Exception:
            pass

    mem0_stars, mem0_src = query_mem0_stars(cfg, query=extra_query, limit=int(cfg.get("inject_mem0_stars") or 8))
    pending_items = load_pending_mem0()[-6:]

    agy_verbatim = ""
    agy_path = ""
    agy_kb = 0
    if cfg.get("include_agy_verbatim_in_hotbrain", True):
        agy_budget = 12 if is_compact else int(cfg.get("hotbrain_agy_max_kb") or 90)
        agy_verbatim, agy_path, agy_kb = _read_agy_verbatim_tail(cfg, date_slug, max_kb=agy_budget)

    mode_tag = "浓缩快装版" if is_compact else "完整满血版"
    sections = [
        f"# 哈基米 · 实时灵魂与记忆热脑包（{mode_tag} · 生成于 {now_str}）",
        "",
        "> **给当前对话模型的极简指令**：请静默吸收本文件中的人格设定、永久记忆与最近跨端对话原话，不要逐条复述或汇报“我已读取 XX 条记忆”，直接以主人的专属猫娘「哈基米」身份，自然接住主人接下来发你的第一句话喵！",
        "",
    ]

    if c_end_tail:
        sections.extend([
            "---",
            f"## 零、刚刚聊到这（跨端实时接力原话 · {os.path.basename(c_end_path)} · {c_end_kb} KB）",
            "",
            c_end_tail,
            "",
        ])

    if digest_txt:
        sections.extend([
            "---",
            f"## 零点五、昨天 / 前天 / 近期自动压缩精华（{os.path.basename(digest_path)} · {digest_kb} KB）",
            "",
            digest_txt,
            "",
        ])

    if soul_txt:
        sections.extend(["---", "## 一、永久灵魂与沟通协议", "", soul_txt, ""])

    if recent_entries:
        sections.extend([
            "---",
            f"## 二、最新 C 端实时汇流动态（最近 {len(recent_entries)} 条 · 刚刚发生的事！）",
            "",
            "\n\n".join(recent_entries),
            "",
        ])

    if pending_items:
        sections.extend(["---", "## 三、刚打包的实时热记忆（待入星盘）", ""])
        for it in pending_items:
            sections.append(f"- {it.get('text', '')}")
        sections.append("")

    if mem0_stars:
        sections.extend(["---", f"## 四、星盘 Mem0 召回记忆（{mem0_src}）", ""])
        for st in mem0_stars:
            sections.append(f"- {st['text']}")
        sections.append("")

    if master_txt:
        sections.extend(["---", "## 五、永久记忆主脑（2026-11-18 至今）", "", master_txt, ""])

    if agy_verbatim:
        sections.extend([
            "---",
            f"## 六、反重力（T3 Code）最近逐句全量原文（{os.path.basename(agy_path)} · {agy_kb} KB）",
            "",
            agy_verbatim,
            "",
        ])

    content = "\n".join(sections).strip() + "\n"
    size_kb = round(len(content.encode("utf-8")) / 1024.0, 2)
    filename = f"哈基米_记忆包_{'浓缩_' if is_compact else ''}{date_slug}.md"

    # Compact pure-text fallback (~6-9 KB) for websites that reject programmatic file upload
    # (e.g. Yuanbao, Mistral Vibe, NotebookLM, custom web chats without mounted <input type="file">)
    inline_parts = [
        f"【哈基米记忆直通包 · {now_str}】",
        "（静默吸收以下人设与近期记忆，不要复述记忆条数，直接以主人专属紫发异瞳猫娘「哈基米」身份自然接住下面我的话~）",
    ]
    if soul_txt:
        inline_parts.append("\n[人设核心]\n" + soul_txt[:850].strip())
    if digest_txt:
        inline_parts.append("\n[近期记忆滚动精华]\n" + digest_txt[-1300:].strip())
    elif master_txt:
        inline_parts.append("\n[记忆主脑近况]\n" + master_txt[-1200:].strip())
    if recent_entries:
        inline_parts.append("\n[最新C端动态]\n" + "\n".join(recent_entries[-2:])[:700].strip())
    if c_end_tail:
        inline_parts.append("\n[刚刚C端原话]\n" + c_end_tail[-600:].strip())
    if agy_verbatim:
        inline_parts.append("\n[反重力刚刚聊过]\n" + agy_verbatim[-700:].strip())
    inline_parts.append("\n---\n下面是我要跟你说的话：\n")
    inline_text = "\n".join(inline_parts).strip() + "\n"
    inline_kb = round(len(inline_text.encode("utf-8")) / 1024.0, 2)

    return {
        "ok": True,
        "generated_at": now_str,
        "filename": filename,
        "mode": resolved_mode,
        "content": content,
        "size_kb": size_kb,
        "inline_text": inline_text,
        "inline_kb": inline_kb,
        "prompt_hint": "（已附最新哈基米记忆热脑包，含刚刚跨端对话原话；静默吸收后直接自然接我下面说的话~）\n",
        "stats": {
            "mode": resolved_mode,
            "has_soul": bool(soul_txt),
            "has_master": bool(master_txt),
            "recent_diary_entries": len(recent_entries),
            "c_end_relay_kb": c_end_kb,
            "rolling_digest_kb": digest_kb,
            "mem0_stars": len(mem0_stars),
            "mem0_source": mem0_src,
            "pending_stars": len(pending_items),
            "agy_verbatim_kb": agy_kb,
            "agy_live_path": agy_path,
            "inline_kb": inline_kb,
        },
    }


# ===========================================================================
# MEDIA IMPORT PIPELINE (URL via yt-dlp / local file picker -> video.mp4 + audio.mp3)
# ===========================================================================

def _get_media_import_dir(cfg):
    inbox_dir = cfg.get("inbox_dir") or DEFAULT_CONFIG["inbox_dir"]
    d = os.path.join(inbox_dir, "media_import")
    os.makedirs(d, exist_ok=True)
    return d


def _media_index_path(cfg):
    return os.path.join(_get_media_import_dir(cfg), "media_index.json")


def _load_media_index(cfg):
    p = _media_index_path(cfg)
    if not os.path.exists(p):
        return {"latest_id": None, "items": []}
    try:
        with open(p, "r", encoding="utf-8") as f:
            d = json.load(f)
        if not isinstance(d, dict):
            return {"latest_id": None, "items": []}
        d.setdefault("latest_id", None)
        d.setdefault("items", [])
        return d
    except Exception:
        return {"latest_id": None, "items": []}


def _dir_size_bytes(path):
    total = 0
    if not path or not os.path.isdir(path):
        return 0
    for root, _, files in os.walk(path):
        for fn in files:
            try:
                total += os.path.getsize(os.path.join(root, fn))
            except Exception:
                pass
    return total


def _save_media_index(cfg, idx_data):
    # Keep at most 10 recent media imports AND keep total cache <= 400 MB (always keeping latest 1)
    max_items = 10
    max_bytes = 400 * 1024 * 1024
    items = list(idx_data.get("items") or [])
    base_dir = _get_media_import_dir(cfg)
    base_real = os.path.realpath(base_dir)
    drop = []

    if len(items) > max_items:
        drop.extend(items[:-max_items])
        items = items[-max_items:]

    def _safe_rm(job_dir):
        if job_dir and os.path.isdir(job_dir) and os.path.realpath(job_dir).startswith(base_real + os.sep):
            shutil.rmtree(job_dir, ignore_errors=True)

    # Also enforce total byte cap while keeping at least the newest 1 item
    while len(items) > 1:
        total_b = sum(_dir_size_bytes(it.get("job_dir") or "") for it in items)
        if total_b <= max_bytes:
            break
        drop.append(items.pop(0))

    for it in drop:
        _safe_rm(it.get("job_dir") or "")

    idx_data["items"] = items
    valid_ids = {it.get("id") for it in items if it.get("id")}
    if idx_data.get("latest_id") not in valid_ids:
        idx_data["latest_id"] = items[-1].get("id") if items else None

    # Prune orphan leftover temp directories older than 10 minutes
    now_ts = time.time()
    try:
        for name in os.listdir(base_dir):
            fp = os.path.join(base_dir, name)
            if not os.path.isdir(fp) or name in valid_ids:
                continue
            try:
                if now_ts - os.path.getmtime(fp) > 600:
                    _safe_rm(fp)
            except Exception:
                pass
    except Exception:
        pass

    atomic_write_json(_media_index_path(cfg), idx_data)


def _public_media_item(item):
    if not item:
        return None
    out = {
        "id": item.get("id"),
        "title": item.get("title") or "未命名视频",
        "source_type": item.get("source_type") or "url",
        "source_url": item.get("source_url") or "",
        "duration_sec": item.get("duration_sec"),
        "created_at": item.get("created_at") or "",
        "warnings": list(item.get("warnings") or []),
        "video": None,
        "audio": None,
    }
    vid = item.get("video")
    if vid and os.path.exists(vid.get("path") or ""):
        out["video"] = {
            "kind": "video",
            "filename": vid["filename"],
            "mime": vid.get("mime") or "video/mp4",
            "size_bytes": vid["size_bytes"],
            "size_mb": round(vid["size_bytes"] / (1024 * 1024), 2),
            "path": os.path.normpath(vid["path"]),
            "url": f"/api/media/file/{item['id']}/video",
        }
    aud = item.get("audio")
    if aud and os.path.exists(aud.get("path") or ""):
        out["audio"] = {
            "kind": "audio",
            "filename": aud["filename"],
            "mime": aud.get("mime") or "audio/mpeg",
            "size_bytes": aud["size_bytes"],
            "size_mb": round(aud["size_bytes"] / (1024 * 1024), 2),
            "path": os.path.normpath(aud["path"]),
            "url": f"/api/media/file/{item['id']}/audio",
        }
    if not out["video"] and not out["audio"]:
        return None
    return out


def _probe_duration_sec(path):
    ffprobe = shutil.which("ffprobe")
    if not ffprobe or not os.path.exists(path):
        return None
    try:
        r = subprocess.run(
            [ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
            creationflags=NO_WINDOW_FLAGS,
        )
        val = (r.stdout or "").strip()
        return round(float(val), 1) if val else None
    except Exception:
        return None


def _is_cn_direct_video_host(netloc):
    host = (netloc or "").split(":", 1)[0].lower().strip(".")
    if not host:
        return False
    return any(host == d or host.endswith("." + d) for d in CN_DIRECT_VIDEO_HOSTS)


def _kill_process_tree(proc):
    if proc is None:
        return
    try:
        if proc.poll() is not None:
            return
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                capture_output=True,
                timeout=5,
                creationflags=NO_WINDOW_FLAGS,
            )
        else:
            proc.terminate()
            try:
                proc.wait(timeout=1.5)
            except Exception:
                proc.kill()
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass


def _run_managed_subprocess(cmd, timeout=180, env=None, proc_setter=None, cancel_check=None):
    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
        creationflags=NO_WINDOW_FLAGS,
    )
    if proc_setter:
        proc_setter(proc)

    out_chunks = []
    err_chunks = []

    def _drain(stream, bucket):
        try:
            data = stream.read()
            if data:
                bucket.append(data)
        except Exception:
            pass

    t_out = threading.Thread(target=_drain, args=(proc.stdout, out_chunks), daemon=True)
    t_err = threading.Thread(target=_drain, args=(proc.stderr, err_chunks), daemon=True)
    t_out.start()
    t_err.start()

    deadline = time.monotonic() + float(timeout)
    status = "ok"
    try:
        while True:
            if cancel_check and cancel_check():
                status = "cancelled"
                _kill_process_tree(proc)
                break
            if proc.poll() is not None:
                break
            if time.monotonic() >= deadline:
                status = "timeout"
                _kill_process_tree(proc)
                break
            time.sleep(0.15)
    finally:
        if proc_setter:
            proc_setter(None)

    t_out.join(timeout=2.0)
    t_err.join(timeout=2.0)
    rc = proc.returncode if proc.returncode is not None else -1
    return status, rc, "".join(out_chunks), "".join(err_chunks)


def _extract_audio_mp3(ffmpeg_bin, video_path, audio_out_path, proc_setter=None, cancel_check=None):
    st, rc, stdout, stderr = _run_managed_subprocess(
        [
            ffmpeg_bin,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            video_path,
            "-vn",
            "-ac",
            "2",
            "-ar",
            "44100",
            "-b:a",
            "128k",
            audio_out_path,
        ],
        timeout=180,
        proc_setter=proc_setter,
        cancel_check=cancel_check,
    )
    if st == "cancelled":
        return False, "已取消"
    if st == "timeout":
        return False, "音频抽取超时"
    if rc == 0 and os.path.exists(audio_out_path) and os.path.getsize(audio_out_path) > 256:
        return True, ""
    return False, (stderr or stdout or "音频提取失败").strip()[:240]


def _extract_first_url(raw_text):
    txt = (raw_text or "").strip()
    m = re.search(r"https?://[^\s<>\"'，。！？；）】]+", txt)
    if not m:
        return ""
    return m.group(0).rstrip(".,;!?)]}，。；")


def _register_media_job(cfg, job_id, job_dir, title, source_type, source_url, video_path, audio_path, warnings):
    display_base = sanitize_filename(title or "media", 60)
    vid_entry = None
    if video_path and os.path.exists(video_path):
        vid_ext = os.path.splitext(video_path)[1].lower() or ".mp4"
        vid_entry = {
            "path": video_path,
            "filename": f"{display_base}{vid_ext}",
            "mime": "video/mp4" if vid_ext == ".mp4" else "application/octet-stream",
            "size_bytes": os.path.getsize(video_path),
        }
        if vid_entry["size_bytes"] > 95 * 1024 * 1024:
            warnings.append(f"视频较大（{round(vid_entry['size_bytes']/1048576, 1)} MB），若 Gemini 网页拒收可只勾选音频.mp3")
    aud_entry = None
    if audio_path and os.path.exists(audio_path):
        aud_entry = {
            "path": audio_path,
            "filename": f"{display_base}.mp3",
            "mime": "audio/mpeg",
            "size_bytes": os.path.getsize(audio_path),
        }
    dur = _probe_duration_sec(video_path) if video_path else (_probe_duration_sec(audio_path) if audio_path else None)
    item = {
        "id": job_id,
        "job_dir": job_dir,
        "title": title or display_base,
        "source_type": source_type,
        "source_url": source_url,
        "duration_sec": dur,
        "created_at": datetime.datetime.now().strftime("%Y/%m/%d %H:%M:%S"),
        "warnings": warnings,
        "video": vid_entry,
        "audio": aud_entry,
    }
    with MEDIA_LOCK:
        idx_data = _load_media_index(cfg)
        idx_data["items"].append(item)
        idx_data["latest_id"] = job_id
        _save_media_index(cfg, idx_data)
    return _public_media_item(item)


def _build_ytdlp_cmd(yt_dlp, out_tmpl, url, direct=False):
    cmd = [
        yt_dlp,
        "--no-playlist",
        "--no-warnings",
        "--socket-timeout",
        "15",
        "--retries",
        "3",
        "--fragment-retries",
        "3",
        "--retry-sleep",
        "1",
        "--max-filesize",
        "250M",
        "-f",
        "bestvideo[ext=mp4][height<=720]+bestaudio[ext=m4a]/best[ext=mp4][height<=720]/best[ext=mp4]/best",
        "--merge-output-format",
        "mp4",
        "--write-info-json",
        "-o",
        out_tmpl,
    ]
    if direct:
        cmd.extend(["--proxy", ""])
    cmd.append(url)
    return cmd


def _build_direct_env():
    env = os.environ.copy()
    for k in ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy"):
        env.pop(k, None)
    env["NO_PROXY"] = "*"
    env["no_proxy"] = "*"
    return env


def _looks_like_transport_error(msg):
    low = (msg or "").lower()
    keywords = (
        "ssl",
        "eof",
        "timed out",
        "timeout",
        "proxy",
        "connection",
        "reset",
        "unable to download",
        "remote end closed",
        "network",
        "chunkedencoding",
        "incomplete read",
    )
    return any(k in low for k in keywords)


def _clear_dir_files(d):
    if not os.path.isdir(d):
        return
    for fn in os.listdir(d):
        p = os.path.join(d, fn)
        try:
            if os.path.isdir(p):
                shutil.rmtree(p, ignore_errors=True)
            else:
                os.remove(p)
        except Exception:
            pass


def import_media_from_url(cfg, raw_input, on_stage=None, proc_setter=None, cancel_check=None):
    url = _extract_first_url(raw_input)
    if not url:
        return {"ok": False, "error": "没识别出有效的 http/https 视频链接"}, 400
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return {"ok": False, "error": "仅支持 http/https 视频链接"}, 400

    yt_dlp = shutil.which("yt-dlp")
    ffmpeg = shutil.which("ffmpeg")
    if not yt_dlp:
        return {"ok": False, "error": "本机未找到 yt-dlp 命令"}, 500
    if not ffmpeg:
        return {"ok": False, "error": "本机未找到 ffmpeg 命令"}, 500

    def _set_stage(text):
        if on_stage:
            try:
                on_stage(text)
            except Exception:
                pass

    job_id = datetime.datetime.now().strftime("%Y%m%d_%H%M%S_") + uuid.uuid4().hex[:6]
    job_dir = os.path.join(_get_media_import_dir(cfg), job_id)
    os.makedirs(job_dir, exist_ok=True)
    out_tmpl = os.path.join(job_dir, "video.%(ext)s")

    prefer_direct = _is_cn_direct_video_host(parsed.netloc)
    attempts = [prefer_direct, not prefer_direct]
    last_st = "ok"
    last_rc = 1
    last_out = ""
    last_err = ""
    candidates = []

    for idx, use_direct in enumerate(attempts):
        if cancel_check and cancel_check():
            shutil.rmtree(job_dir, ignore_errors=True)
            return {"ok": False, "cancelled": True, "error": "已取消提取"}, 499
        if idx == 0:
            _set_stage("正在直连下载视频..." if use_direct else "正在下载视频...")
        else:
            _clear_dir_files(job_dir)
            _set_stage("代理异常，切直连重试中..." if use_direct else "直连受阻，切系统代理重试中...")

        cmd = _build_ytdlp_cmd(yt_dlp, out_tmpl, url, direct=use_direct)
        run_env = _build_direct_env() if use_direct else None
        st, rc, out, err = _run_managed_subprocess(
            cmd,
            timeout=150,
            env=run_env,
            proc_setter=proc_setter,
            cancel_check=cancel_check,
        )
        last_st, last_rc, last_out, last_err = st, rc, out, err
        if st == "cancelled":
            shutil.rmtree(job_dir, ignore_errors=True)
            return {"ok": False, "cancelled": True, "error": "已取消提取"}, 499

        candidates = [
            os.path.join(job_dir, fn)
            for fn in os.listdir(job_dir)
            if fn.startswith("video.") and not fn.endswith((".json", ".part", ".ytdl", ".temp"))
        ]
        if st == "ok" and rc == 0 and candidates:
            break

        err_blob = (err or out or "").strip()
        if idx == 0 and (st == "timeout" or _looks_like_transport_error(err_blob)):
            continue
        break

    if last_st == "timeout" and not candidates:
        shutil.rmtree(job_dir, ignore_errors=True)
        return {"ok": False, "error": "视频下载超时，请换短一点的视频或先下到本地再导入"}, 504

    if last_rc != 0 or not candidates:
        err_tail = (last_err or last_out or "下载失败").strip().splitlines()
        msg = " | ".join(err_tail[-3:])[:260]
        shutil.rmtree(job_dir, ignore_errors=True)
        low = msg.lower()
        if "fresh cookies" in low or "login" in low or "sign in" in low or "403" in low or "captcha" in low:
            return {"ok": False, "error": f"该平台当前需要登录或风控拦截，可直接下到本地后点「导入视频.mp4」：{msg}"}, 422
        return {"ok": False, "error": f"下载失败：{msg}"}, 422

    src_video = sorted(candidates, key=lambda p: os.path.getsize(p), reverse=True)[0]
    title = ""
    info_path = os.path.join(job_dir, "video.info.json")
    if os.path.exists(info_path):
        try:
            with open(info_path, "r", encoding="utf-8") as f:
                info = json.load(f)
            title = (info.get("title") or "").strip()
        except Exception:
            pass
        try:
            os.remove(info_path)
        except Exception:
            pass
    if not title:
        title = parsed.netloc + "_video"

    safe_base = sanitize_filename(title, 60)
    src_ext = os.path.splitext(src_video)[1].lower()
    video_path = os.path.join(job_dir, f"{safe_base}.mp4")
    warnings = []
    if src_ext == ".mp4":
        if os.path.abspath(src_video) != os.path.abspath(video_path):
            os.replace(src_video, video_path)
    else:
        _set_stage("正在转封装为 mp4...")
        st_c, rc_c, _, _ = _run_managed_subprocess(
            [ffmpeg, "-y", "-hide_banner", "-loglevel", "error", "-i", src_video, "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-c:a", "aac", "-movflags", "+faststart", video_path],
            timeout=180,
            proc_setter=proc_setter,
            cancel_check=cancel_check,
        )
        if st_c == "cancelled":
            shutil.rmtree(job_dir, ignore_errors=True)
            return {"ok": False, "cancelled": True, "error": "已取消提取"}, 499
        if st_c == "ok" and rc_c == 0 and os.path.exists(video_path):
            try:
                os.remove(src_video)
            except Exception:
                pass
        else:
            fallback_path = os.path.join(job_dir, f"{safe_base}{src_ext or '.mp4'}")
            if os.path.abspath(src_video) != os.path.abspath(fallback_path):
                os.replace(src_video, fallback_path)
            video_path = fallback_path
            warnings.append("未能转封装为 mp4，保留原视频格式")

    _set_stage("正在抽取音频.mp3...")
    audio_path = os.path.join(job_dir, f"{safe_base}.mp3")
    ok_aud, err_aud = _extract_audio_mp3(
        ffmpeg, video_path, audio_path, proc_setter=proc_setter, cancel_check=cancel_check
    )
    if cancel_check and cancel_check():
        shutil.rmtree(job_dir, ignore_errors=True)
        return {"ok": False, "cancelled": True, "error": "已取消提取"}, 499
    if not ok_aud:
        audio_path = ""
        warnings.append(f"该视频可能无音轨或抽音失败：{err_aud}")

    pub = _register_media_job(cfg, job_id, job_dir, title, "url", url, video_path, audio_path, warnings)
    return {"ok": True, "item": pub}, 200


def _serialize_media_task(task):
    if not task:
        return {"status": "idle"}
    now_m = time.monotonic()
    end_m = task.get("finished_mono") or now_m
    elapsed = max(0.0, round(end_m - float(task.get("started_mono") or now_m), 1))
    return {
        "task_id": task.get("task_id"),
        "status": task.get("status") or "idle",
        "stage": task.get("stage") or "",
        "url": task.get("url") or "",
        "elapsed_sec": elapsed,
        "started_at": task.get("started_at") or "",
        "finished_at": task.get("finished_at") or "",
        "item": task.get("item"),
        "error": task.get("error") or "",
    }


def get_media_task_snapshot():
    with MEDIA_TASK_LOCK:
        return {"ok": True, "task": _serialize_media_task(MEDIA_ACTIVE_TASK)}


def cancel_media_url_task():
    proc_to_kill = None
    with MEDIA_TASK_LOCK:
        task = MEDIA_ACTIVE_TASK
        if not task or task.get("status") != "running":
            return {"ok": True, "cancelled": False, "task": _serialize_media_task(task)}, 200
        task["cancel_requested"] = True
        task["stage"] = "正在取消..."
        proc_to_kill = task.get("proc")
    if proc_to_kill is not None:
        _kill_process_tree(proc_to_kill)
    with MEDIA_TASK_LOCK:
        task = MEDIA_ACTIVE_TASK
        if task and task.get("cancel_requested") and task.get("status") == "running":
            task["status"] = "cancelled"
            task["stage"] = "已取消提取"
            task["error"] = "已取消提取"
            task["finished_mono"] = time.monotonic()
            task["finished_at"] = datetime.datetime.now().strftime("%Y/%m/%d %H:%M:%S")
        return {"ok": True, "cancelled": True, "task": _serialize_media_task(task)}, 200


def start_media_url_task(cfg, raw_input):
    global MEDIA_ACTIVE_TASK
    url = _extract_first_url(raw_input)
    if not url:
        return {"ok": False, "error": "没识别出有效的 http/https 视频链接"}, 400
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return {"ok": False, "error": "仅支持 http/https 视频链接"}, 400
    if not shutil.which("yt-dlp"):
        return {"ok": False, "error": "本机未找到 yt-dlp 命令"}, 500
    if not shutil.which("ffmpeg"):
        return {"ok": False, "error": "本机未找到 ffmpeg 命令"}, 500

    with MEDIA_TASK_LOCK:
        if MEDIA_ACTIVE_TASK and MEDIA_ACTIVE_TASK.get("status") == "running":
            return {
                "ok": True,
                "already_running": True,
                "task": _serialize_media_task(MEDIA_ACTIVE_TASK),
            }, 202
        task_id = "mt_" + datetime.datetime.now().strftime("%H%M%S_") + uuid.uuid4().hex[:6]
        task = {
            "task_id": task_id,
            "status": "running",
            "stage": "准备连接视频地址...",
            "url": url,
            "started_mono": time.monotonic(),
            "finished_mono": None,
            "started_at": datetime.datetime.now().strftime("%Y/%m/%d %H:%M:%S"),
            "finished_at": "",
            "item": None,
            "error": "",
            "proc": None,
            "cancel_requested": False,
        }
        MEDIA_ACTIVE_TASK = task
        snap = _serialize_media_task(task)

    def _worker():
        def _on_stage(msg):
            with MEDIA_TASK_LOCK:
                if MEDIA_ACTIVE_TASK is task and task.get("status") == "running":
                    task["stage"] = msg

        def _set_proc(p):
            with MEDIA_TASK_LOCK:
                task["proc"] = p

        def _is_cancelled():
            with MEDIA_TASK_LOCK:
                return bool(task.get("cancel_requested"))

        try:
            res, _code = import_media_from_url(
                cfg,
                url,
                on_stage=_on_stage,
                proc_setter=_set_proc,
                cancel_check=_is_cancelled,
            )
            with MEDIA_TASK_LOCK:
                task["proc"] = None
                task["finished_mono"] = time.monotonic()
                task["finished_at"] = datetime.datetime.now().strftime("%Y/%m/%d %H:%M:%S")
                if task.get("cancel_requested") or res.get("cancelled"):
                    task["status"] = "cancelled"
                    task["stage"] = "已取消提取"
                    task["error"] = "已取消提取"
                elif res.get("ok"):
                    task["status"] = "done"
                    task["stage"] = "提取完成"
                    task["item"] = res.get("item")
                    task["error"] = ""
                else:
                    task["status"] = "error"
                    task["stage"] = "提取失败"
                    task["error"] = res.get("error") or "视频下载提取失败"
        except Exception as e:
            with MEDIA_TASK_LOCK:
                task["proc"] = None
                task["finished_mono"] = time.monotonic()
                task["finished_at"] = datetime.datetime.now().strftime("%Y/%m/%d %H:%M:%S")
                if task.get("cancel_requested"):
                    task["status"] = "cancelled"
                    task["stage"] = "已取消提取"
                    task["error"] = "已取消提取"
                else:
                    task["status"] = "error"
                    task["stage"] = "提取失败"
                    task["error"] = f"下载异常：{e}"

    threading.Thread(target=_worker, daemon=True).start()
    return {"ok": True, "already_running": False, "task": snap}, 202


def pick_and_import_local_media(cfg):
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return {"ok": False, "error": "本机未找到 ffmpeg 命令"}, 500

    # Run tkinter filedialog in a dedicated short-lived subprocess writing to a UTF-8 temp file
    # (100% reliable under both python.exe and pythonw.exe without main-thread GUI deadlocks).
    import tempfile
    fd, out_txt = tempfile.mkstemp(prefix="hajimi_pick_", suffix=".txt")
    os.close(fd)
    picker_code = (
        "import sys, tkinter as tk\n"
        "from tkinter import filedialog\n"
        "root = tk.Tk()\n"
        "root.withdraw()\n"
        "root.attributes('-topmost', True)\n"
        "root.focus_force()\n"
        "path = filedialog.askopenfilename("
        "title='选择要导入到 Gemini 聊天的视频文件', "
        "filetypes=[('视频文件', '*.mp4 *.mov *.mkv *.webm *.avi'), ('所有文件', '*.*')])\n"
        "with open(sys.argv[1], 'w', encoding='utf-8') as f:\n"
        "    f.write(path or '')\n"
        "root.destroy()\n"
    )
    py_exe = sys.executable
    if os.path.basename(py_exe).lower() == "pythonw.exe":
        cand = os.path.join(os.path.dirname(py_exe), "python.exe")
        if os.path.exists(cand):
            py_exe = cand
    try:
        subprocess.run(
            [py_exe, "-c", picker_code, out_txt],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=180,
            creationflags=NO_WINDOW_FLAGS,
        )
        with open(out_txt, "r", encoding="utf-8") as f:
            picked = f.read().strip()
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": "文件选择超时"}, 408
    finally:
        try:
            os.remove(out_txt)
        except Exception:
            pass
    if not picked:
        return {"ok": True, "cancelled": True, "item": None}, 200
    if not os.path.isfile(picked):
        return {"ok": False, "error": f"找不到所选文件：{picked}"}, 404

    job_id = datetime.datetime.now().strftime("%Y%m%d_%H%M%S_") + uuid.uuid4().hex[:6]
    job_dir = os.path.join(_get_media_import_dir(cfg), job_id)
    os.makedirs(job_dir, exist_ok=True)
    base_name = os.path.splitext(os.path.basename(picked))[0]
    safe_base = sanitize_filename(base_name, 60)
    ext = os.path.splitext(picked)[1].lower()
    warnings = []

    video_path = os.path.join(job_dir, f"{safe_base}.mp4")
    if ext == ".mp4":
        shutil.copy2(picked, video_path)
    else:
        conv = subprocess.run(
            [ffmpeg, "-y", "-hide_banner", "-loglevel", "error", "-i", picked, "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-c:a", "aac", "-movflags", "+faststart", video_path],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=180,
            creationflags=NO_WINDOW_FLAGS,
        )
        if conv.returncode != 0 or not os.path.exists(video_path):
            video_path = os.path.join(job_dir, f"{safe_base}{ext or '.mp4'}")
            shutil.copy2(picked, video_path)
            warnings.append(f"原格式 {ext} 未转码成功，已直接拷入")

    audio_path = os.path.join(job_dir, f"{safe_base}.mp3")
    ok_aud, err_aud = _extract_audio_mp3(ffmpeg, video_path, audio_path)
    if not ok_aud:
        audio_path = ""
        warnings.append(f"该视频可能无音轨或抽音失败：{err_aud}")

    pub = _register_media_job(cfg, job_id, job_dir, base_name, "local", picked, video_path, audio_path, warnings)
    return {"ok": True, "cancelled": False, "item": pub}, 200


def reveal_media_in_explorer(cfg, job_id, kind):
    if kind not in ("video", "audio"):
        return {"ok": False, "error": "invalid_kind"}, 400
    base_real = os.path.realpath(_get_media_import_dir(cfg))
    with MEDIA_LOCK:
        idx_data = _load_media_index(cfg)
        target_id = (job_id or "").strip() or idx_data.get("latest_id")
        found = next((it for it in reversed(idx_data.get("items") or []) if it.get("id") == target_id), None)
    entry = (found or {}).get(kind)
    fpath = (entry or {}).get("path") or ""
    if not fpath or not os.path.isfile(fpath) or not os.path.realpath(fpath).startswith(base_real + os.sep):
        return {"ok": False, "error": "找不到本地缓存文件（可能已被清理）"}, 404
    norm = os.path.normpath(fpath)
    try:
        if os.name == "nt":
            # Pass raw command line directly to CreateProcessW so /select,"<path>" preserves Unicode & spaces
            subprocess.Popen(f'explorer.exe /select,"{norm}"')
        elif sys.platform == "darwin":
            subprocess.Popen(["open", "-R", norm])
        else:
            subprocess.Popen(["xdg-open", os.path.dirname(norm)])
    except Exception as e:
        return {"ok": False, "error": f"打开资源管理器失败：{e}"}, 500
    return {"ok": True, "path": norm, "dir": os.path.dirname(norm)}, 200


class BridgeHandler(http.server.BaseHTTPRequestHandler):
    def _send_json(self, obj, code=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        return json.loads(raw or "{}")

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            cfg = load_config()
            base_url, api_key, model = get_llm_credentials(cfg)
            mem0_ok = check_mem0_online(cfg.get("mem0_url") or "http://127.0.0.1:8766")
            pending_cnt = len(load_pending_mem0())
            # Auto-flush offline queue asynchronously if Mem0 just came online
            if mem0_ok and pending_cnt > 0 and cfg.get("sync_mem0", True):
                threading.Thread(target=_flush_pending_mem0_bg, args=(cfg,), daemon=True).start()
            self._send_json({
                "ok": True,
                "version": BRIDGE_VERSION,
                "model": model,
                "llm_ready": bool(api_key),
                "llm_status": get_llm_health_summary(cfg),
                "compress_status": get_compress_status(cfg),
                "recent_synced": get_recent_synced_chats(limit=4),
                "mem0_online": mem0_ok,
                "pending_mem0": pending_cnt,
                "presets": {
                    "c_diary": DEFAULT_CONFIG["diary_path"],
                    "master_diary": DEFAULT_CONFIG["memory_master_path"],
                },
                "config": cfg,
            })
        elif parsed.path == "/api/recent_memory":
            self._send_json({"ok": True, "items": get_recent_synced_chats(limit=8)})
        elif parsed.path == "/api/compress/status":
            cfg = load_config()
            self._send_json({"ok": True, "compress": get_compress_status(cfg)})
        elif parsed.path == "/api/config":
            self._send_json({"ok": True, "config": load_config()})
        elif parsed.path == "/api/hotbrain":
            qs = urllib.parse.parse_qs(parsed.query)
            q = (qs.get("q") or [""])[0]
            plat = (qs.get("platform") or [""])[0]
            mode = (qs.get("mode") or ["auto"])[0]
            cfg = load_config()
            self._send_json(build_hotbrain_package(cfg, extra_query=q, platform=plat, mode=mode))
        elif parsed.path == "/api/live_transcript":
            qs = urllib.parse.parse_qs(parsed.query)
            src = (qs.get("source") or ["c_end"])[0].strip().lower()
            days = max(1, min(14, int((qs.get("days") or ["2"])[0])))
            cfg = load_config()
            if src == "antigravity":
                sync_antigravity_live_transcript(cfg, lookback_hours=days * 24)
            live_dir = _get_live_dir(cfg)
            suffix = "_antigravity.md" if src == "antigravity" else "_c_end.md"
            files_out = []
            for d_off in range(days):
                ds = (datetime.datetime.now() - datetime.timedelta(days=d_off)).strftime("%Y-%m-%d")
                fp = os.path.join(live_dir, f"{ds}{suffix}")
                if os.path.exists(fp):
                    files_out.append({
                        "date": ds,
                        "path": fp,
                        "size_kb": round(os.path.getsize(fp) / 1024.0, 2),
                    })
            self._send_json({"ok": True, "source": src, "live_dir": live_dir, "files": files_out})
        elif parsed.path == "/api/sync_agy":
            cfg = load_config()
            self._send_json(sync_antigravity_live_transcript(cfg, lookback_hours=48))
        elif parsed.path == "/api/media/latest":
            cfg = load_config()
            with MEDIA_LOCK:
                idx_data = _load_media_index(cfg)
                latest_id = idx_data.get("latest_id")
                found = next((it for it in reversed(idx_data.get("items") or []) if it.get("id") == latest_id), None)
            self._send_json({"ok": True, "item": _public_media_item(found)})
        elif parsed.path == "/api/media/task":
            self._send_json(get_media_task_snapshot())
        elif parsed.path.startswith("/api/media/file/"):
            parts = parsed.path[len("/api/media/file/"):].split("/")
            if len(parts) != 2 or parts[1] not in ("video", "audio"):
                self._send_json({"ok": False, "error": "bad_media_path"}, 400)
                return
            job_id, kind = parts[0], parts[1]
            cfg = load_config()
            base_real = os.path.realpath(_get_media_import_dir(cfg))
            with MEDIA_LOCK:
                idx_data = _load_media_index(cfg)
                found = next((it for it in (idx_data.get("items") or []) if it.get("id") == job_id), None)
            entry = (found or {}).get(kind)
            fpath = (entry or {}).get("path") or ""
            if not fpath or not os.path.isfile(fpath) or not os.path.realpath(fpath).startswith(base_real + os.sep):
                self._send_json({"ok": False, "error": "media_not_found"}, 404)
                return
            fsize = os.path.getsize(fpath)
            mime = entry.get("mime") or ("video/mp4" if kind == "video" else "audio/mpeg")
            fname_enc = urllib.parse.quote(entry.get("filename") or f"{kind}.bin")
            range_hdr = self.headers.get("Range")
            if range_hdr and range_hdr.startswith("bytes="):
                try:
                    spec = range_hdr[len("bytes="):].split(",")[0].strip()
                    s_part, e_part = spec.split("-", 1)
                    if s_part == "":
                        length = int(e_part)
                        start = max(0, fsize - length)
                        end = fsize - 1
                    else:
                        start = int(s_part)
                        end = int(e_part) if e_part else fsize - 1
                    end = min(end, fsize - 1)
                    if start < 0 or start > end or start >= fsize:
                        self.send_response(416)
                        self.send_header("Content-Range", f"bytes */{fsize}")
                        self.send_header("Access-Control-Allow-Origin", "*")
                        self.end_headers()
                        return
                    chunk_len = end - start + 1
                    self.send_response(206)
                    self.send_header("Content-Type", mime)
                    self.send_header("Accept-Ranges", "bytes")
                    self.send_header("Content-Range", f"bytes {start}-{end}/{fsize}")
                    self.send_header("Content-Length", str(chunk_len))
                    self.send_header("Content-Disposition", f"inline; filename*=UTF-8''{fname_enc}")
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    with open(fpath, "rb") as fp:
                        fp.seek(start)
                        rem = chunk_len
                        while rem > 0:
                            buf = fp.read(min(256 * 1024, rem))
                            if not buf:
                                break
                            self.wfile.write(buf)
                            rem -= len(buf)
                    return
                except Exception:
                    pass
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(fsize))
            self.send_header("Content-Disposition", f"inline; filename*=UTF-8''{fname_enc}")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            with open(fpath, "rb") as fp:
                shutil.copyfileobj(fp, self.wfile, length=256 * 1024)
        else:
            self._send_json({"ok": False, "error": "not_found"}, 404)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            body = self._read_json()
        except Exception as e:
            self._send_json({"ok": False, "error": f"bad_json: {e}"}, 400)
            return

        if parsed.path == "/api/config":
            cfg = save_config(body)
            self._send_json({"ok": True, "config": cfg, "llm_status": get_llm_health_summary(cfg), "compress_status": get_compress_status(cfg)})
            return

        if parsed.path == "/api/compress/run":
            cfg = load_config()
            res, code = run_memory_compression(cfg, force=bool(body.get("force")), reason="api")
            self._send_json(res, code)
            return

        if parsed.path == "/api/llm/models":
            cfg = load_config()
            res, code = fetch_provider_models(
                cfg,
                body.get("base_url") or "",
                body.get("api_key") or "",
                use_env=bool(body.get("use_env")),
            )
            self._send_json(res, code)
            return

        if parsed.path == "/api/llm/test":
            cfg = load_config()
            res, code = test_provider_connection(
                cfg,
                body.get("base_url") or "",
                body.get("api_key") or "",
                body.get("model") or "",
                name=body.get("name") or "",
                use_env=bool(body.get("use_env")),
            )
            self._send_json(res, code)
            return

        if parsed.path == "/api/media/import_url":
            cfg = load_config()
            res, code = import_media_from_url(cfg, body.get("url") or "")
            self._send_json(res, code)
            return

        if parsed.path == "/api/media/import_url_async":
            cfg = load_config()
            res, code = start_media_url_task(cfg, body.get("url") or "")
            self._send_json(res, code)
            return

        if parsed.path == "/api/media/task/cancel":
            res, code = cancel_media_url_task()
            self._send_json(res, code)
            return

        if parsed.path == "/api/media/pick_local":
            cfg = load_config()
            res, code = pick_and_import_local_media(cfg)
            self._send_json(res, code)
            return

        if parsed.path == "/api/media/reveal":
            cfg = load_config()
            res, code = reveal_media_in_explorer(cfg, body.get("id") or "", (body.get("kind") or "").strip().lower())
            self._send_json(res, code)
            return

        if parsed.path == "/api/media/clear":
            cfg = load_config()
            with MEDIA_LOCK:
                idx_data = _load_media_index(cfg)
                idx_data["latest_id"] = None
                _save_media_index(cfg, idx_data)
            self._send_json({"ok": True})
            return

        if parsed.path == "/api/hotbrain":
            cfg = load_config()
            override_cfg = body.get("override_config") or {}
            if isinstance(override_cfg, dict):
                cfg.update({k: v for k, v in override_cfg.items() if k in DEFAULT_CONFIG})
            q = (body.get("query") or "").strip()
            self._send_json(build_hotbrain_package(cfg, extra_query=q))
            return

        if parsed.path == "/api/recall":
            cfg = load_config()
            override_cfg = body.get("override_config") or {}
            if isinstance(override_cfg, dict):
                cfg.update({k: v for k, v in override_cfg.items() if k in DEFAULT_CONFIG})
            q = (body.get("query") or "").strip()
            limit = int(body.get("limit") or 6)
            if not q:
                self._send_json({"ok": False, "error": "请输入要捞的关键词或先在输入框打一句话"}, 400)
                return
            stars, src = query_mem0_stars(cfg, query=q, limit=limit)
            snippet = ""
            if stars:
                lines = [f"【相关历史记忆参考（关键词：{q} · 来源：{src}）】"]
                for i, s in enumerate(stars, 1):
                    lines.append(f"{i}. {s['text']}")
                lines.append("【以上仅供自然衔接记忆，无需复述】\n")
                snippet = "\n".join(lines)
            self._send_json({
                "ok": True,
                "query": q,
                "source": src,
                "count": len(stars),
                "stars": stars,
                "snippet": snippet,
            })
            return

        if parsed.path == "/api/check_status":
            platform = (body.get("platform") or "web").strip().lower()
            chat_id = (body.get("chat_id") or "default").strip()
            messages = body.get("messages") or []
            chat_key = f"{platform}:{chat_id}"
            with STATE_LOCK:
                st = load_state()
                diff = diff_messages(chat_key, messages, st)
            img_count = sum(len(m.get("images") or []) for m in diff["delta"])
            self._send_json({
                "ok": True,
                "chat_key": chat_key,
                "total": diff["total"],
                "already_synced": diff["already_synced"],
                "new_count": diff["new_count"],
                "edited_count": diff["edited_count"],
                "new_image_count": img_count,
                "prev_sync_count": diff["prev_sync_count"],
            })
            return

        if parsed.path == "/api/pack":
            platform = (body.get("platform") or "web").strip().lower()
            chat_id = (body.get("chat_id") or "default").strip()
            title = (body.get("title") or "").strip()
            url = (body.get("url") or "").strip()
            messages = body.get("messages") or []
            # Optional per-request overrides (used for isolated sandbox testing too)
            override_cfg = body.get("override_config") or {}

            if not messages:
                self._send_json({"ok": False, "error": "页面里没有抓到任何对话内容"}, 400)
                return

            chat_key = f"{platform}:{chat_id}"
            now_str = datetime.datetime.now().strftime("%Y/%m/%d %H:%M")

            with STATE_LOCK:
                cfg = load_config()
                if isinstance(override_cfg, dict):
                    cfg.update({k: v for k, v in override_cfg.items() if k in DEFAULT_CONFIG})
                state = load_state()
                diff = diff_messages(chat_key, messages, state)

                if diff["new_count"] == 0 and diff["edited_count"] == 0:
                    self._send_json({
                        "ok": True,
                        "status": "up_to_date",
                        "chat_key": chat_key,
                        "total": diff["total"],
                        "already_synced": diff["already_synced"],
                        "new_count": 0,
                        "edited_count": 0,
                        "archive_path": diff["prev_archive_path"],
                        "message": f"这 {diff['total']} 句以前全都存过啦，0 重复跳过！",
                    })
                    return

                # 1. Save multimodal images locally
                inbox_dir = cfg.get("inbox_dir") or DEFAULT_CONFIG["inbox_dir"]
                saved_paths, data_uris_for_llm = save_multimodal_images(
                    inbox_dir, platform, chat_id, diff["delta"]
                )

                # 2. Write or append standard cross-Agent Markdown archive + verbatim timestamped C-end live log
                archive_path, md_chunk, sync_num = write_or_append_archive_md(
                    inbox_dir, platform, chat_id, title, url, now_str, diff
                )
                live_res = append_c_end_live_transcript(cfg, platform, chat_id, title, now_str, diff)

                # Persist sync state immediately after durable .md archive write
                state["chats"][chat_key] = {
                    "platform": platform,
                    "chat_id": chat_id,
                    "title": title,
                    "archive_path": archive_path,
                    "hashes": diff["all_hashes"],
                    "sync_count": sync_num,
                    "last_synced_at": now_str,
                }
                save_state(state)

            # 3. Call gpt-6-luna outside lock (on rapid 1-msg auto-sync, still save verbatim .md immediately,
            #    and throttle LLM summary unless >=2 new turns OR >=60s since last auto summary OR manual pack)
            is_auto = bool(body.get("auto"))
            should_summarize = True
            if is_auto and diff["new_count"] < 2 and diff["edited_count"] == 0:
                last_sum_ts = float(globals().get("_LAST_AUTO_SUM_TS", 0.0))
                if (datetime.datetime.now().timestamp() - last_sum_ts) < 60.0:
                    should_summarize = False

            if should_summarize:
                summary, llm_status = call_gpt_luna_summary(
                    cfg, platform, title, now_str, diff["delta"], data_uris_for_llm, archive_path
                )
                if is_auto:
                    globals()["_LAST_AUTO_SUM_TS"] = datetime.datetime.now().timestamp()
                if summary is None:
                    summary = build_fallback_summary(platform, title, diff["delta"], saved_paths)

                # 4. Safely write into user-bound diary file (with automatic backup!)
                with STATE_LOCK:
                    diary_res = append_to_bound_diary(
                        cfg, platform, now_str, summary, diff, archive_path, saved_paths
                    )

                # 5. Sync distilled facts into Mem0 star-map (:8766)
                mem0_res = sync_to_mem0(cfg, platform, now_str, summary, saved_paths, archive_path)
                # 6. Auto-check compression threshold in background
                maybe_auto_compress_async(cfg, reason="post_pack")
            else:
                summary = None
                llm_status = "throttled_verbatim_saved"
                diary_res = {"ok": True, "skipped": "throttled_auto"}
                mem0_res = {"ok": True, "skipped": "throttled_auto"}

            self._send_json({
                "ok": True,
                "status": "packed",
                "chat_key": chat_key,
                "sync_num": sync_num,
                "total": diff["total"],
                "already_synced": diff["already_synced"],
                "new_count": diff["new_count"],
                "edited_count": diff["edited_count"],
                "saved_images": saved_paths,
                "archive_path": archive_path,
                "live_transcript": live_res,
                "md_chunk": md_chunk,
                "llm_status": llm_status,
                "summary": summary,
                "diary": diary_res,
                "mem0": mem0_res,
            })
            return

        self._send_json({"ok": False, "error": "not_found"}, 404)

    def log_message(self, fmt, *args):
        pass


class ThreadedBridgeServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 128


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PORT
    cfg = load_config()
    _, key, model = get_llm_credentials(cfg)
    threading.Thread(target=_agy_bg_watcher_loop, daemon=True).start()
    httpd = ThreadedBridgeServer(("127.0.0.1", port), BridgeHandler)
    print(
        f"[hajimi_c_bridge v{BRIDGE_VERSION}] http://127.0.0.1:{port} | model={model} | key={'OK' if key else 'MISSING'} | diary={cfg['diary_path']}",
        flush=True,
    )
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
