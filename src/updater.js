import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import pkg from '../package.json';

// Укажи свой GitHub-репозиторий, чтобы игра сама подтягивала обновления без переустановки APK:
// Например: 'https://github.com/YOUR_USER/fisch-25d/releases/latest/download/update.json'
const UPDATE_MANIFEST_URL = 'const UPDATE_MANIFEST_URL = 'https://github.com/Liyamen/fisching-2.5D/releases/latest/download/update.json';
';
';

export async function initOtaUpdater() {
  if (!Capacitor.isNativePlatform()) return;

  // Обязательно сообщаем Capgo, что текущий бандл успешно загрузился (защита от отката)
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch (e) {
    return;
  }

  if (!UPDATE_MANIFEST_URL || !navigator.onLine) return;

  try {
    const res = await fetch(UPDATE_MANIFEST_URL, { cache: 'no-store' });
    if (!res.ok) return;
    const manifest = await res.json();
    if (!manifest || !manifest.version || !manifest.url) return;

    const current = await CapacitorUpdater.current();
    const activeVersion = (current && current.bundle && current.bundle.version && current.bundle.version !== 'builtin')
      ? current.bundle.version
      : pkg.version;

    if (manifest.version === activeVersion) return;

    // Скачиваем новый бандл в фоне (~300-500 КБ)
    const bundle = await CapacitorUpdater.download({
      url: manifest.url,
      version: manifest.version
    });

    // Показываем баннер игроку для мгновенного применения
    const banner = document.getElementById('ota-banner');
    const textEl = document.getElementById('ota-text');
    const applyBtn = document.getElementById('ota-apply-btn');
    const dismissBtn = document.getElementById('ota-dismiss-btn');
    if (!banner || !applyBtn) return;

    textEl.textContent = `🔄 Обновление v${manifest.version} готово!`;
    banner.classList.remove('hidden');

    applyBtn.onclick = async () => {
      applyBtn.disabled = true;
      applyBtn.textContent = 'Перезапуск...';
      try {
        await CapacitorUpdater.set(bundle);
      } catch (err) {
        banner.classList.add('hidden');
      }
    };
    dismissBtn.onclick = () => banner.classList.add('hidden');
  } catch (e) {
    // Нет интернета или сервер недоступен — спокойно работаем оффлайн
  }
}
