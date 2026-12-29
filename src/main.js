import './styles.css';
import * as THREE from 'three';
import { initOtaUpdater } from './updater.js';

const IS_MOBILE = (window.innerWidth < 860) || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  function haptic(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }

  // =========================================================================
  // 1. GAME DATA: RARITIES, MUTATIONS, LOCATIONS, 20 FISH SPECIES, 5 RODS
  // =========================================================================
  const RARITIES = {
    common:    { id: 'common',    name: 'Обычная',     color: '#94a3b8', bg: '#334155', text: '#f1f5f9', weight: 46, progressPenalty: 0,    resilienceBase: 0.25 },
    uncommon:  { id: 'uncommon',  name: 'Необычная',   color: '#34d399', bg: '#065f46', text: '#d1fae5', weight: 27, progressPenalty: 0.08, resilienceBase: 0.38 },
    rare:      { id: 'rare',      name: 'Редкая',      color: '#38bdf8', bg: '#075985', text: '#e0f2fe', weight: 15, progressPenalty: 0.18, resilienceBase: 0.52 },
    epic:      { id: 'epic',      name: 'Эпическая',   color: '#c084fc', bg: '#581c87', text: '#f3e8ff', weight: 7.5,progressPenalty: 0.30, resilienceBase: 0.66 },
    legendary: { id: 'legendary', name: 'Легендарная', color: '#fbbf24', bg: '#78350f', text: '#fef3c7', weight: 3.3,progressPenalty: 0.42, resilienceBase: 0.80 },
    mythic:    { id: 'mythic',    name: 'Мифическая',  color: '#fb7185', bg: '#881337', text: '#ffe4e6', weight: 1.2,progressPenalty: 0.55, resilienceBase: 0.94 }
  };

  const MUTATIONS = {
    normal:  { id: 'normal',  name: 'Обычная',   mult: 1.0, badgeBg: '#334155', badgeText: '#cbd5e1', weight: 72 },
    shiny:   { id: 'shiny',   name: 'Сияющая',   mult: 1.8, badgeBg: '#fef08a', badgeText: '#713f12', weight: 8 },
    toxic:   { id: 'toxic',   name: 'Токсичная', mult: 2.0, badgeBg: '#84cc16', badgeText: '#1a2e05', weight: 6 },
    ghost:   { id: 'ghost',   name: 'Призрачная',mult: 2.2, badgeBg: '#67e8f9', badgeText: '#083344', weight: 5 },
    giant:   { id: 'giant',   name: 'Гигантская',mult: 2.4, badgeBg: '#fb923c', badgeText: '#431407', weight: 4 },
    golden:  { id: 'golden',  name: 'Золотая',   mult: 2.7, badgeBg: '#facc15', badgeText: '#422006', weight: 3 },
    glitch:  { id: 'glitch',  name: 'Глитч',     mult: 3.2, badgeBg: '#e879f9', badgeText: '#3b0764', weight: 1.3 },
    abyssal: { id: 'abyssal', name: 'Бездны',    mult: 3.8, badgeBg: '#6366f1', badgeText: '#eef2ff', weight: 0.7 }
  };

  const LOCATIONS = [
    {
      id: 'pier',
      name: 'Тихий пирс',
      icon: '🪵',
      desc: 'Уютная бухта с деревянным причалом и спокойной водой.',
      waterColor: 0x1b8ca6,
      waterDeep: 0x115e75,
      foamColor: 0xd8f3dc,
      groundColor: 0x4d7c4f,
      rockColor: 0x64748b,
      accentColor: 0xf59e0b
    },
    {
      id: 'reef',
      name: 'Туманный риф',
      icon: '🪸',
      desc: 'Коралловые арки, отмели и редкие тропические обитатели.',
      waterColor: 0x0ea5a4,
      waterDeep: 0x0f4c5c,
      foamColor: 0xcffafe,
      groundColor: 0xe9c46a,
      rockColor: 0x8d6e63,
      accentColor: 0xf43f5e
    },
    {
      id: 'abyss',
      name: 'Разлом Бездны',
      icon: '🌋',
      desc: 'Глубоководный базальтовый разлом с биолюминесцентными монстрами.',
      waterColor: 0x312e81,
      waterDeep: 0x1e1b4b,
      foamColor: 0x818cf8,
      groundColor: 0x27273a,
      rockColor: 0x3f3f5a,
      accentColor: 0x22d3ee
    }
  ];

  const FISH_SPECIES = [
    // --- ТИХИЙ ПИРС (6) ---
    {
      id: 'crucian', name: 'Серебряный карась', location: 'pier', rarity: 'common',
      minW: 0.4, maxW: 2.2, basePrice: 28, prefWeather: null, prefTime: null,
      desc: 'Спокойный обитатель прибрежных зарослей у старого пирса.',
      model: { shape: 'classic', tail: 'forked', len: 1.0, height: 0.52, width: 0.34, primary: '#cbd5e1', secondary: '#64748b', fin: '#94a3b8', pattern: 'scales', eyes: '#1e293b' }
    },
    {
      id: 'perch', name: 'Полосатый окунь', location: 'pier', rarity: 'common',
      minW: 0.6, maxW: 3.1, basePrice: 36, prefWeather: 'clear', prefTime: 'day',
      desc: 'Бойкий хищник с яркими тёмными полосами и колючим спинным плавником.',
      model: { shape: 'classic', tail: 'forked', len: 1.15, height: 0.55, width: 0.36, primary: '#4d7c0f', secondary: '#14532d', fin: '#ef4444', pattern: 'stripes', spines: true, eyes: '#facc15' }
    },
    {
      id: 'carp', name: 'Янтарный карп', location: 'pier', rarity: 'uncommon',
      minW: 2.0, maxW: 9.5, basePrice: 78, prefWeather: 'clear', prefTime: 'morning',
      desc: 'Усатый красавец с тёплым золотисто-оранжевым отливом.',
      model: { shape: 'classic', tail: 'fan', len: 1.35, height: 0.62, width: 0.44, primary: '#f59e0b', secondary: '#fffbeb', fin: '#fb923c', pattern: 'spots', barbels: true, eyes: '#1e293b' }
    },
    {
      id: 'pike', name: 'Речная щука', location: 'pier', rarity: 'rare',
      minW: 3.5, maxW: 16.0, basePrice: 165, prefWeather: 'rain', prefTime: null,
      desc: 'Стремительная торпеда, обожающая засады под сваями во время дождя.',
      model: { shape: 'long', tail: 'forked', len: 1.95, height: 0.42, width: 0.34, primary: '#3f6212', secondary: '#bef264', fin: '#84cc16', pattern: 'spots', eyes: '#facc15' }
    },
    {
      id: 'catfish', name: 'Старый сом-ворчун', location: 'pier', rarity: 'epic',
      minW: 12.0, maxW: 48.0, basePrice: 360, prefWeather: 'rain', prefTime: 'night',
      desc: 'Донный гигант с длинными усами, выходящий на охоту после заката.',
      model: { shape: 'long', tail: 'fan', len: 1.85, height: 0.56, width: 0.58, primary: '#334155', secondary: '#64748b', fin: '#475569', pattern: 'none', barbels: true, eyes: '#fbbf24' }
    },
    {
      id: 'moon_koi', name: 'Лунный кои', location: 'pier', rarity: 'legendary',
      minW: 4.0, maxW: 18.0, basePrice: 820, prefWeather: 'aurora', prefTime: 'night',
      desc: 'Мистический карп с жемчужной чешуёй и длинными вуалевыми плавниками.',
      model: { shape: 'classic', tail: 'ribbon', len: 1.5, height: 0.56, width: 0.4, primary: '#f8fafc', secondary: '#38bdf8', fin: '#7dd3fc', pattern: 'spots', barbels: true, glow: '#38bdf8', eyes: '#0ea5e9' }
    },

    // --- ТУМАННЫЙ РИФ (7) ---
    {
      id: 'clownfish', name: 'Коралловый клоун', location: 'reef', rarity: 'common',
      minW: 0.2, maxW: 0.9, basePrice: 44, prefWeather: 'clear', prefTime: 'day',
      desc: 'Яркий полосатый малыш, прячущийся среди тёплых рифовых арок.',
      model: { shape: 'round', tail: 'fan', len: 0.85, height: 0.58, width: 0.36, primary: '#f97316', secondary: '#ffffff', fin: '#fb923c', pattern: 'stripes', eyes: '#0f172a' }
    },
    {
      id: 'puffer', name: 'Иглобрюх-фонарик', location: 'reef', rarity: 'uncommon',
      minW: 0.8, maxW: 3.6, basePrice: 95, prefWeather: 'fog', prefTime: null,
      desc: 'Раздувается в колючий шар при малейшем намёке на опасность.',
      model: { shape: 'round', tail: 'fan', len: 0.95, height: 0.82, width: 0.78, primary: '#fde047', secondary: '#a16207', fin: '#fef08a', pattern: 'spots', spines: true, eyes: '#0f172a' }
    },
    {
      id: 'lionfish', name: 'Крылатка рифов', location: 'reef', rarity: 'rare',
      minW: 1.5, maxW: 6.5, basePrice: 210, prefWeather: 'fog', prefTime: 'sunset',
      desc: 'Роскошные веерообразные плавники скрывают острое жало.',
      model: { shape: 'classic', tail: 'spiky', len: 1.25, height: 0.68, width: 0.42, primary: '#e11d48', secondary: '#fff1f2', fin: '#fb7185', pattern: 'stripes', spines: true, eyes: '#fef08a' }
    },
    {
      id: 'manta', name: 'Нефритовый скат', location: 'reef', rarity: 'rare',
      minW: 8.0, maxW: 38.0, basePrice: 260, prefWeather: null, prefTime: 'day',
      desc: 'Парит в толще воды словно крылатый планер с длинным хвостом.',
      model: { shape: 'flat', tail: 'ribbon', len: 1.5, height: 0.24, width: 1.55, primary: '#0d9488', secondary: '#5eead4', fin: '#14b8a6', pattern: 'spots', eyes: '#0f172a' }
    },
    {
      id: 'moray', name: 'Изумрудная мурена', location: 'reef', rarity: 'epic',
      minW: 6.0, maxW: 26.0, basePrice: 440, prefWeather: 'fog', prefTime: 'night',
      desc: 'Извилистая хищница, выныривающая из туманных расщелин рифа.',
      model: { shape: 'long', tail: 'ribbon', len: 2.25, height: 0.36, width: 0.32, primary: '#10b981', secondary: '#064e3b', fin: '#34d399', pattern: 'spots', eyes: '#fde047' }
    },
    {
      id: 'reef_shark', name: 'Рифовая акула', location: 'reef', rarity: 'legendary',
      minW: 25.0, maxW: 115.0, basePrice: 1050, prefWeather: 'storm', prefTime: null,
      desc: 'Гроза коралловой лагуны с характерным серповидным плавником.',
      model: { shape: 'shark', tail: 'crescent', len: 2.2, height: 0.65, width: 0.56, primary: '#475569', secondary: '#e2e8f0', fin: '#334155', pattern: 'none', eyes: '#090d16' }
    },
    {
      id: 'sun_seahorse', name: 'Солнечный дракончик', location: 'reef', rarity: 'mythic',
      minW: 3.0, maxW: 14.0, basePrice: 2350, prefWeather: 'aurora', prefTime: 'sunset',
      desc: 'Легендарный дух рифов с золотистыми рожками и переливающимися лентами.',
      model: { shape: 'long', tail: 'ribbon', len: 1.75, height: 0.62, width: 0.36, primary: '#fbbf24', secondary: '#f43f5e', fin: '#fde047', pattern: 'stripes', horns: true, glow: '#fbbf24', eyes: '#ffffff' }
    },

    // --- РАЗЛОМ БЕЗДНЫ (7) ---
    {
      id: 'lanternfish', name: 'Глубинный фонарик', location: 'abyss', rarity: 'common',
      minW: 0.5, maxW: 2.5, basePrice: 68, prefWeather: null, prefTime: 'night',
      desc: 'Маленькая рыбка с ярким неоновым огоньком на голове.',
      model: { shape: 'classic', tail: 'forked', len: 0.95, height: 0.52, width: 0.36, primary: '#1e1b4b', secondary: '#38bdf8', fin: '#6366f1', pattern: 'spots', lure: true, glow: '#38bdf8', eyes: '#38bdf8' }
    },
    {
      id: 'crystal_jelly', name: 'Кристальный наутилус', location: 'abyss', rarity: 'uncommon',
      minW: 1.8, maxW: 8.0, basePrice: 135, prefWeather: 'fog', prefTime: null,
      desc: 'Бронированный моллюск с полупрозрачными фиолетовыми шипами.',
      model: { shape: 'round', tail: 'spiky', len: 1.1, height: 0.78, width: 0.65, primary: '#7c3aed', secondary: '#c4b5fd', fin: '#a78bfa', pattern: 'stripes', horns: true, glow: '#a78bfa', eyes: '#22d3ee' }
    },
    {
      id: 'angler', name: 'Удильщик Бездны', location: 'abyss', rarity: 'rare',
      minW: 7.0, maxW: 32.0, basePrice: 310, prefWeather: 'storm', prefTime: 'night',
      desc: 'Манит добычу холодным бирюзовым маяком прямо перед зубастой пастью.',
      model: { shape: 'round', tail: 'spiky', len: 1.35, height: 0.86, width: 0.76, primary: '#1e293b', secondary: '#0f172a', fin: '#475569', pattern: 'spots', lure: true, spines: true, glow: '#22d3ee', eyes: '#f43f5e' }
    },
    {
      id: 'void_ray', name: 'Призрачный скат', location: 'abyss', rarity: 'epic',
      minW: 18.0, maxW: 75.0, basePrice: 620, prefWeather: 'fog', prefTime: 'night',
      desc: 'Бесшумная тень с неоновыми прожилками по краям широких крыльев.',
      model: { shape: 'flat', tail: 'ribbon', len: 1.8, height: 0.25, width: 1.85, primary: '#312e81', secondary: '#a855f7', fin: '#c084fc', pattern: 'stripes', glow: '#a855f7', eyes: '#e879f9' }
    },
    {
      id: 'oarfish', name: 'Сельдяной король', location: 'abyss', rarity: 'epic',
      minW: 35.0, maxW: 160.0, basePrice: 780, prefWeather: 'storm', prefTime: null,
      desc: 'Длиннейшая ленточная рыба глубин с огненно-алым гребнем.',
      model: { shape: 'long', tail: 'ribbon', len: 2.55, height: 0.42, width: 0.24, primary: '#e2e8f0', secondary: '#94a3b8', fin: '#f43f5e', pattern: 'stripes', spines: true, horns: true, eyes: '#f43f5e' }
    },
    {
      id: 'abyss_shark', name: 'Акула-призрак Бездны', location: 'abyss', rarity: 'legendary',
      minW: 60.0, maxW: 260.0, basePrice: 1650, prefWeather: 'storm', prefTime: 'night',
      desc: 'Древний хищник разлома с обсидиановой шкурой и ледяным свечением.',
      model: { shape: 'shark', tail: 'crescent', len: 2.45, height: 0.72, width: 0.62, primary: '#0f172a', secondary: '#22d3ee', fin: '#1e1b4b', pattern: 'stripes', horns: true, glow: '#22d3ee', eyes: '#22d3ee' }
    },
    {
      id: 'leviathan', name: 'Звёздный Левиафан', location: 'abyss', rarity: 'mythic',
      minW: 120.0, maxW: 480.0, basePrice: 4200, prefWeather: 'aurora', prefTime: 'night',
      desc: 'Владыка Разлома Бездны, чья чешуя сияет светом далёких галактик.',
      model: { shape: 'shark', tail: 'spiky', len: 2.65, height: 0.85, width: 0.74, primary: '#4c1d95', secondary: '#f472b6', fin: '#38bdf8', pattern: 'spots', horns: true, spines: true, lure: true, glow: '#e879f9', eyes: '#fde047' }
    }
  ];

  const RODS = [
    {
      id: 'bamboo', name: 'Бамбуковая удочка', price: 0, color: '#d97706', accent: '#78350f',
      lureSpeed: 15, luck: 0, control: 0.22, resilience: 10, maxWeight: 35,
      passiveName: null, passiveDesc: 'Надёжная классическая снасть для первых уловов.'
    },
    {
      id: 'carbon', name: 'Карбоновый спиннинг', price: 450, color: '#38bdf8', accent: '#0f172a',
      lureSpeed: 35, luck: 20, control: 0.28, resilience: 22, maxWeight: 120,
      passiveName: null, passiveDesc: 'Лёгкий и точный спиннинг: быстрее поклёвка и шире зона захвата.'
    },
    {
      id: 'midas', name: 'Золотой трезубец', price: 1800, color: '#facc15', accent: '#b45309',
      lureSpeed: 48, luck: 45, control: 0.26, resilience: 28, maxWeight: 220,
      passiveId: 'midas', passiveName: 'Прикосновение Мидаса',
      passiveDesc: 'Пассивка: 25% шанс наложить мутацию «Золотая» или «Сияющая» при поимке.'
    },
    {
      id: 'thunder', name: 'Громовой жезл', price: 4500, color: '#a855f7', accent: '#38bdf8',
      lureSpeed: 65, luck: 65, control: 0.31, resilience: 38, maxWeight: 360,
      passiveId: 'thunder', passiveName: 'Грозовой разряд',
      passiveDesc: 'Пассивка: каждые 3.5 сек при вываживании бьёт молнией (+13% прогресса и замедление рыбы).'
    },
    {
      id: 'abyss_rod', name: 'Удочка Бездны', price: 12000, color: '#ec4899', accent: '#312e81',
      lureSpeed: 82, luck: 110, control: 0.35, resilience: 50, maxWeight: 550,
      passiveId: 'abyss', passiveName: 'Зов Бездны',
      passiveDesc: 'Пассивка: 28% шанс мутации «Бездны»/«Глитч» и ослабление штрафа прогресса на 35%.'
    }
  ];

  const TIMES_OF_DAY = [
    { id: 'morning', name: 'Утро',  icon: '🌅', skyTop: 0x60a5fa, skyBot: 0xfde68a, sunColor: 0xffe4b5, sunInt: 1.05, ambColor: 0x93c5fd, ambInt: 0.58, fogColor: 0xcbd5e1, lantern: 0.2 },
    { id: 'day',     name: 'День',  icon: '☀️', skyTop: 0x0284c7, skyBot: 0x7dd3fc, sunColor: 0xfffbeb, sunInt: 1.12, ambColor: 0x93c5fd, ambInt: 0.52, fogColor: 0x7dd3fc, lantern: 0.0 },
    { id: 'sunset',  name: 'Закат', icon: '🌇', skyTop: 0x4c1d95, skyBot: 0xfb923c, sunColor: 0xff8c42, sunInt: 1.05, ambColor: 0xfdba74, ambInt: 0.54, fogColor: 0xfdba74, lantern: 1.4 },
    { id: 'night',   name: 'Ночь',  icon: '🌙', skyTop: 0x090d16, skyBot: 0x1e293b, sunColor: 0x93c5fd, sunInt: 0.55, ambColor: 0x334155, ambInt: 0.46, fogColor: 0x0f172a, lantern: 2.2 }
  ];

  const WEATHERS = [
    { id: 'clear',  name: 'Ясно',   icon: '✨', luckBonus: 0,  mutBonus: 0,   buffText: '',                   desc: 'Спокойная погода без модификаторов.' },
    { id: 'rain',   name: 'Дождь',  icon: '🌧️', luckBonus: 20, mutBonus: 10,  buffText: '+20% Удача',         desc: 'Дождь усиливает клёв хищников и повышает удачу на 20%.' },
    { id: 'fog',    name: 'Туман',  icon: '🌫️', luckBonus: 15, mutBonus: 35,  buffText: '+35% Мутации',       desc: 'Мистический туман повышает шанс Призрачной и Токсичной мутаций.' },
    { id: 'storm',  name: 'Шторм',  icon: '⛈️', luckBonus: 45, mutBonus: 25,  buffText: '+45% Удача',         desc: 'Высокие волны, молнии и резкий рост шанса Легендарных и Мифических рыб.' },
    { id: 'aurora', name: 'Аврора', icon: '🌌', luckBonus: 85, mutBonus: 100, buffText: '+85% Удача • ×2 Мут', desc: 'Редкое северное сияние! Огромный бонус к удаче и двойной шанс мутаций.' }
  ];

  // =========================================================================
  // 2. PROCEDURAL WEB AUDIO ENGINE
  // =========================================================================
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    setMuted(m) { this.muted = m; }
    _tone(freq, endFreq, dur, type = 'sine', gain = 0.12, delay = 0) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    }
    _noise(dur, filterFreq, gain = 0.12, delay = 0) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter); filter.connect(g); g.connect(this.ctx.destination);
      src.start(now); src.stop(now + dur + 0.02);
    }
    uiClick() { this._tone(540, 680, 0.055, 'triangle', 0.07); }
    cast(perfect) {
      this._noise(0.18, 1200, 0.1);
      this._tone(240, 620, 0.16, 'sine', 0.09);
      if (perfect) {
        this._tone(660, 880, 0.12, 'triangle', 0.1, 0.06);
        this._tone(990, 1320, 0.16, 'triangle', 0.09, 0.14);
      }
    }
    splash() {
      this._noise(0.28, 650, 0.16);
      this._tone(320, 120, 0.18, 'sine', 0.11);
    }
    shake() {
      this._tone(420, 640, 0.07, 'triangle', 0.09);
      this._noise(0.08, 900, 0.06, 0.02);
    }
    bite() {
      this._tone(520, 820, 0.09, 'square', 0.08);
      this._tone(780, 1040, 0.14, 'triangle', 0.11, 0.08);
      this._noise(0.16, 700, 0.1, 0.02);
    }
    reelTick(inZone) {
      this._tone(inZone ? 620 : 210, inZone ? 520 : 170, 0.035, 'square', inZone ? 0.045 : 0.03);
    }
    thunderProc() {
      this._noise(0.25, 400, 0.18);
      this._tone(880, 220, 0.22, 'sawtooth', 0.09);
    }
    catchFanfare(rarityId) {
      const rare = rarityId === 'epic' || rarityId === 'legendary' || rarityId === 'mythic';
      const notes = rare ? [523, 659, 784, 1046, 1318] : [440, 554, 659, 880];
      notes.forEach((n, i) => this._tone(n, n * 1.01, rare ? 0.28 : 0.18, 'triangle', 0.11, i * 0.085));
    }
    escape() {
      this._tone(340, 220, 0.18, 'sawtooth', 0.08);
      this._tone(220, 130, 0.25, 'sawtooth', 0.08, 0.14);
    }
    coin() {
      this._tone(987, 1318, 0.09, 'sine', 0.1);
      this._tone(1318, 1760, 0.15, 'sine', 0.09, 0.07);
    }
    appraise() {
      [523, 659, 784, 987, 1174].forEach((n, i) => this._tone(n, n, 0.14, 'sine', 0.08, i * 0.05));
    }
  }
  const audio = new AudioEngine();

  // =========================================================================
  // 3. STATE & PERSISTENCE (localStorage)
  // =========================================================================
  const SAVE_KEY = 'fisch_25d_save_v1';
  const defaultState = () => ({
    coins: 120,
    equippedRod: 'bamboo',
    ownedRods: ['bamboo'],
    locationId: 'pier',
    inventory: [],
    bestiary: {},
    totalCatches: 0,
    muted: false,
    ecoMode: false,
    nextUid: 1
  });

  let state = defaultState();
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state = Object.assign(defaultState(), parsed);
        if (!Array.isArray(state.ownedRods) || !state.ownedRods.length) state.ownedRods = ['bamboo'];
        if (!Array.isArray(state.inventory)) state.inventory = [];
        if (!state.bestiary || typeof state.bestiary !== 'object') state.bestiary = {};
      }
    } catch (e) {}
    audio.setMuted(!!state.muted);
  }
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  loadState();

  function getRod(id = state.equippedRod) { return RODS.find(r => r.id === id) || RODS[0]; }
  function getLocation(id = state.locationId) { return LOCATIONS.find(l => l.id === id) || LOCATIONS[0]; }
  function getSpecies(id) { return FISH_SPECIES.find(f => f.id === id) || FISH_SPECIES[0]; }
  function calcFishPrice(species, weight, mutationId) {
    const mut = MUTATIONS[mutationId] || MUTATIONS.normal;
    const avgW = (species.minW + species.maxW) * 0.5;
    const weightFactor = 0.65 + (weight / Math.max(0.1, avgW)) * 0.55;
    return Math.max(5, Math.round(species.basePrice * weightFactor * mut.mult));
  }

  // =========================================================================
  // 4. PROCEDURAL TOON SHADING, OUTLINES & 3D GENERATORS
  // =========================================================================
  function createToonGradientMap() {
    const colors = new Uint8Array([
      78, 78, 78, 255,
      142, 142, 142, 255,
      210, 210, 210, 255,
      255, 255, 255, 255
    ]);
    const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }
  const TOON_GRADIENT = createToonGradientMap();

  // Shared outline materials cache to reduce shader/material switching on mobile GPU
  const outlineMatCache = new Map();
  function getOutlineMat(color = 0x0b0f19) {
    if (!outlineMatCache.has(color)) {
      outlineMatCache.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
    }
    return outlineMatCache.get(color);
  }

  function makeToonMat(color, extra = {}) {
    return new THREE.MeshToonMaterial(Object.assign({
      color,
      gradientMap: TOON_GRADIENT
    }, extra));
  }

  function addInkOutline(mesh, scaleFactor = 1.07, color = 0x0b0f19) {
    const outline = new THREE.Mesh(mesh.geometry, getOutlineMat(color));
    outline.scale.setScalar(scaleFactor);
    outline.userData.isOutline = true;
    mesh.add(outline);
    return outline;
  }

  // Pattern texture cache so fish textures aren't regenerated needlessly
  const patternTexCache = new Map();
  function createPatternTexture(primaryHex, secondaryHex, pattern) {
    const key = `${primaryHex}_${secondaryHex}_${pattern}`;
    if (patternTexCache.has(key)) return patternTexCache.get(key);
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = primaryHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = secondaryHex;
    if (pattern === 'stripes') {
      for (let x = 14; x < 128; x += 26) ctx.fillRect(x, 0, 10, 128);
    } else if (pattern === 'spots') {
      const pts = [[24,30,11],[62,22,13],[96,42,10],[40,78,12],[84,88,14],[110,96,9],[18,104,10]];
      pts.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
    } else if (pattern === 'scales') {
      ctx.strokeStyle = secondaryHex;
      ctx.lineWidth = 3;
      for (let y = 12; y < 128; y += 22) {
        for (let x = (y % 44 === 12 ? 12 : 0); x < 128; x += 24) {
          ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI); ctx.stroke();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    patternTexCache.set(key, tex);
    return tex;
  }

  function disposeGroup(group) {
    if (!group) return;
    group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material && !obj.userData.isOutline) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  // --- PARAMETRIC 3D FISH GENERATOR ---
  function buildFishMesh(species, mutationId = 'normal') {
    const m = species.model;
    const group = new THREE.Group();
    const bodyTex = createPatternTexture(m.primary, m.secondary, m.pattern);
    let bodyMat, finMat;
    let outlineColor = 0x0b0f19;

    if (mutationId === 'golden') {
      bodyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18, emissive: 0x713f12, emissiveIntensity: 0.25 });
      finMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.8, roughness: 0.22 });
    } else if (mutationId === 'ghost') {
      bodyMat = makeToonMat(0xa5f3fc, { transparent: true, opacity: 0.48, emissive: 0x22d3ee, emissiveIntensity: 0.45 });
      finMat = makeToonMat(0xe0f2fe, { transparent: true, opacity: 0.38, emissive: 0x38bdf8, emissiveIntensity: 0.35 });
      outlineColor = 0x38bdf8;
    } else if (mutationId === 'toxic') {
      bodyMat = makeToonMat(0x84cc16, { map: bodyTex, emissive: 0x4d7c0f, emissiveIntensity: 0.65 });
      finMat = makeToonMat(0xa3e635, { emissive: 0x65a30d, emissiveIntensity: 0.7 });
      outlineColor = 0x1a2e05;
    } else if (mutationId === 'shiny') {
      bodyMat = makeToonMat(0xffffff, { map: bodyTex, emissive: 0xfef08a, emissiveIntensity: 0.42 });
      finMat = makeToonMat(m.fin, { emissive: 0xfde047, emissiveIntensity: 0.45 });
    } else if (mutationId === 'glitch') {
      bodyMat = makeToonMat(0xe879f9, { map: bodyTex, emissive: 0x22d3ee, emissiveIntensity: 0.45 });
      finMat = makeToonMat(0x22d3ee, { emissive: 0xd946ef, emissiveIntensity: 0.5 });
      outlineColor = 0xf0abfc;
    } else if (mutationId === 'abyssal') {
      bodyMat = makeToonMat(0x1e1b4b, { emissive: 0x4f46e5, emissiveIntensity: 0.55 });
      finMat = makeToonMat(0x312e81, { emissive: 0x22d3ee, emissiveIntensity: 0.65 });
      outlineColor = 0x22d3ee;
    } else {
      bodyMat = makeToonMat(0xffffff, {
        map: bodyTex,
        emissive: m.glow ? new THREE.Color(m.glow) : new THREE.Color(0x000000),
        emissiveIntensity: m.glow ? 0.22 : 0
      });
      finMat = makeToonMat(m.fin, {
        emissive: m.glow ? new THREE.Color(m.glow) : new THREE.Color(0x000000),
        emissiveIntensity: m.glow ? 0.28 : 0
      });
    }

    const pts = [];
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      let r;
      if (m.shape === 'round') r = Math.sin(t * Math.PI) * 0.52;
      else if (m.shape === 'long') r = Math.pow(Math.sin(t * Math.PI), 0.55) * 0.26 * (1 - t * 0.25);
      else if (m.shape === 'flat') r = Math.sin(t * Math.PI) * 0.52;
      else if (m.shape === 'shark') r = (t < 0.35 ? Math.pow(t / 0.35, 0.7) : Math.pow(1 - (t - 0.35) / 0.65, 0.85)) * 0.38;
      else r = Math.sin(Math.pow(t, 0.78) * Math.PI) * 0.36;
      pts.push(new THREE.Vector2(Math.max(0.015, r), (0.5 - t) * m.len));
    }
    const bodyGeo = new THREE.LatheGeometry(pts, 12);
    bodyGeo.rotateZ(-Math.PI / 2);
    if (m.shape === 'flat') bodyGeo.scale(1.0, m.height / 0.5, m.width / 0.75);
    else bodyGeo.scale(1.0, m.height / 0.55, m.width / 0.55);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    addInkOutline(bodyMesh, 1.07, outlineColor);
    group.add(bodyMesh);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(-m.len * 0.48, 0, 0);
    const tailShape = new THREE.Shape();
    const ts = Math.max(0.28, m.height * 0.75);
    if (m.tail === 'forked') {
      tailShape.moveTo(0, 0); tailShape.lineTo(-ts * 1.15, ts * 0.95); tailShape.lineTo(-ts * 0.55, 0); tailShape.lineTo(-ts * 1.15, -ts * 0.95); tailShape.closePath();
    } else if (m.tail === 'crescent') {
      tailShape.moveTo(0, 0.05); tailShape.quadraticCurveTo(-ts * 0.6, ts * 1.2, -ts * 1.35, ts * 1.15); tailShape.quadraticCurveTo(-ts * 0.65, 0, -ts * 1.1, -ts * 0.9); tailShape.quadraticCurveTo(-ts * 0.4, -ts * 0.7, 0, -0.05);
    } else if (m.tail === 'ribbon') {
      tailShape.moveTo(0, 0.06); tailShape.quadraticCurveTo(-ts * 0.9, ts * 0.45, -ts * 2.1, ts * 0.25); tailShape.lineTo(-ts * 1.85, 0); tailShape.lineTo(-ts * 2.1, -ts * 0.25); tailShape.quadraticCurveTo(-ts * 0.9, -ts * 0.45, 0, -0.06);
    } else if (m.tail === 'spiky') {
      tailShape.moveTo(0, 0); tailShape.lineTo(-ts * 1.2, ts * 0.95); tailShape.lineTo(-ts * 0.7, ts * 0.35); tailShape.lineTo(-ts * 1.35, 0); tailShape.lineTo(-ts * 0.7, -ts * 0.35); tailShape.lineTo(-ts * 1.2, -ts * 0.95); tailShape.closePath();
    } else {
      tailShape.moveTo(0, 0.05); tailShape.quadraticCurveTo(-ts * 1.1, ts * 0.95, -ts * 1.15, 0); tailShape.quadraticCurveTo(-ts * 1.1, -ts * 0.95, 0, -0.05);
    }
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.04, bevelEnabled: false });
    tailGeo.translate(0, 0, -0.02);
    const tailMesh = new THREE.Mesh(tailGeo, finMat);
    addInkOutline(tailMesh, 1.09, outlineColor);
    tailPivot.add(tailMesh);
    group.add(tailPivot);
    group.userData.tailPivot = tailPivot;

    if (m.shape !== 'flat') {
      const dShape = new THREE.Shape();
      const dh = m.shape === 'shark' ? m.height * 0.85 : m.height * 0.55;
      const dl = m.len * 0.38;
      dShape.moveTo(dl * 0.45, 0); dShape.quadraticCurveTo(0, dh * 1.1, -dl * 0.65, dh * 0.55); dShape.lineTo(-dl * 0.55, 0); dShape.closePath();
      const dGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.04, bevelEnabled: false });
      dGeo.translate(0, 0, -0.02);
      const dorsal = new THREE.Mesh(dGeo, finMat);
      dorsal.position.set(0, m.height * 0.42, 0);
      addInkOutline(dorsal, 1.1, outlineColor);
      group.add(dorsal);
    }

    const pShape = new THREE.Shape();
    const ps = m.shape === 'flat' ? m.width * 0.35 : m.height * 0.48;
    pShape.moveTo(0, 0); pShape.lineTo(-ps * 0.95, -ps * 0.55); pShape.lineTo(-ps * 0.55, -ps * 0.1); pShape.closePath();
    const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.03, bevelEnabled: false });
    [-1, 1].forEach(side => {
      const fin = new THREE.Mesh(pGeo, finMat);
      fin.position.set(m.len * 0.08, -m.height * 0.12, side * m.width * 0.36);
      fin.rotation.y = side * 0.45;
      fin.rotation.x = side * 0.25;
      addInkOutline(fin, 1.1, outlineColor);
      group.add(fin);
    });

    const eyeWhiteMat = makeToonMat(0xffffff);
    const pupilMat = new THREE.MeshBasicMaterial({ color: m.eyes || '#0f172a' });
    [-1, 1].forEach(side => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeWhiteMat);
      eye.position.set(m.len * 0.3, m.height * 0.14, side * m.width * 0.32);
      addInkOutline(eye, 1.18, 0x090d16);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), pupilMat);
      pupil.position.set(0.035, 0, side * 0.045);
      eye.add(pupil);
      group.add(eye);
    });

    if (m.barbels) {
      const bGeo = new THREE.CylinderGeometry(0.012, 0.005, 0.38, 5);
      [-1, 1].forEach(side => {
        const b = new THREE.Mesh(bGeo, finMat);
        b.position.set(m.len * 0.42, -m.height * 0.12, side * 0.14);
        b.rotation.z = 0.7; b.rotation.x = side * 0.45;
        group.add(b);
      });
    }
    if (m.horns) {
      const hGeo = new THREE.ConeGeometry(0.045, 0.34, 5);
      [-1, 1].forEach(side => {
        const h = new THREE.Mesh(hGeo, finMat);
        h.position.set(m.len * 0.24, m.height * 0.42, side * 0.14);
        h.rotation.z = 0.35; h.rotation.x = side * 0.32;
        addInkOutline(h, 1.15, outlineColor);
        group.add(h);
      });
    }
    if (m.spines) {
      const sGeo = new THREE.ConeGeometry(0.032, 0.18, 5);
      for (let i = 0; i < 4; i++) {
        const s = new THREE.Mesh(sGeo, finMat);
        s.position.set(m.len * (0.15 - i * 0.14), m.height * 0.52, 0);
        s.rotation.z = 0.3;
        group.add(s);
      }
    }
    if (m.lure) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 5), finMat);
      stalk.position.set(m.len * 0.36, m.height * 0.44, 0);
      stalk.rotation.z = -0.65;
      group.add(stalk);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 8, 8),
        new THREE.MeshBasicMaterial({ color: m.glow || '#22d3ee' })
      );
      bulb.position.set(m.len * 0.52, m.height * 0.56, 0);
      group.add(bulb);
    }

    if (mutationId === 'shiny' || mutationId === 'toxic' || mutationId === 'abyssal') {
      const pCount = 14;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pPos[i * 3]     = (Math.random() - 0.5) * m.len * 1.4;
        pPos[i * 3 + 1] = (Math.random() - 0.5) * m.height * 1.6;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * m.width * 1.8;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const pColor = mutationId === 'shiny' ? 0xfef08a : mutationId === 'toxic' ? 0xa3e635 : 0x38bdf8;
      const ptsMesh = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: pColor, size: 0.11, transparent: true, opacity: 0.9 }));
      group.add(ptsMesh);
      group.userData.vfxPoints = ptsMesh;
    }

    if (mutationId === 'glitch') {
      const wire = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.65 })
      );
      wire.scale.setScalar(1.13);
      group.add(wire);
      group.userData.glitchMesh = wire;
    }

    if (mutationId === 'giant') group.scale.setScalar(1.55);
    group.userData.mutationId = mutationId;
    return group;
  }

  // =========================================================================
  // 5. MAIN 2.5D DIORAMA THREE.JS SCENE (MOBILE-OPTIMIZED 60FPS GPU PIPELINE)
  // =========================================================================
  const container = document.getElementById('game-canvas-container');
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x7dd3fc, 0.018);

  const camera = new THREE.PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.5, 120);
  const CAM_BASE_POS = new THREE.Vector3(11.4, 9.4, 13.2);
  const CAM_BASE_TARGET = new THREE.Vector3(0.3, 0.35, 0.3);

  function updateCameraProjection() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / Math.max(1, h);
    // Keep full diorama framed nicely in portrait mobile mode!
    const baseFov = aspect < 1 ? Math.min(46, 28 / Math.max(0.60, aspect)) : 28;
    camera.fov = baseFov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  updateCameraProjection();
  camera.position.copy(CAM_BASE_POS);
  camera.lookAt(CAM_BASE_TARGET);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  function applyGraphicsQuality() {
    const maxDpr = state.ecoMode ? 1.0 : (IS_MOBILE ? 1.5 : 2.0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(window.innerWidth, window.innerHeight);
    const label = state.ecoMode ? '⚡ ЭКО' : '⚡ HD';
    const b1 = document.getElementById('btn-perf');
    const b2 = document.getElementById('btn-perf-mobile');
    if (b1) b1.textContent = label;
    if (b2) b2.textContent = state.ecoMode ? 'ЭКО' : 'HD';
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = IS_MOBILE ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  // Bake shadows statically on diorama build -> 0% per-frame shadow GPU cost!
  renderer.shadowMap.autoUpdate = false;
  applyGraphicsQuality();
  container.appendChild(renderer.domElement);

  // Lights
  const ambientLight = new THREE.AmbientLight(0x93c5fd, 0.52);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.12);
  dirLight.position.set(10, 18, 9);
  dirLight.castShadow = true;
  const shadowRes = IS_MOBILE ? 512 : 1024;
  dirLight.shadow.mapSize.set(shadowRes, shadowRes);
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 45;
  const sd = 12;
  dirLight.shadow.camera.left = -sd;
  dirLight.shadow.camera.right = sd;
  dirLight.shadow.camera.top = sd;
  dirLight.shadow.camera.bottom = -sd;
  scene.add(dirLight);

  const lanternLight = new THREE.PointLight(0xffb703, 0, 11, 1.6);
  lanternLight.position.set(-1.3, 2.7, -1.6);
  scene.add(lanternLight);

  // Sky backdrop dome
  const skyGeo = new THREE.SphereGeometry(65, 20, 14);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0284c7) },
      bottomColor: { value: new THREE.Color(0x7dd3fc) },
      auroraStrength: { value: 0.0 },
      time: { value: 0.0 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float auroraStrength;
      uniform float time;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(bottomColor, topColor, clamp(h * 1.4 + 0.15, 0.0, 1.0));
        if (auroraStrength > 0.01 && h > 0.05) {
          float wave = sin(vWorldPos.x * 0.12 + time * 0.9) * cos(vWorldPos.z * 0.1 - time * 0.6);
          float band = smoothstep(0.15, 0.75, wave * 0.5 + 0.5) * smoothstep(0.05, 0.4, h) * (1.0 - smoothstep(0.5, 0.95, h));
          vec3 aur = mix(vec3(0.15, 0.95, 0.65), vec3(0.65, 0.3, 0.95), sin(vWorldPos.x * 0.07 + time) * 0.5 + 0.5);
          col = mix(col, aur, band * auroraStrength * 0.75);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // GPU-SHADER STYLIZED CEL-SHADED ANIMATED WATER (Zero CPU loops, identical toon look!)
  const waterSegs = IS_MOBILE ? 28 : 40;
  const waterGeo = new THREE.PlaneGeometry(46, 46, waterSegs, waterSegs);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWaveAmp: { value: 0.09 },
      uWaterColor: { value: new THREE.Color(0x1b8ca6) },
      uFoamColor: { value: new THREE.Color(0xd8f3dc) },
      uSunColor: { value: new THREE.Color(0xfffbeb) },
      uSunInt: { value: 1.12 },
      uAmbColor: { value: new THREE.Color(0x93c5fd) },
      uAmbInt: { value: 0.52 },
      uFogColor: { value: new THREE.Color(0x7dd3fc) },
      uFogDensity: { value: 0.018 }
    },
    vertexShader: `
      uniform float uTime;
      uniform float uWaveAmp;
      varying float vHeight;
      varying float vFogDepth;
      varying vec3 vNormalEst;
      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 0.6 + uTime * 1.9);
        float w2 = cos(p.z * 0.55 + uTime * 1.5);
        p.y += (w1 + w2 * 0.7) * uWaveAmp;
        vHeight = (w1 + w2 * 0.7);
        // Analytical normal for crisp cel-shaded wave bands on GPU
        float dx = cos(p.x * 0.6 + uTime * 1.9) * 0.6 * uWaveAmp;
        float dz = -sin(p.z * 0.55 + uTime * 1.5) * 0.55 * 0.7 * uWaveAmp;
        vNormalEst = normalize(vec3(-dx, 1.0, -dz));
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uWaterColor;
      uniform vec3 uFoamColor;
      uniform vec3 uSunColor;
      uniform float uSunInt;
      uniform vec3 uAmbColor;
      uniform float uAmbInt;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying float vHeight;
      varying float vFogDepth;
      varying vec3 vNormalEst;
      void main() {
        vec3 lightDir = normalize(vec3(10.0, 18.0, 9.0));
        float ndl = max(dot(vNormalEst, lightDir), 0.0);
        // 4-step cel-shading band quantization matching MeshToonMaterial
        float toon = ndl > 0.88 ? 1.0 : (ndl > 0.72 ? 0.84 : (ndl > 0.52 ? 0.66 : 0.48));
        vec3 lit = uWaterColor * (uAmbColor * uAmbInt + uSunColor * uSunInt * toon * 0.75);
        // Stylized crest highlights
        float crest = smoothstep(1.15, 1.55, vHeight);
        vec3 col = mix(lit, uFoamColor, crest * 0.28);
        // Exponential squared fog matching scene.fog
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, 0.92);
      }
    `
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0;
  scene.add(waterMesh);

  // Deep seafloor under water
  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    new THREE.MeshBasicMaterial({ color: 0x115e75 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -1.4;
  scene.add(floorMesh);

  // --- OBJECT POOLS FOR RIPPLES & SPLASHES (ZERO GC STUTTER ON MOBILE!) ---
  const rippleGroup = new THREE.Group();
  scene.add(rippleGroup);
  const sharedRippleGeo = new THREE.RingGeometry(0.14, 0.22, 20);
  sharedRippleGeo.rotateX(-Math.PI / 2);
  const ripplePool = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(sharedRippleGeo, mat);
    mesh.visible = false;
    rippleGroup.add(mesh);
    ripplePool.push({ mesh, active: false, age: 0, maxAge: 1.1, maxScale: 1.6 });
  }
  function spawnRipple(x, z, maxScale = 1.6, color = 0xe0f2fe) {
    const slot = ripplePool.find(r => !r.active) || ripplePool[0];
    slot.active = true;
    slot.age = 0;
    slot.maxScale = maxScale;
    slot.mesh.position.set(x, 0.08, z);
    slot.mesh.scale.setScalar(1);
    slot.mesh.material.color.setHex(color);
    slot.mesh.material.opacity = 0.8;
    slot.mesh.visible = true;
  }

  const splashGroup = new THREE.Group();
  scene.add(splashGroup);
  const sharedDropGeo = new THREE.SphereGeometry(0.08, 6, 6);
  const dropletPool = [];
  for (let i = 0; i < 24; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(sharedDropGeo, mat);
    mesh.visible = false;
    splashGroup.add(mesh);
    dropletPool.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, age: 0 });
  }
  function spawnSplash(x, z, count = 10, color = 0xe0f2fe) {
    let spawned = 0;
    for (let i = 0; i < dropletPool.length && spawned < count; i++) {
      const d = dropletPool[i];
      if (d.active) continue;
      d.active = true;
      d.age = 0;
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.9 + Math.random() * 1.8;
      d.vx = Math.cos(ang) * spd;
      d.vy = 2.2 + Math.random() * 2.4;
      d.vz = Math.sin(ang) * spd;
      d.mesh.position.set(x, 0.12, z);
      d.mesh.material.color.setHex(color);
      d.mesh.visible = true;
      spawned++;
    }
  }

  // GPU-SHADER RAIN (Zero CPU vertex updates!)
  const rainCount = IS_MOBILE ? 180 : 300;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 26;
    rainPos[i * 3 + 1] = Math.random() * 16;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: 14.0 },
      uSize: { value: IS_MOBILE ? 3.5 : 4.5 }
    },
    vertexShader: `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uSize;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTime * uSpeed, 16.0);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (12.0 / max(1.0, -mvPos.z));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      void main() {
        gl_FragColor = vec4(0.82, 0.90, 0.98, 0.72);
      }
    `
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  scene.add(rainPoints);

  // Diorama Container
  const dioramaGroup = new THREE.Group();
  scene.add(dioramaGroup);

  function buildDiorama(locId) {
    while (dioramaGroup.children.length) {
      const ch = dioramaGroup.children[0];
      dioramaGroup.remove(ch);
      disposeGroup(ch);
    }
    const loc = getLocation(locId);
    waterMat.uniforms.uWaterColor.value.setHex(loc.waterColor);
    waterMat.uniforms.uFoamColor.value.setHex(loc.foamColor);
    floorMesh.material.color.setHex(loc.waterDeep);

    const foam = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.65, 24),
      new THREE.MeshBasicMaterial({ color: loc.foamColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(-2.6, 0.05, -2.0);
    dioramaGroup.add(foam);

    const island = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.6, 1.8, 12), makeToonMat(loc.groundColor));
    island.position.set(-2.6, -0.1, -2.0);
    island.receiveShadow = true;
    addInkOutline(island, 1.04);
    dioramaGroup.add(island);

    const pierColor = locId === 'abyss' ? 0x334155 : locId === 'reef' ? 0xa16207 : 0x92400e;
    const pierMat = makeToonMat(pierColor);
    for (let i = 0; i < 6; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 2.0), pierMat);
      plank.position.set(-1.2 + i * 0.65, 0.88, -0.4);
      plank.castShadow = true;
      plank.receiveShadow = true;
      addInkOutline(plank, 1.06);
      dioramaGroup.add(plank);
    }
    const postMat = makeToonMat(locId === 'abyss' ? 0x1e293b : 0x713f12);
    [[-1.0, -1.2], [-1.0, 0.4], [1.8, -1.2], [1.8, 0.4]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.3, 8), postMat);
      post.position.set(px, 0.05, pz);
      post.castShadow = true;
      addInkOutline(post, 1.08);
      dioramaGroup.add(post);
    });

    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.3, 8), postMat);
    lampPole.position.set(-1.3, 1.9, -1.6);
    addInkOutline(lampPole, 1.1);
    dioramaGroup.add(lampPole);
    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.08), postMat);
    lampArm.position.set(-1.05, 2.95, -1.6);
    dioramaGroup.add(lampArm);
    const lampBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: loc.accentColor }));
    lampBulb.position.set(-0.82, 2.7, -1.6);
    addInkOutline(lampBulb, 1.14);
    dioramaGroup.add(lampBulb);
    lanternLight.color.setHex(loc.accentColor);
    lanternLight.position.set(-0.82, 2.7, -1.6);

    const rockMat = makeToonMat(loc.rockColor);
    [
      [-4.2, 0.9, -2.5, 1.15],
      [-3.1, 0.7, -4.0, 0.9],
      [-4.8, 0.4, -0.8, 0.75],
      [4.5, -0.1, -4.8, 1.5],
      [-3.2, -0.2, 4.4, 1.2]
    ].forEach(([rx, ry, rz, s]) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
      rock.position.set(rx, ry, rz);
      rock.rotation.set(rx, rz, ry);
      rock.castShadow = true;
      addInkOutline(rock, 1.07);
      dioramaGroup.add(rock);
    });

    if (locId === 'pier') {
      const leafMat = makeToonMat(0x15803d);
      const trunkMat = makeToonMat(0x78350f);
      [[-3.6, -2.9, 1.15], [-2.2, -3.7, 0.9], [-4.3, -1.5, 0.85]].forEach(([tx, tz, sc]) => {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.9, 7), trunkMat);
        trunk.position.y = 0.45;
        addInkOutline(trunk, 1.1);
        tree.add(trunk);
        [0.95, 1.55, 2.05].forEach((cy, idx) => {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85 - idx * 0.2, 0.95, 7), leafMat);
          cone.position.y = cy;
          cone.castShadow = true;
          addInkOutline(cone, 1.08);
          tree.add(cone);
        });
        tree.position.set(tx, 0.75, tz);
        tree.scale.setScalar(sc);
        dioramaGroup.add(tree);
      });
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), makeToonMat(0xb45309));
      crate.position.set(-0.6, 1.24, -1.05);
      addInkOutline(crate, 1.08);
      dioramaGroup.add(crate);
    } else if (locId === 'reef') {
      const coralColors = [0xf43f5e, 0xfb7185, 0xf59e0b, 0x2dd4bf];
      [[-3.5, 1.1, -2.2], [-2.4, 1.0, -3.6], [4.2, 0.4, -4.4], [-2.9, 0.2, 4.1]].forEach(([cx, cy, cz], i) => {
        const coralMat = makeToonMat(coralColors[i % coralColors.length]);
        for (let b = 0; b < 3; b++) {
          const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.9 + b * 0.2, 7), coralMat);
          branch.position.set(cx + (b - 1) * 0.28, cy + 0.35, cz + (b % 2) * 0.2);
          branch.rotation.z = (b - 1) * 0.35;
          addInkOutline(branch, 1.1);
          dioramaGroup.add(branch);
        }
      });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.38, 8, 16, Math.PI), makeToonMat(0xfb7185));
      arch.position.set(3.2, 0.0, -5.0);
      arch.rotation.y = 0.4;
      addInkOutline(arch, 1.07);
      dioramaGroup.add(arch);
    } else if (locId === 'abyss') {
      const basaltMat = makeToonMat(0x1e1b4b);
      [[-3.8, -2.8, 2.4], [-2.6, -3.8, 1.9], [4.6, -4.6, 2.8], [-3.8, 3.8, 1.5]].forEach(([px, pz, h]) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, h, 6), basaltMat);
        pil.position.set(px, h * 0.5 - 0.1, pz);
        addInkOutline(pil, 1.06, 0x22d3ee);
        dioramaGroup.add(pil);
      });
      const crysMat1 = makeToonMat(0x22d3ee, { emissive: 0x06b6d4, emissiveIntensity: 0.7 });
      const crysMat2 = makeToonMat(0xc084fc, { emissive: 0x9333ea, emissiveIntensity: 0.7 });
      [[-3.1, 1.1, -2.1, crysMat1], [-1.9, 1.0, -3.2, crysMat2], [4.2, 0.9, -4.2, crysMat1]].forEach(([cx, cy, cz, mat]) => {
        const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat);
        crys.scale.set(0.7, 1.7, 0.7);
        crys.position.set(cx, cy + 0.3, cz);
        crys.rotation.z = 0.2;
        addInkOutline(crys, 1.1, 0x090d16);
        dioramaGroup.add(crys);
      });
    }
    // Re-bake static shadow map once for the new diorama
    renderer.shadowMap.needsUpdate = true;
  }

  // --- FISHERMAN & FISHING GEAR ---
  const fisherGroup = new THREE.Group();
  fisherGroup.position.set(1.55, 0.96, -0.4);
  scene.add(fisherGroup);

  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.78, 8), makeToonMat(0xdc2626));
  jacket.position.y = 0.58;
  jacket.castShadow = true;
  addInkOutline(jacket, 1.09);
  fisherGroup.add(jacket);

  [-0.14, 0.14].forEach(lz => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.42, 7), makeToonMat(0x1e293b));
    leg.position.set(0.05, 0.16, lz);
    addInkOutline(leg, 1.12);
    fisherGroup.add(leg);
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), makeToonMat(0xfed7aa));
  head.position.set(0, 1.18, 0);
  addInkOutline(head, 1.1);
  fisherGroup.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 12), makeToonMat(0xf4a261));
  hatBrim.position.set(0, 1.38, 0);
  addInkOutline(hatBrim, 1.09);
  fisherGroup.add(hatBrim);

  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.25, 10), makeToonMat(0xe9c46a));
  hatTop.position.set(0, 1.52, 0);
  addInkOutline(hatTop, 1.1);
  fisherGroup.add(hatTop);

  const rodPivot = new THREE.Group();
  rodPivot.position.set(0.25, 0.76, 0.22);
  fisherGroup.add(rodPivot);

  const rodMat = makeToonMat(0xd97706);
  const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.055, 2.75, 8), rodMat);
  rodShaft.position.set(0, 1.32, 0);
  addInkOutline(rodShaft, 1.25);
  rodPivot.add(rodShaft);

  const rodTipAnchor = new THREE.Object3D();
  rodTipAnchor.position.set(0, 2.7, 0);
  rodPivot.add(rodTipAnchor);
  rodPivot.rotation.z = -0.68;

  function updateRodVisual() { rodMat.color.set(getRod().color); }

  const bobberGroup = new THREE.Group();
  const bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), makeToonMat(0xef4444));
  const bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), makeToonMat(0xf8fafc));
  addInkOutline(bobTop, 1.14);
  addInkOutline(bobBot, 1.14);
  bobberGroup.add(bobTop, bobBot);
  bobberGroup.visible = false;
  scene.add(bobberGroup);

  const linePointsCount = 14;
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePointsCount * 3), 3));
  const fishingLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.88 }));
  fishingLine.visible = false;
  scene.add(fishingLine);

  let leapingFish = null;
  let leapProgress = 0;
  const leapStart = new THREE.Vector3();
  const leapEnd = new THREE.Vector3(2.2, 2.2, 0.4);

  buildDiorama(state.locationId);
  updateRodVisual();

  // =========================================================================
  // 6. DEDICATED 3D SHOWCASE VIEWER (MODAL)
  // =========================================================================
  const scContainer = document.getElementById('showcase-3d-canvas');
  const scScene = new THREE.Scene();
  const scCamera = new THREE.PerspectiveCamera(34, 1.8, 0.1, 30);
  scCamera.position.set(0, 0.45, 4.2);
  scCamera.lookAt(0, 0, 0);

  const scRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  scRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.5 : 2));
  scContainer.appendChild(scRenderer.domElement);

  scScene.add(new THREE.AmbientLight(0xffffff, 0.82));
  const scDir = new THREE.DirectionalLight(0xffffff, 1.15);
  scDir.position.set(3, 5, 4);
  scScene.add(scDir);
  const scRim = new THREE.DirectionalLight(0x38bdf8, 0.55);
  scRim.position.set(-4, 2, -3);
  scScene.add(scRim);

  let scFishGroup = null;
  let scRotY = 0.55;
  let scRotX = 0.12;
  let scDragging = false;
  let scLastX = 0, scLastY = 0;

  scContainer.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    scDragging = true; scLastX = e.clientX; scLastY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!scDragging) return;
    scRotY += (e.clientX - scLastX) * 0.014;
    scRotX = Math.max(-0.8, Math.min(0.8, scRotX + (e.clientY - scLastY) * 0.011));
    scLastX = e.clientX; scLastY = e.clientY;
  });
  window.addEventListener('pointerup', () => { scDragging = false; });

  function setShowcaseFish(species, mutationId) {
    if (scFishGroup) {
      scScene.remove(scFishGroup);
      disposeGroup(scFishGroup);
    }
    scFishGroup = buildFishMesh(species, mutationId);
    const box = new THREE.Box3().setFromObject(scFishGroup);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.5);
    const targetScale = (mutationId === 'giant' ? 2.55 : 2.15) / maxDim;
    scFishGroup.scale.multiplyScalar(targetScale);
    scRotY = 0.5; scRotX = 0.12;
    scScene.add(scFishGroup);
    resizeShowcase();
  }

  function resizeShowcase() {
    const w = scContainer.clientWidth || 320;
    const h = scContainer.clientHeight || 210;
    scCamera.aspect = w / h;
    scCamera.updateProjectionMatrix();
    scRenderer.setSize(w, h);
  }

  // =========================================================================
  // 7. WEATHER & DAY/NIGHT CYCLE
  // =========================================================================
  let timeIndex = 1;
  let weatherIndex = 0;
  let cycleTimer = 0;
  const CYCLE_DURATION = 110;

  function getCurTime() { return TIMES_OF_DAY[timeIndex]; }
  function getCurWeather() { return WEATHERS[weatherIndex]; }

  function advanceCycle() {
    timeIndex = (timeIndex + 1) % TIMES_OF_DAY.length;
    const r = Math.random();
    if (r < 0.36) weatherIndex = 0;
    else if (r < 0.62) weatherIndex = 1;
    else if (r < 0.80) weatherIndex = 2;
    else if (r < 0.93) weatherIndex = 3;
    else weatherIndex = 4;
    cycleTimer = 0;
    updateWeatherHUD();
    const t = getCurTime(), w = getCurWeather();
    spawnFloatingText(`${t.icon} ${t.name} • ${w.icon} ${w.name}`, '#38bdf8');
  }

  function updateWeatherHUD() {
    const t = getCurTime(), w = getCurWeather();
    document.getElementById('hud-time-icon').textContent = `${t.icon}${w.icon}`;
    document.getElementById('hud-weather-text').textContent = `${t.name} • ${w.name}`;
    const buffEl = document.getElementById('hud-weather-buff');
    if (w.buffText) {
      buffEl.textContent = w.buffText;
      buffEl.classList.remove('hidden');
    } else {
      buffEl.classList.add('hidden');
    }
    rainPoints.visible = (w.id === 'rain' || w.id === 'storm');
    rainMat.uniforms.uSpeed.value = (w.id === 'storm') ? 22.0 : 14.0;
  }
  updateWeatherHUD();

  // =========================================================================
  // 8. CORE FISHING STATE MACHINE
  // =========================================================================
  let phase = 'idle';
  let castPower = 0;
  let castDir = 1;
  let castPerfect = false;

  const bobberStart = new THREE.Vector3();
  const bobberTarget = new THREE.Vector3(5.2, 0.08, 0.8);
  let flyT = 0;

  let biteProgress = 0;
  let biteTargetTime = 5.5;
  let shakeSpawnTimer = 0;
  let activeShakeBtn = null;

  let currentCatch = null;
  let reelBarPos = 0.35;
  let reelBarVel = 0;
  let reelBarWidth = 0.22;
  let reelFishPos = 0.5;
  let reelFishTarget = 0.5;
  let reelFishTimer = 0;
  let reelProgress = 0.28;
  let reelHolding = false;
  let reelTickTimer = 0;
  let thunderTimer = 0;
  let stunTimer = 0;
  let cameraShake = 0;

  const uiCast = document.getElementById('cast-ui');
  const uiCastFill = document.getElementById('cast-fill');
  const uiCastMarker = document.getElementById('cast-marker');
  const uiReel = document.getElementById('reel-ui');
  const uiReelBar = document.getElementById('reel-bar');
  const uiReelFish = document.getElementById('reel-fish');
  const uiReelProgFill = document.getElementById('reel-progress-fill');
  const uiReelProgText = document.getElementById('reel-progress-text');
  const uiReelPenalty = document.getElementById('reel-penalty-badge');
  const uiReelPassive = document.getElementById('reel-passive-badge');
  const uiStatus = document.getElementById('status-banner');
  const btnCast = document.getElementById('btn-cast');
  const btnCastLabel = document.getElementById('btn-cast-label');
  const btnCancelWait = document.getElementById('btn-cancel-wait');
  const btnReelHold = document.getElementById('btn-reel-hold');
  const shakeLayer = document.getElementById('shake-layer');

  function setStatus(text, show = true) {
    uiStatus.textContent = text;
    uiStatus.classList.toggle('hidden', !show);
  }

  function spawnFloatingText(text, color = '#fbbf24') {
    const el = document.createElement('div');
    el.className = 'animate-float-up fixed left-1/2 top-[24%] font-black text-sm sm:text-xl drop-shadow-[0_3px_0_#090d16] whitespace-nowrap';
    el.style.color = color;
    el.textContent = text;
    document.getElementById('floating-layer').appendChild(el);
    setTimeout(() => el.remove(), 1350);
  }

  function clearShakeButton() {
    if (activeShakeBtn) { activeShakeBtn.remove(); activeShakeBtn = null; }
  }

  function spawnShakeButton() {
    clearShakeButton();
    const btn = document.createElement('button');
    btn.className = 'shake-btn-anim pointer-events-auto ink-btn bg-amber-400 text-slate-950 font-black text-sm sm:text-base px-5 py-3 sm:py-2 rounded-2xl absolute -translate-x-1/2 -translate-y-1/2';
    // Safe thumb zone avoiding top HUD and bottom bar
    const xPct = 22 + Math.random() * 56;
    const yPct = 34 + Math.random() * 30;
    btn.style.left = xPct + '%';
    btn.style.top = yPct + '%';
    btn.innerHTML = IS_MOBILE ? '⚡ ДЁРНУТЬ!' : '⚡ Дёрнуть! <span class="text-xs opacity-75">[Пробел]</span>';
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerShake();
    });
    shakeLayer.appendChild(btn);
    activeShakeBtn = btn;
  }

  function triggerShake() {
    if (phase !== 'waiting') return;
    audio.shake();
    haptic(18);
    clearShakeButton();
    biteProgress += 1.45 + getRod().lureSpeed * 0.015;
    spawnRipple(bobberGroup.position.x, bobberGroup.position.z, 1.4, 0xfef08a);
    rodPivot.rotation.z = -0.35;
    shakeSpawnTimer = 0.72 + Math.random() * 0.6;
  }

  function rollFish() {
    const rod = getRod();
    const w = getCurWeather();
    const t = getCurTime();
    const pool = FISH_SPECIES.filter(f => f.location === state.locationId);
    const totalLuck = rod.luck + w.luckBonus + (castPerfect ? 25 : 0);

    const weights = pool.map(sp => {
      const rar = RARITIES[sp.rarity];
      let wt = rar.weight;
      const luckMult = { common: 1, uncommon: 1 + totalLuck * 0.004, rare: 1 + totalLuck * 0.01, epic: 1 + totalLuck * 0.016, legendary: 1 + totalLuck * 0.022, mythic: 1 + totalLuck * 0.028 }[sp.rarity];
      wt *= luckMult;
      if (sp.prefWeather && sp.prefWeather === w.id) wt *= 1.85;
      if (sp.prefTime && sp.prefTime === t.id) wt *= 1.5;
      if (sp.minW > rod.maxWeight) wt *= 0.25;
      return wt;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let rnd = Math.random() * sum;
    let chosen = pool[0];
    for (let i = 0; i < pool.length; i++) {
      rnd -= weights[i];
      if (rnd <= 0) { chosen = pool[i]; break; }
    }

    const mutId = rollMutation(rod, w);
    let weight = chosen.minW + Math.pow(Math.random(), 1.35) * (chosen.maxW - chosen.minW);
    if (mutId === 'giant') weight *= 1.75;
    weight = Math.min(weight, rod.maxWeight * 1.15);
    weight = Math.max(0.1, Math.round(weight * 100) / 100);

    return {
      species: chosen,
      weight,
      mutationId: mutId,
      price: calcFishPrice(chosen, weight, mutId)
    };
  }

  function rollMutation(rod, w, isAppraise = false) {
    if (!isAppraise && rod.passiveId === 'midas' && Math.random() < 0.25) {
      return Math.random() < 0.55 ? 'golden' : 'shiny';
    }
    if (!isAppraise && rod.passiveId === 'abyss' && Math.random() < 0.28) {
      return Math.random() < 0.55 ? 'abyssal' : 'glitch';
    }
    const mutBoost = 1 + (w.mutBonus / 100) + (isAppraise ? 1.2 : 0);
    const entries = Object.values(MUTATIONS);
    const weights = entries.map(m => {
      if (m.id === 'normal') return isAppraise ? m.weight * 0.45 : m.weight;
      let wt = m.weight * mutBoost;
      if (w.id === 'fog' && (m.id === 'ghost' || m.id === 'toxic')) wt *= 2.0;
      return wt;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < entries.length; i++) {
      r -= weights[i];
      if (r <= 0) return entries[i].id;
    }
    return 'normal';
  }

  function startCharging() {
    if (phase !== 'idle' || isAnyModalOpen()) return;
    audio.unlock();
    phase = 'charging';
    castPower = 0;
    castDir = 1;
    uiCast.classList.remove('hidden');
    btnCastLabel.textContent = 'Отпусти для заброса!';
    setStatus('Удерживай и отпусти в зелёной зоне', true);
  }

  function releaseCast() {
    if (phase !== 'charging') return;
    castPerfect = (castPower >= 0.72 && castPower <= 0.88);
    audio.cast(castPerfect);
    haptic(castPerfect ? [20, 30, 30] : 15);
    uiCast.classList.add('hidden');
    btnCast.classList.add('hidden');
    btnCancelWait.classList.remove('hidden');

    if (castPerfect) spawnFloatingText('✨ ИДЕАЛЬНЫЙ ЗАБРОС! (+25% Удача)', '#34d399');

    phase = 'flying';
    flyT = 0;
    rodTipAnchor.getWorldPosition(bobberStart);
    const dist = 3.0 + castPower * 4.2;
    const zOff = (Math.random() - 0.5) * 2.2;
    bobberTarget.set(1.8 + dist, 0.08, -0.2 + zOff);
    bobberGroup.position.copy(bobberStart);
    bobberGroup.visible = true;
    fishingLine.visible = true;
    setStatus('Летит поплавок...', true);
  }

  function cancelFishing() {
    phase = 'idle';
    clearShakeButton();
    bobberGroup.visible = false;
    fishingLine.visible = false;
    uiCast.classList.add('hidden');
    uiReel.classList.add('hidden');
    btnCast.classList.remove('hidden');
    btnCastLabel.textContent = IS_MOBILE ? 'Зажать для заброса' : 'Зажать для заброса (Пробел / ЛКМ)';
    btnCancelWait.classList.add('hidden');
    setStatus('', false);
    reelHolding = false;
  }

  function startReeling() {
    phase = 'reeling';
    clearShakeButton();
    btnCancelWait.classList.add('hidden');
    audio.bite();
    haptic([35, 30, 45]);
    spawnSplash(bobberGroup.position.x, bobberGroup.position.z, 12, 0xfef08a);
    spawnFloatingText('❗ КЛЮЁТ!', '#fbbf24');

    currentCatch = rollFish();
    const rod = getRod();
    const rar = RARITIES[currentCatch.species.rarity];

    reelBarWidth = rod.control;
    reelBarPos = Math.max(0, 0.5 - reelBarWidth / 2);
    reelBarVel = 0;
    reelFishPos = 0.5;
    reelFishTarget = 0.25 + Math.random() * 0.5;
    reelFishTimer = 0.35;
    reelProgress = 0.28;
    reelHolding = false;
    thunderTimer = 0;
    stunTimer = 0;

    uiReelBar.style.width = (reelBarWidth * 100) + '%';
    let effPenalty = rar.progressPenalty;
    if (rod.passiveId === 'abyss') effPenalty *= 0.65;
    if (effPenalty > 0.01) {
      uiReelPenalty.textContent = `Скорость -${Math.round(effPenalty * 100)}%`;
      uiReelPenalty.classList.remove('hidden');
    } else {
      uiReelPenalty.classList.add('hidden');
    }
    uiReelPassive.classList.add('hidden');

    uiReel.classList.remove('hidden');
    setStatus('Удерживай рыбу внутри зелёной зоны!', true);
  }

  function finishCatch() {
    phase = 'leaping';
    uiReel.classList.add('hidden');
    setStatus('', false);
    reelHolding = false;
    fishingLine.visible = false;
    bobberGroup.visible = false;

    const c = currentCatch;
    audio.catchFanfare(c.species.rarity);
    haptic([30, 40, 60]);
    spawnSplash(bobberGroup.position.x, bobberGroup.position.z, 16, 0xe0f2fe);

    const isNewSpecies = !state.bestiary[c.species.id];
    const uid = state.nextUid++;
    const item = {
      uid,
      speciesId: c.species.id,
      weight: c.weight,
      mutationId: c.mutationId,
      price: c.price,
      locked: false
    };
    state.inventory.unshift(item);
    state.totalCatches++;
    if (!state.bestiary[c.species.id]) {
      state.bestiary[c.species.id] = { count: 1, maxWeight: c.weight };
    } else {
      state.bestiary[c.species.id].count++;
      state.bestiary[c.species.id].maxWeight = Math.max(state.bestiary[c.species.id].maxWeight, c.weight);
    }
    saveState();
    updateHUD();

    if (leapingFish) { scene.remove(leapingFish); disposeGroup(leapingFish); }
    leapingFish = buildFishMesh(c.species, c.mutationId);
    leapStart.copy(bobberGroup.position);
    leapingFish.position.copy(leapStart);
    scene.add(leapingFish);
    leapProgress = 0;

    setTimeout(() => {
      if (leapingFish) { scene.remove(leapingFish); disposeGroup(leapingFish); leapingFish = null; }
      openShowcaseModal(item, isNewSpecies, false);
      cancelFishing();
    }, 660);
  }

  function failCatch() {
    audio.escape();
    haptic(80);
    spawnFloatingText('💨 Рыба сорвалась...', '#fb7185');
    cancelFishing();
  }

  // =========================================================================
  // 9. INPUT HANDLING (TOUCH, MOUSE, KEYBOARD)
  // =========================================================================
  const modalOverlay = document.getElementById('modal-overlay');
  function isAnyModalOpen() {
    return !modalOverlay.classList.contains('hidden');
  }

  function handlePrimaryDown(e) {
    if (isAnyModalOpen()) return;
    if (e && e.cancelable) e.preventDefault();
    if (phase === 'idle') startCharging();
    else if (phase === 'reeling') reelHolding = true;
  }
  function handlePrimaryUp() {
    if (phase === 'charging') releaseCast();
    else if (phase === 'reeling') reelHolding = false;
  }

  container.addEventListener('pointerdown', handlePrimaryDown);
  container.addEventListener('contextmenu', (e) => e.preventDefault());
  btnCast.addEventListener('pointerdown', (e) => { e.stopPropagation(); handlePrimaryDown(e); });
  btnReelHold.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (phase === 'reeling') reelHolding = true; });
  uiReel.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (phase === 'reeling') reelHolding = true; });
  window.addEventListener('pointerup', handlePrimaryUp);
  window.addEventListener('pointercancel', handlePrimaryUp);

  btnCancelWait.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.uiClick();
    cancelFishing();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
      if (isAnyModalOpen()) return;
      e.preventDefault();
      if (phase === 'idle') startCharging();
      else if (phase === 'waiting') triggerShake();
      else if (phase === 'reeling') reelHolding = true;
    } else if (e.code === 'Escape' && isAnyModalOpen()) {
      closeAllModals();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      if (phase === 'charging') releaseCast();
      else if (phase === 'reeling') reelHolding = false;
    }
  });

  // =========================================================================
  // 10. UI & MODALS CONTROLLER
  // =========================================================================
  const modals = ['modal-showcase', 'modal-inventory', 'modal-shop', 'modal-appraise', 'modal-bestiary', 'modal-weather', 'modal-reset'];
  let showcaseItemUid = null;
  let appraiseSelectedUid = null;

  function openModal(id) {
    audio.uiClick();
    modals.forEach(m => document.getElementById(m).classList.add('hidden'));
    modalOverlay.classList.remove('hidden');
    document.getElementById(id).classList.remove('hidden');
  }
  function closeAllModals() {
    modalOverlay.classList.add('hidden');
    modals.forEach(m => document.getElementById(m).classList.add('hidden'));
  }

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => { audio.uiClick(); closeAllModals(); });
  });
  document.getElementById('sc-close').addEventListener('click', () => { audio.uiClick(); closeAllModals(); });
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeAllModals();
  });

  function updateHUD() {
    document.getElementById('hud-coins').textContent = state.coins.toLocaleString('ru-RU');
    document.getElementById('hud-rod').textContent = getRod().name;
    document.getElementById('hud-inv-count').textContent = state.inventory.length;
    const discovered = Object.keys(state.bestiary).length;
    const pct = Math.round((discovered / FISH_SPECIES.length) * 100);
    document.getElementById('hud-bestiary-pct').textContent = pct + '%';
    const muteIcon = state.muted ? '🔇' : '🔊';
    document.getElementById('btn-mute').textContent = muteIcon;
    document.getElementById('btn-mute-mobile').textContent = muteIcon;
    btnCastLabel.textContent = IS_MOBILE ? 'Зажать для заброса' : 'Зажать для заброса (Пробел / ЛКМ)';
    renderLocationBar();
  }

  function renderLocationBar() {
    const bar = document.getElementById('location-bar');
    bar.innerHTML = '';
    LOCATIONS.forEach(loc => {
      const active = loc.id === state.locationId;
      const btn = document.createElement('button');
      btn.className = `ink-btn rounded-xl px-2.5 py-1 text-xs font-extrabold flex items-center gap-1 shrink-0 ${
        active ? 'bg-sky-400 text-slate-950' : 'bg-slate-800/90 text-slate-200'
      }`;
      btn.innerHTML = `<span>${loc.icon}</span><span>${loc.name}</span>`;
      btn.addEventListener('click', () => {
        if (loc.id === state.locationId) return;
        audio.uiClick();
        if (phase !== 'idle') cancelFishing();
        state.locationId = loc.id;
        saveState();
        buildDiorama(loc.id);
        updateHUD();
        spawnFloatingText(`${loc.icon} ${loc.name}`, '#38bdf8');
      });
      bar.appendChild(btn);
    });
  }

  // --- 3D SHOWCASE MODAL ---
  function openShowcaseModal(item, isNewSpecies = false, readOnly = false) {
    const sp = getSpecies(item.speciesId);
    const rar = RARITIES[sp.rarity];
    const mut = MUTATIONS[item.mutationId] || MUTATIONS.normal;
    const loc = getLocation(sp.location);

    showcaseItemUid = item.uid || null;
    document.getElementById('sc-name').textContent = sp.name;
    const rarEl = document.getElementById('sc-rarity');
    rarEl.textContent = rar.name;
    rarEl.style.background = rar.bg;
    rarEl.style.color = rar.text;

    const mutEl = document.getElementById('sc-mutation');
    if (mut.id !== 'normal') {
      mutEl.textContent = `${mut.name} ×${mut.mult}`;
      mutEl.style.background = mut.badgeBg;
      mutEl.style.color = mut.badgeText;
      mutEl.classList.remove('hidden');
    } else {
      mutEl.classList.add('hidden');
    }

    document.getElementById('sc-new-badge').classList.toggle('hidden', !isNewSpecies);
    document.getElementById('sc-desc').textContent = sp.desc;
    document.getElementById('sc-weight').textContent = `${item.weight.toFixed(2)} кг`;
    document.getElementById('sc-price').textContent = `${item.price} 🪙`;
    document.getElementById('sc-location').textContent = loc.name;

    const actionsEl = document.getElementById('sc-actions');
    actionsEl.classList.toggle('hidden', readOnly);
    if (!readOnly) {
      document.getElementById('sc-lock').textContent = item.locked ? '★ Закреплено' : '☆ Закрепить';
    }

    openModal('modal-showcase');
    setShowcaseFish(sp, mut.id);
  }

  document.getElementById('sc-keep').addEventListener('click', () => { audio.uiClick(); closeAllModals(); });
  document.getElementById('sc-lock').addEventListener('click', () => {
    const it = state.inventory.find(i => i.uid === showcaseItemUid);
    if (!it) return;
    it.locked = !it.locked;
    audio.uiClick();
    saveState();
    document.getElementById('sc-lock').textContent = it.locked ? '★ Закреплено' : '☆ Закрепить';
  });
  document.getElementById('sc-sell').addEventListener('click', () => {
    const idx = state.inventory.findIndex(i => i.uid === showcaseItemUid);
    if (idx === -1) return;
    const it = state.inventory[idx];
    state.coins += it.price;
    state.inventory.splice(idx, 1);
    audio.coin();
    saveState();
    updateHUD();
    spawnFloatingText(`+${it.price} 🪙`, '#facc15');
    closeAllModals();
  });

  // --- INVENTORY MODAL ---
  function renderInventory() {
    const list = document.getElementById('inv-list');
    const sellable = state.inventory.filter(i => !i.locked);
    const totalSell = sellable.reduce((s, i) => s + i.price, 0);
    const btnSellAll = document.getElementById('btn-sell-all');
    btnSellAll.textContent = `Продать всё (${totalSell} 🪙)`;
    btnSellAll.disabled = sellable.length === 0;

    if (!state.inventory.length) {
      list.innerHTML = `<div class="text-center py-10 text-slate-400 font-semibold text-sm">Инвентарь пуст. Забрось удочку и поймай первую рыбу!</div>`;
      return;
    }
    list.innerHTML = '';
    state.inventory.forEach(item => {
      const sp = getSpecies(item.speciesId);
      const rar = RARITIES[sp.rarity];
      const mut = MUTATIONS[item.mutationId] || MUTATIONS.normal;
      const row = document.createElement('div');
      row.className = 'ink-card rounded-2xl p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2';
      row.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <div class="w-10 h-10 rounded-xl border-2 border-slate-900 flex items-center justify-center shrink-0 font-black text-lg" style="background:${sp.model.primary}; color:#090d16;">🐟</div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-extrabold text-sm text-white truncate">${sp.name}</span>
              <span class="text-[10px] font-black px-1.5 py-0.5 rounded-full" style="background:${rar.bg}; color:${rar.text};">${rar.name}</span>
              ${mut.id !== 'normal' ? `<span class="text-[10px] font-black px-1.5 py-0.5 rounded-full" style="background:${mut.badgeBg}; color:${mut.badgeText};">${mut.name}</span>` : ''}
            </div>
            <div class="text-xs text-slate-300 font-semibold">${item.weight.toFixed(2)} кг • <span class="text-amber-300 font-black">${item.price} 🪙</span></div>
          </div>
        </div>
        <div class="flex items-center gap-1.5">
          <button data-act="inspect" class="ink-btn bg-slate-700 text-sky-200 text-xs font-bold px-2.5 py-2 rounded-xl" title="Осмотреть в 3D">3D</button>
          <button data-act="appraise" class="ink-btn bg-violet-600 text-white text-xs font-bold px-2.5 py-2 rounded-xl" title="К оценщику">🔮</button>
          <button data-act="lock" class="ink-btn ${item.locked ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-300'} text-xs font-black px-2.5 py-2 rounded-xl" title="Защитить от продажи">${item.locked ? '🔒' : '🔓'}</button>
          <button data-act="sell" ${item.locked ? 'disabled' : ''} class="ink-btn bg-emerald-500 text-slate-950 text-xs font-black px-3 py-2 rounded-xl">Продать</button>
        </div>
      `;
      row.querySelector('[data-act="inspect"]').addEventListener('click', () => openShowcaseModal(item, false, false));
      row.querySelector('[data-act="appraise"]').addEventListener('click', () => {
        appraiseSelectedUid = item.uid;
        renderAppraise();
        openModal('modal-appraise');
      });
      row.querySelector('[data-act="lock"]').addEventListener('click', () => {
        item.locked = !item.locked;
        audio.uiClick();
        saveState();
        renderInventory();
      });
      row.querySelector('[data-act="sell"]').addEventListener('click', () => {
        if (item.locked) return;
        const idx = state.inventory.findIndex(i => i.uid === item.uid);
        if (idx !== -1) {
          state.coins += item.price;
          state.inventory.splice(idx, 1);
          audio.coin();
          saveState();
          updateHUD();
          renderInventory();
        }
      });
      list.appendChild(row);
    });
  }

  document.getElementById('btn-sell-all').addEventListener('click', () => {
    const kept = [];
    let earned = 0;
    state.inventory.forEach(it => {
      if (it.locked) kept.push(it);
      else earned += it.price;
    });
    if (earned <= 0) return;
    state.inventory = kept;
    state.coins += earned;
    audio.coin();
    saveState();
    updateHUD();
    renderInventory();
    spawnFloatingText(`Продано за +${earned} 🪙`, '#facc15');
  });

  // --- ROD SHOP MODAL ---
  function renderShop() {
    document.getElementById('shop-coins').textContent = state.coins.toLocaleString('ru-RU');
    const list = document.getElementById('shop-list');
    list.innerHTML = '';
    RODS.forEach(rod => {
      const owned = state.ownedRods.includes(rod.id);
      const equipped = state.equippedRod === rod.id;
      const canBuy = !owned && state.coins >= rod.price;
      const card = document.createElement('div');
      card.className = `ink-card rounded-2xl p-3.5 ${equipped ? 'ring-2 ring-sky-400' : ''}`;
      card.innerHTML = `
        <div class="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div class="flex items-center gap-2.5">
            <div class="w-4 h-10 rounded-full border-2 border-slate-950 shrink-0" style="background:linear-gradient(180deg, ${rod.color}, ${rod.accent});"></div>
            <div>
              <div class="font-black text-base text-white">${rod.name}</div>
              <div class="text-xs text-slate-300">${rod.passiveDesc}</div>
            </div>
          </div>
          <div>
            ${equipped
              ? `<span class="inline-block bg-sky-400/20 text-sky-300 border border-sky-400/50 text-xs font-black px-3 py-1.5 rounded-xl">Экипировано</span>`
              : owned
                ? `<button data-equip class="ink-btn bg-sky-400 text-slate-950 text-xs font-black px-3.5 py-2 rounded-xl">Выбрать</button>`
                : `<button data-buy ${canBuy ? '' : 'disabled'} class="ink-btn bg-amber-400 text-slate-950 text-xs font-black px-3.5 py-2 rounded-xl">Купить • ${rod.price.toLocaleString('ru-RU')} 🪙</button>`
            }
          </div>
        </div>
        ${rod.passiveName ? `<div class="text-[11px] font-extrabold text-amber-300 bg-amber-500/15 border border-amber-400/30 rounded-lg px-2.5 py-1 mb-2.5 inline-block">⚡ ${rod.passiveName}</div>` : ''}
        <div class="grid grid-cols-5 gap-1 text-center text-[10px] sm:text-[11px]">
          <div class="bg-slate-900/70 rounded-lg p-1.5"><div class="text-slate-400">Клёв</div><div class="font-black text-sky-300">+${rod.lureSpeed}%</div></div>
          <div class="bg-slate-900/70 rounded-lg p-1.5"><div class="text-slate-400">Удача</div><div class="font-black text-emerald-300">+${rod.luck}%</div></div>
          <div class="bg-slate-900/70 rounded-lg p-1.5"><div class="text-slate-400">Контроль</div><div class="font-black text-amber-300">${Math.round(rod.control * 100)}%</div></div>
          <div class="bg-slate-900/70 rounded-lg p-1.5"><div class="text-slate-400">Стойк.</div><div class="font-black text-violet-300">+${rod.resilience}%</div></div>
          <div class="bg-slate-900/70 rounded-lg p-1.5"><div class="text-slate-400">Вес</div><div class="font-black text-rose-300">${rod.maxWeight}кг</div></div>
        </div>
      `;
      const eqBtn = card.querySelector('[data-equip]');
      if (eqBtn) eqBtn.addEventListener('click', () => {
        state.equippedRod = rod.id;
        audio.uiClick();
        updateRodVisual();
        saveState();
        updateHUD();
        renderShop();
      });
      const buyBtn = card.querySelector('[data-buy]');
      if (buyBtn) buyBtn.addEventListener('click', () => {
        if (state.coins < rod.price) return;
        state.coins -= rod.price;
        state.ownedRods.push(rod.id);
        state.equippedRod = rod.id;
        audio.coin();
        updateRodVisual();
        saveState();
        updateHUD();
        renderShop();
        spawnFloatingText(`🎣 Куплено: ${rod.name}!`, '#34d399');
      });
      list.appendChild(card);
    });
  }

  // --- APPRAISER MODAL ---
  function getAppraiseCost(item) {
    const sp = getSpecies(item.speciesId);
    return Math.max(40, Math.round(sp.basePrice * 0.45));
  }

  function renderAppraise(feedbackMsg = null) {
    document.getElementById('appraise-coins').textContent = state.coins.toLocaleString('ru-RU');
    const selBox = document.getElementById('appraise-selected-box');
    const fbEl = document.getElementById('appraise-feedback');
    const list = document.getElementById('appraise-list');

    if (feedbackMsg) {
      fbEl.textContent = feedbackMsg;
      fbEl.className = 'rounded-xl p-2.5 text-xs sm:text-sm font-extrabold text-center bg-violet-500/25 border border-violet-400/50 text-violet-200';
      fbEl.classList.remove('hidden');
    } else {
      fbEl.classList.add('hidden');
    }

    const selected = state.inventory.find(i => i.uid === appraiseSelectedUid) || state.inventory[0] || null;
    appraiseSelectedUid = selected ? selected.uid : null;

    if (selected) {
      const sp = getSpecies(selected.speciesId);
      const mut = MUTATIONS[selected.mutationId] || MUTATIONS.normal;
      const cost = getAppraiseCost(selected);
      const canPay = state.coins >= cost;
      selBox.classList.remove('hidden');
      selBox.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="text-xs font-bold text-slate-400">ВЫБРАНА РЫБА</div>
            <div class="text-base font-black text-white">${sp.name}</div>
            <div class="text-xs text-slate-300 mt-0.5">
              Вес: <strong class="text-sky-300">${selected.weight.toFixed(2)} кг</strong> •
              Мутация: <strong style="color:${mut.badgeBg}">${mut.name} (×${mut.mult})</strong> •
              Цена: <strong class="text-amber-300">${selected.price} 🪙</strong>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button id="btn-appraise-3d" class="ink-btn bg-slate-700 text-sky-200 text-xs font-bold px-3 py-2 rounded-xl">3D</button>
            <button id="btn-do-appraise" ${canPay ? '' : 'disabled'} class="ink-btn bg-violet-500 text-white text-xs sm:text-sm font-black px-4 py-2 rounded-xl">
              🔮 Оценить (${cost} 🪙)
            </button>
          </div>
        </div>
      `;
      selBox.querySelector('#btn-appraise-3d').addEventListener('click', () => openShowcaseModal(selected, false, false));
      selBox.querySelector('#btn-do-appraise').addEventListener('click', () => {
        if (state.coins < cost) return;
        state.coins -= cost;
        const newMutId = rollMutation(getRod(), getCurWeather(), true);
        let newW = sp.minW + Math.pow(Math.random(), 1.15) * (sp.maxW - sp.minW);
        if (newMutId === 'giant') newW *= 1.8;
        newW = Math.max(0.1, Math.round(newW * 100) / 100);
        const newPrice = calcFishPrice(sp, newW, newMutId);
        selected.mutationId = newMutId;
        selected.weight = newW;
        selected.price = newPrice;
        if (state.bestiary[sp.id]) {
          state.bestiary[sp.id].maxWeight = Math.max(state.bestiary[sp.id].maxWeight, newW);
        }
        audio.appraise();
        haptic([15, 25, 25]);
        saveState();
        updateHUD();
        const mObj = MUTATIONS[newMutId];
        renderAppraise(`✨ Новый результат: ${newW.toFixed(2)} кг • ${mObj.name} (×${mObj.mult}) • ${newPrice} 🪙`);
      });
    } else {
      selBox.classList.add('hidden');
    }

    if (!state.inventory.length) {
      list.innerHTML = `<div class="text-center py-6 text-slate-400 text-sm font-semibold">Нет рыб для оценки. Сначала поймай кого-нибудь!</div>`;
      return;
    }
    list.innerHTML = '';
    state.inventory.forEach(item => {
      const sp = getSpecies(item.speciesId);
      const mut = MUTATIONS[item.mutationId] || MUTATIONS.normal;
      const isSel = item.uid === appraiseSelectedUid;
      const btn = document.createElement('button');
      btn.className = `w-full text-left ink-card rounded-xl p-2.5 flex items-center justify-between gap-2 ${isSel ? 'ring-2 ring-violet-400' : ''}`;
      btn.innerHTML = `
        <div class="text-xs sm:text-sm font-bold text-white truncate">
          ${sp.name} <span class="text-slate-400">(${item.weight.toFixed(2)} кг)</span>
          ${mut.id !== 'normal' ? `<span class="ml-1 text-[10px] font-black px-1.5 py-0.5 rounded-full" style="background:${mut.badgeBg}; color:${mut.badgeText};">${mut.name}</span>` : ''}
        </div>
        <div class="text-xs font-black text-amber-300 shrink-0">${item.price} 🪙</div>
      `;
      btn.addEventListener('click', () => {
        appraiseSelectedUid = item.uid;
        audio.uiClick();
        renderAppraise();
      });
      list.appendChild(btn);
    });
  }

  // --- BESTIARY MODAL ---
  function renderBestiary() {
    const discoveredCount = Object.keys(state.bestiary).length;
    const pct = Math.round((discoveredCount / FISH_SPECIES.length) * 100);
    document.getElementById('bestiary-progress-badge').textContent = `${discoveredCount} / ${FISH_SPECIES.length} (${pct}%)`;
    document.getElementById('bestiary-progress-bar').style.width = pct + '%';

    const wrap = document.getElementById('bestiary-content');
    wrap.innerHTML = '';
    LOCATIONS.forEach(loc => {
      const groupSpecies = FISH_SPECIES.filter(f => f.location === loc.id);
      const sec = document.createElement('div');
      sec.innerHTML = `<div class="text-xs font-black uppercase text-sky-300 mb-2 flex items-center gap-1.5"><span>${loc.icon}</span><span>${loc.name}</span></div>`;
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2';

      groupSpecies.forEach(sp => {
        const rec = state.bestiary[sp.id];
        const rar = RARITIES[sp.rarity];
        const card = document.createElement('div');
        card.className = `ink-card rounded-2xl p-3 flex items-center justify-between gap-2 ${rec ? '' : 'opacity-60'}`;
        if (rec) {
          card.innerHTML = `
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-extrabold text-sm text-white truncate">${sp.name}</span>
                <span class="text-[10px] font-black px-1.5 py-0.5 rounded-full" style="background:${rar.bg}; color:${rar.text};">${rar.name}</span>
              </div>
              <div class="text-[11px] text-slate-300 mt-0.5">Поймано: ${rec.count} • Рекорд: <strong class="text-sky-300">${rec.maxWeight.toFixed(2)} кг</strong></div>
            </div>
            <button data-view-3d class="ink-btn bg-slate-700 text-sky-200 text-xs font-black px-2.5 py-1.5 rounded-xl shrink-0">3D</button>
          `;
          card.querySelector('[data-view-3d]').addEventListener('click', () => {
            openShowcaseModal({
              speciesId: sp.id,
              weight: rec.maxWeight,
              mutationId: 'normal',
              price: calcFishPrice(sp, rec.maxWeight, 'normal')
            }, false, true);
          });
        } else {
          const hintW = sp.prefWeather ? WEATHERS.find(w => w.id === sp.prefWeather)?.name : null;
          const hintT = sp.prefTime ? TIMES_OF_DAY.find(t => t.id === sp.prefTime)?.name : null;
          const hint = [hintT, hintW].filter(Boolean).join(', ') || 'Любая погода';
          card.innerHTML = `
            <div>
              <div class="flex items-center gap-1.5">
                <span class="font-black text-sm text-slate-400">???</span>
                <span class="text-[10px] font-black px-1.5 py-0.5 rounded-full" style="background:${rar.bg}; color:${rar.text};">${rar.name}</span>
              </div>
              <div class="text-[11px] text-slate-400 mt-0.5">Подсказка: ${hint}</div>
            </div>
            <span class="text-lg opacity-40">🔒</span>
          `;
        }
        grid.appendChild(card);
      });
      sec.appendChild(grid);
      wrap.appendChild(sec);
    });
  }

  // --- WEATHER INFO MODAL ---
  function renderWeatherModal() {
    const t = getCurTime(), w = getCurWeather();
    const remain = Math.max(0, Math.ceil(CYCLE_DURATION - cycleTimer));
    document.getElementById('weather-modal-body').innerHTML = `
      <div class="ink-card rounded-2xl p-3 flex items-center justify-between">
        <div>
          <div class="text-xs text-slate-400 font-bold">СЕЙЧАС</div>
          <div class="text-base font-black text-white">${t.icon} ${t.name} • ${w.icon} ${w.name}</div>
          <div class="text-xs text-emerald-300 font-semibold mt-0.5">${w.desc}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-[11px] text-slate-400 font-bold">СМЕНА ЧЕРЕЗ</div>
          <div class="text-base font-black text-sky-300">${remain} сек</div>
        </div>
      </div>
      <div class="text-xs text-slate-300 leading-relaxed">
        Время суток и погода сменяются автоматически каждые ~2 минуты. Некоторые редкие и мифические рыбы чаще клюют в <strong>Дождь</strong>, <strong>Туман</strong>, <strong>Шторм</strong>, <strong>Ночью</strong> или во время редкой <strong>Авроры</strong>.
      </div>
      <button id="btn-skip-weather" class="w-full ink-btn bg-sky-500 text-slate-950 font-black py-3 rounded-xl text-sm">
        ⏩ Промотать цикл погоды и времени
      </button>
    `;
    document.getElementById('btn-skip-weather').addEventListener('click', () => {
      audio.uiClick();
      advanceCycle();
      renderWeatherModal();
    });
  }

  function toggleMute() {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    if (!state.muted) audio.uiClick();
    saveState();
    updateHUD();
  }
  function togglePerf() {
    state.ecoMode = !state.ecoMode;
    audio.uiClick();
    applyGraphicsQuality();
    saveState();
    spawnFloatingText(state.ecoMode ? '⚡ Эконом-режим (макс. FPS)' : '✨ Режим HD-графики', '#34d399');
  }

  document.getElementById('btn-inventory').addEventListener('click', () => { renderInventory(); openModal('modal-inventory'); });
  document.getElementById('btn-shop').addEventListener('click', () => { renderShop(); openModal('modal-shop'); });
  document.getElementById('btn-appraise').addEventListener('click', () => { renderAppraise(); openModal('modal-appraise'); });
  document.getElementById('btn-bestiary').addEventListener('click', () => { renderBestiary(); openModal('modal-bestiary'); });
  document.getElementById('hud-weather-pill').addEventListener('click', () => { renderWeatherModal(); openModal('modal-weather'); });
  document.getElementById('btn-mute').addEventListener('click', toggleMute);
  document.getElementById('btn-mute-mobile').addEventListener('click', toggleMute);
  document.getElementById('btn-perf').addEventListener('click', togglePerf);
  document.getElementById('btn-perf-mobile').addEventListener('click', togglePerf);
  document.getElementById('btn-reset').addEventListener('click', () => openModal('modal-reset'));
  document.getElementById('btn-confirm-reset').addEventListener('click', () => {
    state = defaultState();
    saveState();
    cancelFishing();
    buildDiorama(state.locationId);
    updateRodVisual();
    applyGraphicsQuality();
    updateHUD();
    closeAllModals();
    spawnFloatingText('Прогресс сброшен', '#fb7185');
  });

  updateHUD();

  // =========================================================================
  // 11. MAIN ANIMATION & PHYSICS LOOP (ZERO PER-FRAME ALLOCATIONS!)
  // =========================================================================
  const clock = new THREE.Clock();
  let rippleTimer = 0;
  let lightningFlash = 0;
  const tmpTip = new THREE.Vector3();
  const tmpMid = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const camTargetCur = CAM_BASE_TARGET.clone();

  const curSkyTop = new THREE.Color(0x0284c7);
  const curSkyBot = new THREE.Color(0x7dd3fc);
  const curFog = new THREE.Color(0x7dd3fc);
  const curSun = new THREE.Color(0xfffbeb);
  const curAmb = new THREE.Color(0x93c5fd);
  // Pre-allocated scratch colors (zero GC!)
  const tgtTop = new THREE.Color();
  const tgtBot = new THREE.Color();
  const tgtFog = new THREE.Color();
  const tgtSun = new THREE.Color();
  const tgtAmb = new THREE.Color();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    cycleTimer += dt;
    if (cycleTimer >= CYCLE_DURATION) advanceCycle();

    const modalOpen = isAnyModalOpen();
    const showcaseOpen = !document.getElementById('modal-showcase').classList.contains('hidden');

    // Pause heavy main scene rendering while full-screen modal covers it (saves mobile GPU/battery!)
    if (!modalOpen) {
      const tod = getCurTime();
      const w = getCurWeather();
      const lerpK = Math.min(1, dt * 1.4);

      tgtTop.setHex(tod.skyTop);
      tgtBot.setHex(tod.skyBot);
      tgtFog.setHex(tod.fogColor);
      tgtSun.setHex(tod.sunColor);
      tgtAmb.setHex(tod.ambColor);

      if (w.id === 'storm') { tgtTop.multiplyScalar(0.45); tgtBot.multiplyScalar(0.5); tgtFog.setHex(0x1e293b); }
      else if (w.id === 'rain') { tgtTop.multiplyScalar(0.7); tgtBot.multiplyScalar(0.75); }
      else if (w.id === 'fog') { tgtFog.setHex(0x94a3b8); }
      else if (w.id === 'aurora') { tgtTop.setHex(0x090d16); tgtBot.setHex(0x1e1b4b); }

      curSkyTop.lerp(tgtTop, lerpK);
      curSkyBot.lerp(tgtBot, lerpK);
      curFog.lerp(tgtFog, lerpK);
      curSun.lerp(tgtSun, lerpK);
      curAmb.lerp(tgtAmb, lerpK);

      skyMat.uniforms.topColor.value.copy(curSkyTop);
      skyMat.uniforms.bottomColor.value.copy(curSkyBot);
      skyMat.uniforms.auroraStrength.value += ((w.id === 'aurora' ? 1.0 : 0.0) - skyMat.uniforms.auroraStrength.value) * lerpK;
      skyMat.uniforms.time.value = elapsed;

      scene.fog.color.copy(curFog);
      const targetFogDens = w.id === 'fog' ? 0.055 : (w.id === 'storm' ? 0.032 : 0.018);
      scene.fog.density += (targetFogDens - scene.fog.density) * lerpK;

      if (w.id === 'storm' && Math.random() < dt * 0.14) lightningFlash = 1.0;
      lightningFlash = Math.max(0, lightningFlash - dt * 4.5);

      dirLight.color.copy(curSun);
      dirLight.intensity = tod.sunInt + lightningFlash * 2.2;
      ambientLight.color.copy(curAmb);
      ambientLight.intensity = tod.ambInt + lightningFlash * 0.6;
      lanternLight.intensity += (tod.lantern - lanternLight.intensity) * lerpK;

      // Update GPU Water & Rain uniforms (0 CPU geometry work!)
      const waveAmp = w.id === 'storm' ? 0.22 : (w.id === 'rain' ? 0.14 : 0.09);
      waterMat.uniforms.uTime.value = elapsed;
      waterMat.uniforms.uWaveAmp.value += (waveAmp - waterMat.uniforms.uWaveAmp.value) * lerpK;
      waterMat.uniforms.uSunColor.value.copy(curSun);
      waterMat.uniforms.uSunInt.value = dirLight.intensity;
      waterMat.uniforms.uAmbColor.value.copy(curAmb);
      waterMat.uniforms.uAmbInt.value = ambientLight.intensity;
      waterMat.uniforms.uFogColor.value.copy(curFog);
      waterMat.uniforms.uFogDensity.value = scene.fog.density;

      if (rainPoints.visible) rainMat.uniforms.uTime.value = elapsed;

      // --- Gameplay Phase Updates ---
      let desiredRodZ = -0.68 + Math.sin(elapsed * 1.8) * 0.03;

      if (phase === 'charging') {
        castPower += castDir * dt * 1.25;
        if (castPower >= 1) { castPower = 1; castDir = -1; }
        else if (castPower <= 0) { castPower = 0; castDir = 1; }
        uiCastFill.style.width = (castPower * 100) + '%';
        uiCastMarker.style.left = (castPower * 100) + '%';
        desiredRodZ = -0.68 + castPower * 0.85;
      } else if (phase === 'flying') {
        flyT += dt * 1.85;
        const t = Math.min(1, flyT);
        bobberGroup.position.lerpVectors(bobberStart, bobberTarget, t);
        bobberGroup.position.y += Math.sin(t * Math.PI) * 2.8;
        desiredRodZ = -1.15;
        if (t >= 1) {
          phase = 'waiting';
          audio.splash();
          spawnSplash(bobberTarget.x, bobberTarget.z, 10);
          spawnRipple(bobberTarget.x, bobberTarget.z, 1.9);
          const rod = getRod();
          biteProgress = 0;
          biteTargetTime = Math.max(2.6, (7.4 - rod.lureSpeed * 0.045) * (castPerfect ? 0.68 : 1.0));
          shakeSpawnTimer = 0.7;
          setStatus('Ждём поклёвку... Жми «Дёрнуть!»', true);
        }
      } else if (phase === 'waiting') {
        biteProgress += dt;
        bobberGroup.position.y = 0.06 + Math.sin(elapsed * 3.5) * 0.07;
        rippleTimer += dt;
        if (rippleTimer > 1.35) {
          rippleTimer = 0;
          spawnRipple(bobberGroup.position.x, bobberGroup.position.z, 1.3);
        }
        shakeSpawnTimer -= dt;
        if (shakeSpawnTimer <= 0 && !activeShakeBtn) spawnShakeButton();
        if (biteProgress >= biteTargetTime) startReeling();
      } else if (phase === 'reeling' && currentCatch) {
        const rod = getRod();
        const rar = RARITIES[currentCatch.species.rarity];

        bobberGroup.position.x = bobberTarget.x + Math.sin(elapsed * 14) * 0.35;
        bobberGroup.position.z = bobberTarget.z + Math.cos(elapsed * 11) * 0.35;
        bobberGroup.position.y = -0.05 + Math.sin(elapsed * 20) * 0.1;
        desiredRodZ = -1.05 + Math.sin(elapsed * 18) * 0.08;
        rippleTimer += dt;
        if (rippleTimer > 0.28) {
          rippleTimer = 0;
          spawnRipple(bobberGroup.position.x, bobberGroup.position.z, 1.6, 0x38bdf8);
        }

        if (rod.passiveId === 'thunder') {
          thunderTimer += dt;
          if (thunderTimer >= 3.5) {
            thunderTimer = 0;
            stunTimer = 1.25;
            reelProgress = Math.min(1, reelProgress + 0.13);
            audio.thunderProc();
            haptic([25, 20, 35]);
            cameraShake = 0.22;
            uiReelPassive.textContent = '⚡ Разряд! +13%';
            uiReelPassive.classList.remove('hidden');
            setTimeout(() => uiReelPassive.classList.add('hidden'), 1200);
          }
        }
        if (stunTimer > 0) stunTimer -= dt;

        const accel = reelHolding ? 2.65 : -2.55;
        reelBarVel += accel * dt;
        reelBarVel *= Math.pow(0.18, dt);
        reelBarPos += reelBarVel * dt;
        const maxPos = 1 - reelBarWidth;
        if (reelBarPos < 0) { reelBarPos = 0; reelBarVel = Math.max(0, -reelBarVel * 0.25); }
        if (reelBarPos > maxPos) { reelBarPos = maxPos; reelBarVel = Math.min(0, -reelBarVel * 0.25); }

        const diff = Math.max(0.18, rar.resilienceBase - rod.resilience * 0.0045);
        reelFishTimer -= dt;
        if (reelFishTimer <= 0) {
          const range = 0.18 + diff * 0.55;
          reelFishTarget = Math.max(0.06, Math.min(0.94, reelFishPos + (Math.random() - 0.5) * 2 * range));
          reelFishTimer = Math.max(0.28, 1.25 - diff * 0.85) * (0.65 + Math.random() * 0.7);
        }
        const fishSpeed = (stunTimer > 0 ? 0.35 : (1.1 + diff * 2.5));
        reelFishPos += (reelFishTarget - reelFishPos) * Math.min(1, dt * fishSpeed * 2.2);

        const inZone = (reelFishPos >= reelBarPos - 0.015 && reelFishPos <= reelBarPos + reelBarWidth + 0.015);
        let penalty = rar.progressPenalty;
        if (rod.passiveId === 'abyss') penalty *= 0.65;
        const gainRate = 0.24 * (1 - penalty);
        const lossRate = 0.135;

        if (inZone) {
          reelProgress = Math.min(1, reelProgress + gainRate * dt);
          uiReelBar.style.borderColor = '#34d399';
          uiReelBar.style.background = 'rgba(52, 211, 153, 0.45)';
        } else {
          reelProgress = Math.max(0, reelProgress - lossRate * dt);
          uiReelBar.style.borderColor = '#fb7185';
          uiReelBar.style.background = 'rgba(251, 113, 133, 0.28)';
        }

        reelTickTimer += dt;
        if (reelTickTimer >= (inZone ? 0.12 : 0.24)) {
          reelTickTimer = 0;
          audio.reelTick(inZone);
        }

        uiReelBar.style.left = (reelBarPos * 100) + '%';
        uiReelFish.style.left = (reelFishPos * 100) + '%';
        const pct = Math.round(reelProgress * 100);
        uiReelProgFill.style.width = pct + '%';
        uiReelProgText.textContent = pct + '%';

        if (reelProgress >= 1) finishCatch();
        else if (reelProgress <= 0) failCatch();
      } else if (phase === 'leaping' && leapingFish) {
        leapProgress = Math.min(1, leapProgress + dt * 1.65);
        leapingFish.position.lerpVectors(leapStart, leapEnd, leapProgress);
        leapingFish.position.y += Math.sin(leapProgress * Math.PI) * 2.4;
        leapingFish.rotation.y += dt * 7;
        leapingFish.rotation.z = Math.sin(leapProgress * Math.PI) * 0.5;
      }

      rodPivot.rotation.z += (desiredRodZ - rodPivot.rotation.z) * Math.min(1, dt * 10);

      if (fishingLine.visible) {
        rodTipAnchor.getWorldPosition(tmpTip);
        const bPos = bobberGroup.position;
        tmpMid.lerpVectors(tmpTip, bPos, 0.5);
        tmpMid.y += (phase === 'reeling' ? Math.sin(elapsed * 45) * 0.04 : -0.65);
        const lAttr = lineGeo.attributes.position;
        for (let i = 0; i < linePointsCount; i++) {
          const u = i / (linePointsCount - 1);
          const inv = 1 - u;
          lAttr.setXYZ(
            i,
            inv * inv * tmpTip.x + 2 * inv * u * tmpMid.x + u * u * bPos.x,
            inv * inv * tmpTip.y + 2 * inv * u * tmpMid.y + u * u * bPos.y,
            inv * inv * tmpTip.z + 2 * inv * u * tmpMid.z + u * u * bPos.z
          );
        }
        lAttr.needsUpdate = true;
      }

      // Pooled Ripples & Droplets
      for (let i = 0; i < ripplePool.length; i++) {
        const rp = ripplePool[i];
        if (!rp.active) continue;
        rp.age += dt;
        const u = rp.age / rp.maxAge;
        if (u >= 1) { rp.active = false; rp.mesh.visible = false; }
        else {
          rp.mesh.scale.setScalar(1 + u * rp.maxScale * 3.5);
          rp.mesh.material.opacity = (1 - u) * 0.75;
        }
      }
      for (let i = 0; i < dropletPool.length; i++) {
        const d = dropletPool[i];
        if (!d.active) continue;
        d.age += dt;
        d.vy -= 9.5 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        if (d.age > 0.75 || d.mesh.position.y < -0.2) { d.active = false; d.mesh.visible = false; }
      }

      // Camera 2.5D Sway + Bite/Reel Zoom
      cameraShake = Math.max(0, cameraShake - dt * 1.4);
      const zoomIn = (phase === 'reeling' || phase === 'leaping');
      if (zoomIn) {
        desiredCamPos.set(8.6, 7.4, 9.8);
        desiredTarget.set(bobberTarget.x * 0.45 + 1.0, 0.45, bobberTarget.z * 0.45);
      } else {
        desiredCamPos.set(
          CAM_BASE_POS.x + Math.sin(elapsed * 0.45) * 0.42,
          CAM_BASE_POS.y + Math.cos(elapsed * 0.35) * 0.18,
          CAM_BASE_POS.z + Math.cos(elapsed * 0.4) * 0.32
        );
        desiredTarget.copy(CAM_BASE_TARGET);
      }

      camera.position.lerp(desiredCamPos, Math.min(1, dt * 3.2));
      if (cameraShake > 0) {
        camera.position.x += (Math.random() - 0.5) * cameraShake;
        camera.position.y += (Math.random() - 0.5) * cameraShake;
      }
      camTargetCur.lerp(desiredTarget, Math.min(1, dt * 3.5));
      camera.lookAt(camTargetCur);

      renderer.render(scene, camera);
    }

    // Render 3D Showcase Viewer ONLY when open
    if (showcaseOpen && scFishGroup) {
      if (!scDragging) scRotY += dt * 0.55;
      scFishGroup.rotation.y = scRotY;
      scFishGroup.rotation.x = scRotX;
      if (scFishGroup.userData.tailPivot) scFishGroup.userData.tailPivot.rotation.y = Math.sin(elapsed * 5.2) * 0.26;
      if (scFishGroup.userData.vfxPoints) scFishGroup.userData.vfxPoints.rotation.y = -elapsed * 0.9;
      if (scFishGroup.userData.glitchMesh) {
        scFishGroup.userData.glitchMesh.position.x = (Math.random() - 0.5) * 0.08;
        scFishGroup.userData.glitchMesh.visible = Math.sin(elapsed * 32) > -0.6;
      }
      scRenderer.render(scScene, scCamera);
    }
  }

  window.addEventListener('resize', () => {
    updateCameraProjection();
    applyGraphicsQuality();
    if (!document.getElementById('modal-showcase').classList.contains('hidden')) resizeShowcase();
  });

  animate();
  initOtaUpdater();
