import {
  TR_ALPHABET_ROWS,
  TR_LETTERS,
  CATEGORIES,
  DIFFICULTY_LABELS,
  getCategoryLabel
} from '/shared/words.js';
import {
  MAX_ERRORS,
  PRESET_PROFILES,
  createPlayer,
  createGame,
  startNextRound,
  makeGuess,
  getPublicGameState
} from '/shared/gameEngine.js';
import { sound } from '/sound.js';

const appEl = document.getElementById('app');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Accurate Turkish suffix harmony for player names (Tilki'ye, Panda'da, Baykuş'ta...)
function trSuffix(name, kind) {
  const lower = String(name || '').toLocaleLowerCase('tr-TR').trim();
  const vowels = 'aeıioöuü';
  const backVowels = 'aıou';
  const roundedBack = 'ou';
  const roundedFront = 'öü';
  const voiceless = 'fstkçşhp';

  const lastChar = lower[lower.length - 1] || '';
  const endsVowel = vowels.includes(lastChar);
  let lastVowel = 'e';
  for (let i = lower.length - 1; i >= 0; i--) {
    if (vowels.includes(lower[i])) {
      lastVowel = lower[i];
      break;
    }
  }
  const isBack = backVowels.includes(lastVowel);

  if (kind === 'dative') {
    const buf = endsVowel ? 'y' : '';
    return `${name}'${buf}${isBack ? 'a' : 'e'}`;
  }
  if (kind === 'locative') {
    const cons = voiceless.includes(lastChar) ? 't' : 'd';
    return `${name}'${cons}${isBack ? 'a' : 'e'}`;
  }
  if (kind === 'genitive') {
    const buf = endsVowel ? 'n' : '';
    let v = 'i';
    if (roundedBack.includes(lastVowel)) v = 'u';
    else if (roundedFront.includes(lastVowel)) v = 'ü';
    else if (isBack) v = 'ı';
    return `${name}'${buf}${v}n`;
  }
  return name;
}

// ==========================================
// Application State
// ==========================================
const urlParams = new URLSearchParams(window.location.search);
const initialRoomParam = (urlParams.get('oda') || '').replace(/\D/g, '').slice(0, 5);

const ui = {
  screen: initialRoomParam ? 'online_join' : 'home',
  // 'home' | 'local_setup' | 'local_game' | 'online_menu' | 'online_join' | 'online_lobby' | 'online_game'

  // Same-Device config (always Sıra Tabanlı Ortak Tahta, 2-6 players)
  localConfig: {
    category: 'karisik',
    totalRounds: 3,
    playerCount: 2,
    profileIndices: [0, 1, 2, 3, 4, 5]
  },

  localGame: null,

  // Online profile & state
  myProfileIdx: Math.floor(Math.random() * PRESET_PROFILES.length),
  joinCode: initialRoomParam,
  ws: null,
  wsStatus: 'idle',
  onlineYou: null,
  onlineRoom: null,
  onlineCreateSettings: {
    mode: 'shared', // 'shared' | 'race'
    category: 'karisik',
    totalRounds: 3
  },

  // Visual polish tracking
  lastEventSig: '',
  freshWrong: false,
  freshCorrectLetter: null
};

function getMyOnlineProfile() {
  return PRESET_PROFILES[ui.myProfileIdx % PRESET_PROFILES.length];
}

// ==========================================
// WebSocket Client for Online Rooms
// ==========================================
function closeSocket() {
  if (ui.ws) {
    try { ui.ws.close(); } catch {}
    ui.ws = null;
  }
  ui.wsStatus = 'idle';
  ui.onlineRoom = null;
  ui.onlineYou = null;
}

function ensureSocket(onReady) {
  if (ui.ws && ui.ws.readyState === WebSocket.OPEN) {
    onReady();
    return;
  }

  closeSocket();
  ui.wsStatus = 'connecting';
  render();

  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${window.location.host}`);
  ui.ws = ws;

  ws.addEventListener('open', () => {
    ui.wsStatus = 'open';
    onReady();
  });

  ws.addEventListener('message', ev => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }

    if (msg.type === 'error') {
      showToast(msg.message || 'Bir hata oluştu.');
      render();
      return;
    }

    if (msg.type === 'room_state') {
      ui.onlineYou = msg.you;
      ui.onlineRoom = msg.room;
      if (msg.room.game) {
        ui.screen = 'online_game';
        handleGameAudioAndAnim(msg.room.game, msg.you);
      } else {
        ui.screen = 'online_lobby';
        ui.lastEventSig = '';
      }
      render();
    }
  });

  ws.addEventListener('close', () => {
    if (ui.ws === ws) {
      ui.ws = null;
      ui.wsStatus = 'idle';
      if (ui.screen === 'online_lobby' || ui.screen === 'online_game') {
        showToast('Oda bağlantısı kapandı.');
        ui.onlineRoom = null;
        ui.screen = 'online_menu';
        render();
      }
    }
  });

  ws.addEventListener('error', () => {
    showToast('Sunucuya bağlanılamadı.');
  });
}

function wsSend(payload) {
  if (ui.ws && ui.ws.readyState === WebSocket.OPEN) {
    ui.ws.send(JSON.stringify(payload));
  }
}

function handleGameAudioAndAnim(pubGame, viewerId = null) {
  const ev = pubGame.lastEvent;
  const sig = `${pubGame.round}-${pubGame.phase}-${ev ? `${ev.type}-${ev.playerId || ''}-${ev.letter || ''}-${pubGame.turnIdx}` : 'none'}`;
  ui.freshWrong = false;
  ui.freshCorrectLetter = null;

  if (sig === ui.lastEventSig) return;
  ui.lastEventSig = sig;

  if (!ev) return;

  // In race mode, only animate/shake my own board for my own guesses (still play round-end sounds for everyone)
  const isOwnBoardEvent = pubGame.mode === 'shared' || !viewerId || ev.playerId === viewerId;

  if (ev.type === 'correct' && isOwnBoardEvent) {
    ui.freshCorrectLetter = ev.letter;
    sound.playCorrect(ev.streak || 1);
  } else if (ev.type === 'wrong' && isOwnBoardEvent) {
    ui.freshWrong = true;
    sound.playWrong();
  } else if (ev.type === 'solved') {
    if (isOwnBoardEvent) ui.freshCorrectLetter = ev.letter;
    sound.playWin();
  } else if (ev.type === 'hanged') {
    if (isOwnBoardEvent) {
      ui.freshWrong = true;
      sound.playLose();
    } else if (ev.allFailed) {
      sound.playLose();
    }
  }
}

// ==========================================
// Local Game Actions
// ==========================================
function startLocalMatch() {
  sound.playTap();
  const cfg = ui.localConfig;
  const players = [];
  for (let i = 0; i < cfg.playerCount; i++) {
    players.push(createPlayer(`local_${i}`, cfg.profileIndices[i]));
  }
  ui.localGame = createGame({
    mode: 'shared',
    category: cfg.category,
    totalRounds: cfg.totalRounds,
    players
  });
  ui.lastEventSig = '';
  ui.freshWrong = false;
  ui.freshCorrectLetter = null;
  ui.screen = 'local_game';
  render();
}

// ==========================================
// SVG Hangman Renderer
// ==========================================
function renderHangmanSVG(wrongCount, animateLast = false) {
  const isDead = wrongCount >= MAX_ERRORS;
  const figureColor = isDead ? '#c85a32' : '#3d2c20';
  const cls = idx => (animateLast && idx === wrongCount - 1 ? 'hangman-part' : '');

  const parts = [
    `<circle cx="130" cy="54" r="14" fill="none" stroke="${figureColor}" stroke-width="4" stroke-linecap="round" class="${cls(0)}" />`,
    `<line x1="130" y1="68" x2="130" y2="112" stroke="${figureColor}" stroke-width="4" stroke-linecap="round" class="${cls(1)}" />`,
    `<line x1="130" y1="80" x2="107" y2="99" stroke="${figureColor}" stroke-width="4" stroke-linecap="round" class="${cls(2)}" />`,
    `<line x1="130" y1="80" x2="153" y2="99" stroke="${figureColor}" stroke-width="4" stroke-linecap="round" class="${cls(3)}" />`,
    `<line x1="130" y1="112" x2="111" y2="140" stroke="${figureColor}" stroke-width="4" stroke-linecap="round" class="${cls(4)}" />`,
    `<g class="${cls(5)}">
      <line x1="130" y1="112" x2="149" y2="140" stroke="${figureColor}" stroke-width="4" stroke-linecap="round" />
      <path d="M124 51 l4 4 M128 51 l-4 4 M133 51 l4 4 M137 51 l-4 4" stroke="${figureColor}" stroke-width="2.4" stroke-linecap="round" />
    </g>`
  ];

  return `
    <svg viewBox="0 0 180 162" class="hangman-svg" aria-label="Adam asmaca çizimi">
      <path d="M24 150 L114 150 M54 150 L54 18 L130 18 L130 40 M54 44 L80 18"
        fill="none" stroke="#a68a6d" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
      ${parts.slice(0, wrongCount).join('')}
    </svg>
  `;
}

// ==========================================
// Shared UI Pieces
// ==========================================
function renderTopBar({ showBack = false, backLabel = 'Geri', centerBadge = '', roomCode = '' } = {}) {
  return `
    <header class="topbar">
      <div class="topbar-left">
        ${showBack
          ? `<button type="button" class="btn btn-sm" data-action="go_back">← ${esc(backLabel)}</button>`
          : `<div class="brand-chip"><span class="brand-mark">🎯</span><span>Harf Düellosu</span></div>`
        }
        ${roomCode ? `<span class="pill-badge">Oda <strong>#${esc(roomCode)}</strong></span>` : ''}
      </div>
      <div class="topbar-right">
        ${centerBadge ? `<span class="pill-badge">${centerBadge}</span>` : ''}
        <button type="button" class="btn btn-icon" data-action="toggle_mute" title="${sound.muted ? 'Sesi Aç' : 'Sesi Kapat'}" aria-label="Ses">
          ${sound.muted ? '🔇' : '🔊'}
        </button>
      </div>
    </header>
  `;
}

function renderOnlineModeCards(selectedMode) {
  return `
    <div class="choice-grid" style="margin-top:0">
      <button type="button" class="choice-card ${selectedMode === 'shared' ? 'selected' : ''}" data-pick-mode="shared">
        <span class="choice-icon">👥</span>
        <h3 class="choice-title">Sıra Tabanlı Ortak Tahta</h3>
        <p class="choice-desc">Sistemden 1 rastgele kelime gelir. Herkes sırayla harf açar; doğru harf puan ve devam hakkı verir.</p>
        <span class="choice-tag">2–6 Oyuncu · Ortak 6 Hak</span>
      </button>
      <button type="button" class="choice-card ${selectedMode === 'race' ? 'selected' : ''}" data-pick-mode="race">
        <span class="choice-icon">⚡</span>
        <h3 class="choice-title">Hız Yarışı</h3>
        <p class="choice-desc">Herkese aynı rastgele kelime gelir! Sıra beklemeden kendi ekranında ilk çözen turu kazanır.</p>
        <span class="choice-tag">2–6 Oyuncu · Eşzamanlı</span>
      </button>
    </div>
  `;
}

function renderCategoryChips(selectedCategory) {
  return `
    <div class="chip-grid">
      ${CATEGORIES.map(c => `
        <button type="button" class="chip-btn ${selectedCategory === c.id ? 'active' : ''}" data-pick-cat="${c.id}">
          <span>${c.icon}</span><span>${esc(c.label)}</span>
        </button>
      `).join('')}
    </div>
  `;
}

function renderRoundChips(selectedRounds) {
  return `
    <div class="chip-grid">
      ${[3, 5, 7].map(n => `
        <button type="button" class="chip-btn ${selectedRounds === n ? 'active' : ''}" data-pick-rounds="${n}">
          ${n} Tur
        </button>
      `).join('')}
    </div>
  `;
}

// ==========================================
// Screen Renderers
// ==========================================
function renderHome() {
  return `
    ${renderTopBar()}
    <main class="board-card card-pad stack-md">
      <div class="hero-header">
        <div class="hero-badge">✨ Tıklayarak Oyna · Sıfır Yazı</div>
        <h1 class="hero-title">Harf Düellosu</h1>
        <p class="hero-sub">
          Klasik Adam Asmaca'nın sıcak masa oyunu hali. Sistemden rastgele gelen gizli kelimeyi ister aynı cihazda sırayla, ister çevrimiçi yarışarak çöz!
        </p>
      </div>

      <div class="choice-grid">
        <button type="button" class="choice-card" data-action="open_local_setup">
          <span class="choice-icon">📱</span>
          <h2 class="choice-title">Aynı Cihazda Oyna</h2>
          <p class="choice-desc">Tek telefon, tablet veya bilgisayarda 2–6 kişi ortak kelimeyi sırayla çözerek kapışın.</p>
          <span class="choice-tag">Sıra Tabanlı · 2–6 Kişi →</span>
        </button>

        <button type="button" class="choice-card" data-action="open_online_menu">
          <span class="choice-icon">🌐</span>
          <h2 class="choice-title">Çevrimiçi Oda</h2>
          <p class="choice-desc">Link veya 4 haneli kodla bağlan! Sıra Tabanlı Ortak Tahta ya da Eşzamanlı Hız Yarışı oyna.</p>
          <span class="choice-tag">Ortak Tahta & Hız Yarışı →</span>
        </button>
      </div>
    </main>
  `;
}

function renderLocalSetup() {
  const cfg = ui.localConfig;
  const playersHtml = Array.from({ length: cfg.playerCount }, (_, idx) => {
    const prof = PRESET_PROFILES[cfg.profileIndices[idx] % PRESET_PROFILES.length];
    return `
      <div class="player-setup-chip">
        <div class="player-chip-info">
          <span class="avatar-dot" style="border-color:${prof.color}">${prof.avatar}</span>
          <div>
            <div class="player-name-text">${esc(prof.name)}</div>
            <div style="font-size:11px;color:var(--ink-muted);font-weight:700">Oyuncu ${idx + 1}</div>
          </div>
        </div>
        <button type="button" class="shuffle-mini" data-shuffle-local="${idx}" title="Karakteri değiştir">🎲</button>
      </div>
    `;
  }).join('');

  return `
    ${renderTopBar({ showBack: true, backLabel: 'Ana Menü' })}
    <main class="board-card card-pad stack-md">
      <div>
        <div class="hero-badge" style="margin-bottom:6px">👥 Sıra Tabanlı Ortak Tahta</div>
        <h2 style="margin:0;font-size:21px;font-weight:900">Aynı Cihazda Düello</h2>
        <p class="text-muted" style="margin:4px 0 0">Sistemden 1 rastgele kelime gelir, kimse bilmez. Sırayla harflere tıklayarak en çok puanı topla!</p>
      </div>

      <div class="section-block">
        <div class="section-label">
          <span>1. Oyuncular (🎲 ile değiştir)</span>
          <div class="stepper">
            <button type="button" class="btn btn-icon" data-action="dec_players" ${cfg.playerCount <= 2 ? 'disabled' : ''}>−</button>
            <span class="stepper-val">${cfg.playerCount}</span>
            <button type="button" class="btn btn-icon" data-action="inc_players" ${cfg.playerCount >= 6 ? 'disabled' : ''}>+</button>
          </div>
        </div>
        <div class="player-setup-list">${playersHtml}</div>
      </div>

      <div class="section-block">
        <div class="section-label"><span>2. Kategori</span></div>
        ${renderCategoryChips(cfg.category)}
      </div>

      <div class="section-block">
        <div class="section-label"><span>3. Tur Sayısı</span></div>
        ${renderRoundChips(cfg.totalRounds)}
      </div>

      <button type="button" class="btn btn-primary btn-lg" data-action="start_local">
        🎯 Düelloyu Başlat
      </button>
    </main>
  `;
}

function renderOnlineMenu() {
  const prof = getMyOnlineProfile();
  return `
    ${renderTopBar({ showBack: true, backLabel: 'Ana Menü' })}
    <main class="board-card card-pad stack-md">
      <div class="row-between" style="flex-wrap:wrap">
        <div>
          <h2 style="margin:0;font-size:20px;font-weight:900">Çevrimiçi Düello</h2>
          <p class="text-muted" style="margin:4px 0 0">Karakterini seç, oda kur veya koda tıkla.</p>
        </div>
        <div class="player-setup-chip" style="padding:6px 10px">
          <div class="player-chip-info">
            <span class="avatar-dot" style="border-color:${prof.color}">${prof.avatar}</span>
            <span class="player-name-text">${esc(prof.name)}</span>
          </div>
          <button type="button" class="shuffle-mini" data-action="shuffle_my_profile" title="Karakter değiştir">🎲</button>
        </div>
      </div>

      <div class="choice-grid" style="margin-top:2px">
        <button type="button" class="choice-card" data-action="create_online_room">
          <span class="choice-icon">🏠</span>
          <h3 class="choice-title">Yeni Oda Kur</h3>
          <p class="choice-desc">Sana özel 4 haneli oda kodu ve davet linki oluştur. Ortak Tahta veya Hız Yarışı seç.</p>
          <span class="choice-tag">Oda Oluştur →</span>
        </button>

        <button type="button" class="choice-card" data-action="open_online_join">
          <span class="choice-icon">🔑</span>
          <h3 class="choice-title">Odaya Katıl</h3>
          <p class="choice-desc">Arkadaşının paylaştığı 4 haneli oda kodunu tuş takımından tıklayarak gir.</p>
          <span class="choice-tag">Kod ile Gir →</span>
        </button>
      </div>
    </main>
  `;
}

function renderOnlineJoin() {
  const prof = getMyOnlineProfile();
  const digits = [0, 1, 2, 3].map(i => ui.joinCode[i] || '');
  const canJoin = ui.joinCode.length >= 4 && ui.wsStatus !== 'connecting';

  return `
    ${renderTopBar({ showBack: true, backLabel: 'Geri' })}
    <main class="board-card card-pad stack-md">
      <div class="row-between" style="flex-wrap:wrap">
        <div>
          <h2 style="margin:0;font-size:20px;font-weight:900">Odaya Katıl</h2>
          <p class="text-muted" style="margin:4px 0 0">4 haneli oda kodunu aşağıdan tıkla.</p>
        </div>
        <div class="player-setup-chip" style="padding:6px 10px">
          <div class="player-chip-info">
            <span class="avatar-dot" style="border-color:${prof.color}">${prof.avatar}</span>
            <span class="player-name-text">${esc(prof.name)}</span>
          </div>
          <button type="button" class="shuffle-mini" data-action="shuffle_my_profile" title="Karakter değiştir">🎲</button>
        </div>
      </div>

      <div class="code-boxes" aria-label="Oda kodu">
        ${digits.map(d => `<div class="code-digit ${d ? 'filled' : ''}">${esc(d || '·')}</div>`).join('')}
      </div>

      <div class="numpad">
        ${['1','2','3','4','5','6','7','8','9'].map(n => `
          <button type="button" class="num-key" data-numpad="${n}">${n}</button>
        `).join('')}
        <button type="button" class="num-key num-action" data-numpad="clear">Temizle</button>
        <button type="button" class="num-key" data-numpad="0">0</button>
        <button type="button" class="num-key num-action" data-numpad="back">⌫</button>
      </div>

      <button type="button" class="btn btn-primary btn-lg" data-action="submit_join" ${canJoin ? '' : 'disabled'}>
        ${ui.wsStatus === 'connecting' ? 'Bağlanıyor...' : 'Odaya Katıl'}
      </button>
    </main>
  `;
}

function renderOnlineLobby() {
  const room = ui.onlineRoom;
  if (!room) return renderOnlineMenu();

  const isHost = room.hostId === ui.onlineYou;
  const s = room.settings;
  const neededText = room.players.length >= 2 ? '' : 'Başlamak için en az 1 arkadaşın daha katılmalı';
  const canStart = isHost && !neededText;

  const playersHtml = room.players.map(p => {
    const isMe = p.id === ui.onlineYou;
    const isRoomHost = p.id === room.hostId;
    return `
      <div class="player-setup-chip" style="${isMe ? 'border-color:var(--terracotta);background:#fffdf9' : ''}">
        <div class="player-chip-info">
          <span class="avatar-dot" style="border-color:${p.color}">${p.avatar}</span>
          <div>
            <div class="player-name-text">${esc(p.name)} ${isMe ? '(Sen)' : ''}</div>
            <div style="font-size:11px;color:var(--ink-muted);font-weight:700">${isRoomHost ? '👑 Oda Sahibi' : 'Hazır'}</div>
          </div>
        </div>
        ${isMe ? `<button type="button" class="shuffle-mini" data-action="shuffle_lobby_profile" title="Karakter değiştir">🎲</button>` : ''}
      </div>
    `;
  }).join('');

  return `
    ${renderTopBar({ showBack: true, backLabel: 'Odadan Çık', roomCode: room.code })}
    <main class="board-card card-pad stack-md">
      <div class="room-code-box">
        <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:var(--ink-muted)">
          Arkadaşını Davet Et
        </div>
        <div class="room-code-big">${esc(room.code)}</div>
        <div class="copy-row">
          <button type="button" class="btn btn-primary btn-sm" data-action="copy_invite_link">🔗 Davet Linkini Kopyala</button>
          <button type="button" class="btn btn-sm" data-action="copy_room_code">📋 Kodu Kopyala</button>
        </div>
      </div>

      <div class="section-block">
        <div class="section-label">
          <span>Odadaki Oyuncular (${room.players.length}/6)</span>
        </div>
        <div class="player-setup-list">${playersHtml}</div>
      </div>

      ${isHost ? `
        <div class="section-block">
          <div class="section-label"><span>Oyun Modu</span></div>
          ${renderOnlineModeCards(s.mode)}
        </div>
        <div class="section-block">
          <div class="section-label"><span>Kategori</span></div>
          ${renderCategoryChips(s.category)}
        </div>
        <div class="section-block">
          <div class="section-label"><span>Tur Sayısı</span></div>
          ${renderRoundChips(s.totalRounds)}
        </div>
        <button type="button" class="btn btn-sage btn-lg" data-action="start_online_game" ${canStart ? '' : 'disabled'}>
          ${canStart ? '🚀 Oyunu Başlat' : esc(neededText)}
        </button>
      ` : `
        <div class="summary-panel">
          <div style="font-weight:800;font-size:15px">Oda sahibinin oyunu başlatması bekleniyor...</div>
          <div class="row-wrap" style="justify-content:center">
            <span class="pill-badge">${s.mode === 'race' ? '⚡ Hız Yarışı' : '👥 Sıra Tabanlı Ortak Tahta'}</span>
            <span class="pill-badge">📚 ${esc(getCategoryLabel(s.category))}</span>
            <span class="pill-badge">🏁 ${s.totalRounds} Tur</span>
          </div>
        </div>
      `}
    </main>
  `;
}

// ==========================================
// Game Screen (Identical Visuals for Shared & Race Modes)
// ==========================================
function renderGameScreen({ pubGame, isOnline, viewerId, roomCode = '', isHost = true }) {
  const modeBadge = pubGame.mode === 'race' ? '⚡ ' : '';
  const topBar = renderTopBar({
    showBack: true,
    backLabel: isOnline ? 'Çık' : 'Menü',
    centerBadge: `${modeBadge}Tur <strong>${pubGame.round}/${pubGame.totalRounds}</strong>`,
    roomCode
  });

  // 1) GAME OVER PODIUM
  if (pubGame.phase === 'game_over') {
    const medals = ['🥇', '🥈', '🥉'];
    const summary = pubGame.roundSummary;
    const leader = pubGame.leaderboard[0];

    return `
      ${topBar}
      <main class="board-card card-pad stack-md" style="align-items:center;text-align:center">
        <div class="handoff-avatar anim-pop">${leader ? leader.avatar : '🏆'}</div>
        <div>
          <div class="hero-badge">🏆 Maç Tamamlandı</div>
          <h2 style="margin:4px 0 0;font-size:26px;font-weight:900">${leader ? `${esc(leader.name)} Kazandı!` : 'Maç Bitti!'}</h2>
        </div>

        ${summary?.word ? `
          <div class="revealed-words-list">
            <div class="revealed-word-pill">
              <small>Son Kelime · ${esc(summary.categoryLabel)}</small>
              <strong>${esc(summary.word)}</strong>
            </div>
          </div>
        ` : ''}

        <div class="podium-list">
          ${pubGame.leaderboard.map((p, idx) => `
            <div class="podium-row ${idx === 0 ? 'first' : ''}">
              <div class="podium-left">
                <span>${medals[idx] || `${idx + 1}.`}</span>
                <span>${p.avatar}</span>
                <span>${esc(p.name)}</span>
              </div>
              <div class="podium-score">${p.score} puan</div>
            </div>
          `).join('')}
        </div>

        <div class="row-wrap" style="justify-content:center;width:100%;max-width:440px">
          ${(!isOnline || isHost) ? `
            <button type="button" class="btn btn-primary" style="flex:1" data-action="rematch">🔄 Tekrar Oyna</button>
          ` : `<div class="text-muted">Oda sahibi yeni maç başlatabilir...</div>`}
          <button type="button" class="btn" style="flex:1" data-action="finish_to_menu">
            ${isOnline ? (isHost ? '🏠 Lobiye Dön' : '🚪 Odadan Çık') : '🏠 Ana Menü'}
          </button>
        </div>
      </main>
    `;
  }

  // 2) ACTIVE PLAY OR ROUND END
  const isRace = pubGame.mode === 'race';
  const activePlayer = !isRace ? (pubGame.players[pubGame.turnIdx] || pubGame.players[0]) : null;
  const board = pubGame.board;
  const isMyTurn = isRace
    ? !board.failed
    : (!isOnline || activePlayer.id === viewerId);

  // Dynamic slot sizing so even 12-letter Turkish words stay cleanly on one row on 360px phones
  const wordLen = board.wordLength;
  const availWidth = Math.min(window.innerWidth - 52, 640);
  const gap = wordLen >= 10 && availWidth < 440 ? 4 : 6;
  const maxSlot = availWidth < 460 ? 40 : 48;
  const slotSize = Math.max(22, Math.min(maxSlot, Math.floor((availWidth - (wordLen - 1) * gap) / wordLen)));
  const slotFont = Math.max(13, Math.round(slotSize * 0.54));

  // HUD Players Strip
  const hudHtml = pubGame.players.map((p, idx) => {
    const isMe = isOnline && p.id === viewerId;
    const isAct = pubGame.phase === 'playing' && (!isRace ? idx === pubGame.turnIdx : isMe && !board.failed);
    const prog = isRace ? pubGame.raceProgress?.[p.id] : null;
    const raceInfo = prog
      ? (prog.failed
          ? `<span>· Elendi</span>`
          : `<span>· ${prog.revealedCount}/${prog.wordLength} harf</span>`)
      : '';

    return `
      <div class="hud-player ${isAct ? 'active' : ''} ${p.connected === false || prog?.failed ? 'disconnected' : ''}">
        <div class="hud-avatar" style="border-color:${p.color}">${p.avatar}</div>
        <div class="hud-meta">
          <div class="hud-name-row">
            <span class="hud-name">${esc(p.name)}${isMe ? ' (Sen)' : ''}</span>
            ${!isRace && isAct ? '<span class="turn-pill">Sıra</span>' : ''}
            ${isRace && prog?.failed ? '<span class="turn-pill" style="background:var(--ink-faint)">Bitti</span>' : ''}
          </div>
          <div class="hud-sub">
            <span>${p.score}p</span>
            ${raceInfo}
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Remaining lives dots
  const remaining = board.maxErrors - board.wrongCount;
  const livesHtml = Array.from({ length: board.maxErrors }, (_, i) =>
    `<span class="life-dot ${i < remaining ? '' : 'spent'}"></span>`
  ).join('');

  // Word slots
  const guessedSet = new Set(board.guessed);
  const wordSlotsHtml = board.slots.map(ch => {
    const revealed = ch !== null;
    const wasMissed = revealed && !guessedSet.has(ch) && pubGame.phase !== 'playing';
    const isPop = revealed && ui.freshCorrectLetter === ch;
    const cls = wasMissed ? 'missed-reveal' : (revealed ? 'revealed' : '');
    return `
      <div class="letter-slot ${cls} ${isPop ? 'anim-pop' : ''}" style="--slot-size:${slotSize}px;--slot-font:${slotFont}px">
        ${revealed ? esc(ch) : '·'}
      </div>
    `;
  }).join('');

  // Center Status or Round End Summary
  let middleActionHtml = '';
  if (pubGame.phase === 'round_end' && pubGame.roundSummary) {
    const sum = pubGame.roundSummary;
    const isWinOutcome = sum.outcome === 'solved';
    const title = sum.outcome === 'solved'
      ? `🎉 ${esc(sum.winnerAvatar)} ${esc(sum.winnerName)} kelimeyi ilk çözen oldu! (+${sum.bonus} bonus)`
      : `😅 Adam asıldı! Kimse kelimeyi kurtaramadı.`;

    middleActionHtml = `
      <div class="summary-panel ${isWinOutcome ? 'win' : 'lose'} anim-pop">
        <div style="font-size:15px;font-weight:800">${title}</div>
        <div class="revealed-words-list">
          <div class="revealed-word-pill">
            <small>Gizli Kelime · ${esc(sum.categoryLabel)}</small>
            <strong>${esc(sum.word)}</strong>
          </div>
        </div>
        <button type="button" class="btn btn-primary" data-action="next_round">
          Sonraki Tura Geç (${pubGame.round + 1}/${pubGame.totalRounds}) →
        </button>
      </div>
    `;
  } else {
    let statusClass = '';
    let statusText = '';

    if (isRace) {
      if (board.failed) {
        statusText = '😅 Hakkın tükendi — diğer oyuncuların yarışı sürüyor...';
      } else if (board.lastResult === 'correct' && board.lastGuess) {
        statusClass = 'good';
        statusText = `⚡ Harika! "${board.lastGuess}" tuttu — ilk çözen sen ol!`;
      } else {
        statusClass = 'my-turn';
        statusText = '⚡ Hız Yarışı — sıra beklemeden harflere tıkla!';
      }
    } else {
      if (isOnline) {
        if (isMyTurn) {
          statusClass = 'my-turn';
          statusText = 'Sıra sende! Aşağıdan bir harfe tıkla';
        } else {
          statusText = `${activePlayer.avatar} ${esc(activePlayer.name)} harf seçiyor...`;
        }
      } else {
        statusClass = 'my-turn';
        statusText = `Sıra ${activePlayer.avatar} ${esc(trSuffix(activePlayer.name, 'locative'))} — bir harfe tıkla`;
      }

      if (pubGame.lastEvent?.type === 'correct' && pubGame.lastEvent.playerId === activePlayer.id) {
        statusClass = 'good';
        statusText = `✨ Süper! "${pubGame.lastEvent.letter}" tuttu (+${pubGame.lastEvent.gained}p) — ${isMyTurn ? 'devam et!' : `${esc(activePlayer.name)} devam ediyor`}`;
      }
    }

    middleActionHtml = `<div class="status-banner ${statusClass}">${statusText}</div>`;
  }

  // Clickable Turkish Keyboard
  const correctSet = new Set(board.correctLetters);
  const wrongSet = new Set(board.wrongLetters);
  const canInteract = pubGame.phase === 'playing' && isMyTurn;
  const activeStreak = isRace ? (board.streak || 0) : (pubGame.streak || 0);

  const keyboardHtml = TR_ALPHABET_ROWS.map(row => `
    <div class="kb-row">
      ${row.map(letter => {
        const isCorrect = correctSet.has(letter);
        const isWrong = wrongSet.has(letter);
        const used = isCorrect || isWrong;
        let cls = '';
        if (isCorrect) cls = 'key-correct';
        else if (isWrong) cls = 'key-wrong';
        else if (!canInteract) cls = 'wait-disabled';
        return `
          <button type="button" class="kb-key ${cls}" data-letter="${letter}" ${used || !canInteract ? 'disabled' : ''}>
            ${letter}
          </button>
        `;
      }).join('')}
    </div>
  `).join('');

  return `
    ${topBar}
    <main class="board-card">
      <div class="players-hud">${hudHtml}</div>

      <div class="arena-body">
        <div class="arena-visual-row">
          <div class="hangman-box ${ui.freshWrong ? 'anim-shake' : ''}">
            ${renderHangmanSVG(board.wrongCount, ui.freshWrong)}
          </div>

          <div class="arena-info-col">
            <div class="row-wrap" style="gap:6px">
              <span class="category-pill">📚 ${esc(board.categoryLabel)}</span>
              <span class="diff-pill diff-${board.diff || 2}">${board.diff === 3 ? '🔥 ' : ''}${esc(DIFFICULTY_LABELS[board.diff || 2])}</span>
            </div>
            <div class="lives-row">
              <span class="lives-label">Kalan Hak</span>
              <div class="lives-dots">${livesHtml}</div>
            </div>
            ${activeStreak >= 2 && pubGame.phase === 'playing' ? `
              <span class="streak-badge anim-pop">🔥 ${activeStreak}x Seri (+5 bonus)</span>
            ` : ''}
          </div>
        </div>

        <div class="word-slots" style="--slot-gap:${gap}px">${wordSlotsHtml}</div>

        ${middleActionHtml}

        ${pubGame.phase === 'playing' ? `
          <div class="keyboard" role="group" aria-label="Türkçe Harf Klavyesi">${keyboardHtml}</div>
        ` : ''}
      </div>
    </main>
  `;
}

// ==========================================
// Master Render & Event Wiring
// ==========================================
function render() {
  let html = '';

  switch (ui.screen) {
    case 'home':
      html = renderHome();
      break;
    case 'local_setup':
      html = renderLocalSetup();
      break;
    case 'local_game': {
      const pubGame = getPublicGameState(ui.localGame, null);
      html = renderGameScreen({ pubGame, isOnline: false, viewerId: null });
      break;
    }
    case 'online_menu':
      html = renderOnlineMenu();
      break;
    case 'online_join':
      html = renderOnlineJoin();
      break;
    case 'online_lobby':
      html = renderOnlineLobby();
      break;
    case 'online_game': {
      const room = ui.onlineRoom;
      if (!room || !room.game) {
        html = renderOnlineMenu();
      } else {
        html = renderGameScreen({
          pubGame: room.game,
          isOnline: true,
          viewerId: ui.onlineYou,
          roomCode: room.code,
          isHost: room.hostId === ui.onlineYou
        });
      }
      break;
    }
    default:
      html = renderHome();
  }

  appEl.innerHTML = html;
}

function submitLetterGuess(letter) {
  if (!TR_LETTERS.has(letter)) return;

  if (ui.screen === 'local_game' && ui.localGame && ui.localGame.phase === 'playing') {
    const activePlayer = ui.localGame.players[ui.localGame.turnIdx];
    const res = makeGuess(ui.localGame, activePlayer.id, letter);
    if (res.ok) {
      const pub = getPublicGameState(ui.localGame, null);
      handleGameAudioAndAnim(pub, null);
      render();
    }
    return;
  }

  if (ui.screen === 'online_game' && ui.onlineRoom?.game?.phase === 'playing') {
    const g = ui.onlineRoom.game;
    if (g.mode === 'shared' && g.activePlayerId !== ui.onlineYou) return;
    if (g.mode === 'race' && g.board?.failed) return;
    wsSend({ type: 'guess', letter });
  }
}

appEl.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || btn.disabled) return;

  // Letter click
  const letter = btn.getAttribute('data-letter');
  if (letter) {
    submitLetterGuess(letter);
    return;
  }

  // Numpad click
  const num = btn.getAttribute('data-numpad');
  if (num) {
    sound.playTap();
    if (num === 'clear') ui.joinCode = '';
    else if (num === 'back') ui.joinCode = ui.joinCode.slice(0, -1);
    else if (ui.joinCode.length < 4) ui.joinCode += num;
    render();
    return;
  }

  // Online lobby mode pick
  const pickMode = btn.getAttribute('data-pick-mode');
  if (pickMode) {
    sound.playTap();
    if (ui.screen === 'online_lobby') {
      wsSend({ type: 'update_settings', mode: pickMode });
    }
    return;
  }

  // Category pick
  const pickCat = btn.getAttribute('data-pick-cat');
  if (pickCat) {
    sound.playTap();
    if (ui.screen === 'local_setup') {
      ui.localConfig.category = pickCat;
      render();
    } else if (ui.screen === 'online_lobby') {
      wsSend({ type: 'update_settings', category: pickCat });
    }
    return;
  }

  // Rounds pick
  const pickRounds = btn.getAttribute('data-pick-rounds');
  if (pickRounds) {
    sound.playTap();
    const n = Number(pickRounds);
    if (ui.screen === 'local_setup') {
      ui.localConfig.totalRounds = n;
      render();
    } else if (ui.screen === 'online_lobby') {
      wsSend({ type: 'update_settings', totalRounds: n });
    }
    return;
  }

  // Local player avatar shuffle
  const shuffleLocal = btn.getAttribute('data-shuffle-local');
  if (shuffleLocal !== null) {
    sound.playTap();
    const idx = Number(shuffleLocal);
    ui.localConfig.profileIndices[idx] = (ui.localConfig.profileIndices[idx] + 1) % PRESET_PROFILES.length;
    render();
    return;
  }

  // Named actions
  const action = btn.getAttribute('data-action');
  switch (action) {
    case 'toggle_mute':
      sound.toggleMute();
      if (!sound.muted) sound.playTap();
      render();
      break;

    case 'go_back':
      sound.playTap();
      if (ui.screen === 'online_lobby' || ui.screen === 'online_game') {
        wsSend({ type: 'leave_room' });
        closeSocket();
        ui.screen = 'home';
      } else if (ui.screen === 'online_join') {
        ui.screen = 'online_menu';
      } else if (ui.screen === 'local_game') {
        ui.localGame = null;
        ui.screen = 'local_setup';
      } else {
        ui.screen = 'home';
      }
      render();
      break;

    case 'open_local_setup':
      sound.playTap();
      ui.screen = 'local_setup';
      render();
      break;

    case 'open_online_menu':
      sound.playTap();
      ui.screen = 'online_menu';
      render();
      break;

    case 'open_online_join':
      sound.playTap();
      ui.screen = 'online_join';
      render();
      break;

    case 'inc_players':
      sound.playTap();
      if (ui.localConfig.playerCount < 6) ui.localConfig.playerCount += 1;
      render();
      break;

    case 'dec_players':
      sound.playTap();
      if (ui.localConfig.playerCount > 2) ui.localConfig.playerCount -= 1;
      render();
      break;

    case 'start_local':
      startLocalMatch();
      break;

    case 'next_round':
      sound.playTap();
      if (ui.screen === 'local_game' && ui.localGame) {
        startNextRound(ui.localGame);
        ui.lastEventSig = '';
        ui.freshWrong = false;
        ui.freshCorrectLetter = null;
        render();
      } else if (ui.screen === 'online_game') {
        wsSend({ type: 'next_round' });
      }
      break;

    case 'rematch':
      sound.playTap();
      if (ui.screen === 'local_game') {
        startLocalMatch();
      } else if (ui.screen === 'online_game') {
        wsSend({ type: 'rematch' });
      }
      break;

    case 'finish_to_menu':
      sound.playTap();
      if (ui.screen === 'online_game') {
        if (ui.onlineRoom?.hostId === ui.onlineYou) {
          wsSend({ type: 'back_to_lobby' });
        } else {
          wsSend({ type: 'leave_room' });
          closeSocket();
          ui.screen = 'home';
          render();
        }
      } else {
        ui.localGame = null;
        ui.screen = 'home';
        render();
      }
      break;

    case 'shuffle_my_profile':
      sound.playTap();
      ui.myProfileIdx = (ui.myProfileIdx + 1) % PRESET_PROFILES.length;
      render();
      break;

    case 'shuffle_lobby_profile': {
      sound.playTap();
      ui.myProfileIdx = (ui.myProfileIdx + 1) % PRESET_PROFILES.length;
      const p = getMyOnlineProfile();
      wsSend({ type: 'update_profile', name: p.name, avatar: p.avatar, color: p.color });
      break;
    }

    case 'create_online_room': {
      sound.playTap();
      const p = getMyOnlineProfile();
      ensureSocket(() => {
        wsSend({
          type: 'create_room',
          name: p.name,
          avatar: p.avatar,
          color: p.color,
          settings: ui.onlineCreateSettings
        });
      });
      break;
    }

    case 'start_online_game':
      sound.playTap();
      wsSend({ type: 'start_game' });
      break;

    case 'submit_join': {
      sound.playTap();
      const p = getMyOnlineProfile();
      ensureSocket(() => {
        wsSend({
          type: 'join_room',
          code: ui.joinCode,
          name: p.name,
          avatar: p.avatar,
          color: p.color
        });
      });
      break;
    }

    case 'copy_invite_link': {
      sound.playTap();
      const code = ui.onlineRoom?.code;
      if (!code) break;
      const link = `${window.location.origin}/?oda=${code}`;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(link).then(
          () => showToast('Davet linki kopyalandı! Arkadaşına gönder.'),
          () => showToast(`Link: ${link}`)
        );
      } else {
        showToast(`Link: ${link}`);
      }
      break;
    }

    case 'copy_room_code': {
      sound.playTap();
      const code = ui.onlineRoom?.code;
      if (!code) break;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(code).then(
          () => showToast(`Oda kodu (${code}) kopyalandı!`),
          () => showToast(`Oda kodu: ${code}`)
        );
      } else {
        showToast(`Oda kodu: ${code}`);
      }
      break;
    }
  }
});

// Optional silent desktop keyboard support (never required; primary interaction is click/tap)
window.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (ui.screen !== 'local_game' && ui.screen !== 'online_game') return;
  const upper = e.key.toLocaleUpperCase('tr-TR');
  if (TR_LETTERS.has(upper)) {
    submitLetterGuess(upper);
  }
});

let resizeTimer = null;
window.addEventListener('resize', () => {
  if (ui.screen === 'local_game' || ui.screen === 'online_game') {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(render, 120);
  }
});

render();
