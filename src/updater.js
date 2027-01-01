import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import pkg from '../package.json';

const GITHUB_REPO = 'Liyamen/fisching-2.5D';
const RAW_MANIFEST_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/ota/update.json`;
const RELEASE_MANIFEST_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download/update.json`;
const GITHUB_API_LATEST = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

async function getActiveVersion() {
  try {
    const current = await CapacitorUpdater.current();
    if (
      current &&
      current.bundle &&
      current.bundle.id &&
      current.bundle.id !== 'builtin' &&
      current.bundle.version &&
      current.bundle.version !== 'builtin'
    ) {
      return current.bundle.version;
    }
  } catch (e) {}
  return pkg.version;
}

async function fetchLatestManifest() {
  const errors = [];
  const bust = `?t=${Date.now()}`;

  // 1. Direct raw.githubusercontent.com ota branch (HTTP 200 OK, zero redirects, instant CDN)
  try {
    const resp = await CapacitorHttp.get({
      url: RAW_MANIFEST_URL + bust,
      headers: { 'Cache-Control': 'no-cache', 'User-Agent': 'Fisch25D-App' }
    });
    if (resp && resp.status >= 200 && resp.status < 300 && resp.data) {
      const data = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data;
      if (data && data.version && data.url) {
        return { manifest: data, error: null };
      }
    } else {
      errors.push(`ota HTTP ${resp ? resp.status : '?'}`);
    }
  } catch (e) {
    errors.push(`ota: ${e && e.message ? e.message : 'err'}`);
  }

  // 2. Fallback: GitHub Releases latest update.json
  try {
    const resp = await CapacitorHttp.get({
      url: RELEASE_MANIFEST_URL,
      headers: { 'Cache-Control': 'no-cache', 'User-Agent': 'Fisch25D-App' }
    });
    if (resp && resp.status >= 200 && resp.status < 300 && resp.data) {
      const data = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data;
      if (data && data.version && data.url) {
        return { manifest: data, error: null };
      }
    } else {
      errors.push(`rel HTTP ${resp ? resp.status : '?'}`);
    }
  } catch (e) {
    errors.push(`rel: ${e && e.message ? e.message : 'err'}`);
  }

  // 3. Fallback: GitHub REST API
  try {
    const res = await fetch(GITHUB_API_LATEST, { cache: 'no-store' });
    if (res.ok) {
      const rel = await res.json();
      const tag = (rel.tag_name || '').replace(/^v/i, '');
      const asset = (rel.assets || []).find(a => a.name === 'fisch-ota-bundle.zip');
      if (tag && asset && asset.browser_download_url) {
        return { manifest: { version: tag, url: asset.browser_download_url }, error: null };
      }
    } else {
      errors.push(`api HTTP ${res.status}`);
    }
  } catch (e) {
    errors.push(`api: ${e && e.message ? e.message : 'err'}`);
  }

  return { manifest: null, error: errors.slice(0, 2).join(' | ') || 'Нет ответа от GitHub' };
}

function showOtaBanner(version, onApply) {
  let banner = document.getElementById('ota-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'ota-banner';
    banner.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 z-50 ink-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-2xl max-w-[92vw]';
    banner.innerHTML = `
      <span id="ota-text" class="text-xs sm:text-sm font-black text-emerald-300 whitespace-nowrap"></span>
      <button id="ota-apply-btn" class="ink-btn bg-emerald-400 text-slate-950 font-black text-xs px-3 py-1.5 rounded-xl shrink-0">Обновить</button>
      <button id="ota-dismiss-btn" class="ink-btn bg-slate-800 text-slate-300 font-black text-xs px-2 py-1.5 rounded-xl shrink-0">✕</button>
    `;
    document.body.appendChild(banner);
  }
  const textEl = document.getElementById('ota-text');
  const applyBtn = document.getElementById('ota-apply-btn');
  const dismissBtn = document.getElementById('ota-dismiss-btn');
  textEl.textContent = `Обновление v${version} готово!`;
  banner.classList.remove('hidden');

  applyBtn.onclick = async () => {
    applyBtn.disabled = true;
    applyBtn.textContent = 'Перезапуск...';
    await onApply();
  };
  dismissBtn.onclick = () => banner.classList.add('hidden');
}

async function runOtaCheck(onStatus = null, applyImmediately = false) {
  const report = (msg, isErr = false) => {
    if (typeof onStatus === 'function') onStatus(msg, isErr);
  };

  if (!Capacitor.isNativePlatform()) {
    report(`Веб-версия v${pkg.version} (OTA работает в Android APK)`, false);
    return;
  }
  if (!navigator.onLine) {
    report('Нет подключения к интернету', true);
    return;
  }

  report('Проверка GitHub...', false);
  const activeVersion = await getActiveVersion();
  window.__FISCH_APP_VERSION = activeVersion;
  const verEl = document.getElementById('settings-app-version');
  if (verEl) verEl.textContent = 'v' + activeVersion;

  const { manifest, error } = await fetchLatestManifest();
  if (!manifest) {
    report(`Не найдено: ${error}`, true);
    return;
  }

  if (manifest.version === activeVersion) {
    report(`У тебя последняя версия (v${activeVersion})`, false);
    return;
  }

  report(`Найдена v${manifest.version} — скачивание...`, false);
  let dlListener = null;
  try {
    dlListener = await CapacitorUpdater.addListener('download', (info) => {
      if (info && typeof info.percent === 'number') {
        report(`Скачивание v${manifest.version}: ${info.percent}%`, false);
      }
    });
  } catch (e) {}

  let dlUrl = manifest.url;
  if (dlUrl.includes('/releases/latest/download/')) {
    dlUrl = dlUrl.replace('/releases/latest/download/', `/releases/download/v${manifest.version}/`);
  }

  try {
    const bundle = await CapacitorUpdater.download({
      url: dlUrl,
      version: manifest.version
    });
    if (dlListener && dlListener.remove) { try { await dlListener.remove(); } catch (e) {} }
    try { await CapacitorUpdater.next({ id: bundle.id }); } catch (e) {}

    if (applyImmediately) {
      report(`Готово! Перезапуск на v${manifest.version}...`, false);
      await CapacitorUpdater.set({ id: bundle.id });
    } else {
      report(`v${manifest.version} скачана и готова к установке`, false);
      showOtaBanner(manifest.version, async () => {
        try {
          await CapacitorUpdater.set({ id: bundle.id });
        } catch (err) {
          const b = document.getElementById('ota-banner');
          if (b) b.classList.add('hidden');
        }
      });
    }
  } catch (e) {
    if (dlListener && dlListener.remove) { try { await dlListener.remove(); } catch (e) {} }
    let extra = '';
    try {
      const probe = await CapacitorHttp.request({ method: 'HEAD', url: dlUrl });
      extra = ` [HEAD ${probe.status}]`;
    } catch (pe) {}
    const msg = e && e.message ? e.message : String(e || 'download failed');
    report(`Ошибка v${manifest.version}: ${msg}${extra}`, true);
  }
}

export async function initOtaUpdater() {
  window.__FISCH_APP_VERSION = pkg.version;
  window.__checkOtaUpdates = (onStatus) => runOtaCheck(onStatus, true);

  if (!Capacitor.isNativePlatform()) return;

  try {
    await CapacitorUpdater.notifyAppReady();
  } catch (e) {
    return;
  }

  const activeVersion = await getActiveVersion();
  window.__FISCH_APP_VERSION = activeVersion;
  const verEl = document.getElementById('settings-app-version');
  if (verEl) verEl.textContent = 'v' + activeVersion;

  if (!navigator.onLine) return;
  await runOtaCheck(null, false);
}
