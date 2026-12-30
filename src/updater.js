import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import pkg from '../package.json';

const GITHUB_REPO = 'Liyamen/fisching-2.5D';
const UPDATE_MANIFEST_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download/update.json`;
const GITHUB_API_LATEST = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

async function fetchLatestManifest() {
  // 1. Try native CapacitorHttp (bypasses WebView CORS on GitHub Releases redirects!)
  try {
    const resp = await CapacitorHttp.get({
      url: UPDATE_MANIFEST_URL,
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (resp && resp.status >= 200 && resp.status < 300 && resp.data) {
      const data = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data;
      if (data && data.version && data.url) return data;
    }
  } catch (e) {}

  // 2. Fallback: GitHub REST API (supports CORS in WebView natively)
  try {
    const res = await fetch(GITHUB_API_LATEST, { cache: 'no-store' });
    if (!res.ok) return null;
    const rel = await res.json();
    const tag = (rel.tag_name || '').replace(/^v/i, '');
    const asset = (rel.assets || []).find(a => a.name === 'fisch-ota-bundle.zip');
    if (tag && asset && asset.browser_download_url) {
      return { version: tag, url: asset.browser_download_url };
    }
  } catch (e) {}

  return null;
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

export async function initOtaUpdater() {
  if (!Capacitor.isNativePlatform()) return;

  // Обязательно сообщаем Capgo, что текущий бандл успешно загрузился (защита от отката)
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch (e) {
    return;
  }

  if (!navigator.onLine) return;

  try {
    const manifest = await fetchLatestManifest();
    if (!manifest || !manifest.version || !manifest.url) return;

    const current = await CapacitorUpdater.current();
    const activeVersion = (current && current.bundle && current.bundle.version && current.bundle.version !== 'builtin')
      ? current.bundle.version
      : pkg.version;

    if (manifest.version === activeVersion) return;

    // Скачиваем новый бандл в фоне через нативный Android загрузчик
    const bundle = await CapacitorUpdater.download({
      url: manifest.url,
      version: manifest.version
    });

    // Планируем автоприменение при следующем перезапуске, даже если игрок закроет баннер
    try { await CapacitorUpdater.next({ id: bundle.id }); } catch (e) {}

    // И показываем баннер для мгновенного применения прямо сейчас
    showOtaBanner(manifest.version, async () => {
      try {
        await CapacitorUpdater.set(bundle);
      } catch (err) {
        const b = document.getElementById('ota-banner');
        if (b) b.classList.add('hidden');
      }
    });
  } catch (e) {
    // Нет интернета или сервер недоступен — спокойно работаем оффлайн
  }
}
