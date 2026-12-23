import {
  TR_LETTERS,
  pickRandomWord,
  getCategoryLabel
} from './words.js';

export const MAX_ERRORS = 6;
export const POINTS_PER_LETTER = 15;
export const STREAK_BONUS = 5;
export const SOLVE_BONUS_SHARED = 40;
export const SOLVE_BONUS_RACE = 50;
export const HARD_WORD_BONUS = 15;
export const HANG_PENALTY_SHARED = 15;

export const PRESET_PROFILES = [
  { name: 'Tilki', avatar: '🦊', color: '#c85a32' },
  { name: 'Panda', avatar: '🐼', color: '#2d6a4f' },
  { name: 'Baykuş', avatar: '🦉', color: '#b58320' },
  { name: 'Kedi', avatar: '🐱', color: '#5a5f9e' },
  { name: 'Kirpi', avatar: '🦔', color: '#b0486c' },
  { name: 'Aslan', avatar: '🦁', color: '#2c7a7b' },
  { name: 'Ahtapot', avatar: '🐙', color: '#8f4c2f' },
  { name: 'Kurbağa', avatar: '🐸', color: '#3b7a57' }
];

export function createPlayer(id, profileIdx = 0, overrides = {}) {
  const preset = PRESET_PROFILES[profileIdx % PRESET_PROFILES.length];
  return {
    id,
    name: overrides.name || preset.name,
    avatar: overrides.avatar || preset.avatar,
    color: overrides.color || preset.color,
    score: 0,
    wins: 0
  };
}

function createEmptyBoard(wordEntry) {
  return {
    word: wordEntry.word,
    category: wordEntry.category,
    categoryLabel: getCategoryLabel(wordEntry.category),
    diff: wordEntry.diff || 2,
    guessed: [],
    wrongCount: 0,
    streak: 0,
    lastGuess: null,
    lastResult: null,
    completed: false,
    failed: false
  };
}

export function createGame({
  mode = 'shared',
  category = 'karisik',
  totalRounds = 3,
  players = []
}) {
  if (!['shared', 'race'].includes(mode)) {
    throw new Error('Geçersiz oyun modu');
  }
  if (players.length < 2 || players.length > 6) {
    throw new Error('Oyun 2 ile 6 oyuncu arasında oynanır');
  }

  const game = {
    mode, // 'shared' (Sıra Tabanlı Ortak Tahta) | 'race' (Eşzamanlı Hız Yarışı)
    category,
    totalRounds: Math.max(1, Math.min(10, Number(totalRounds) || 3)),
    round: 0,
    phase: 'idle', // 'playing' | 'round_end' | 'game_over'
    players: players.map(p => ({ ...p, score: 0, wins: 0 })),
    turnIdx: 0,
    streak: 0,
    usedWords: new Set(),
    sharedBoard: null,
    raceWordEntry: null,
    raceBoards: null,
    roundSummary: null,
    lastEvent: null
  };

  startNextRound(game);
  return game;
}

export function startNextRound(game) {
  if (game.round >= game.totalRounds) {
    game.phase = 'game_over';
    return game;
  }

  game.round += 1;
  game.streak = 0;
  game.roundSummary = null;
  game.lastEvent = null;
  game.turnIdx = (game.round - 1) % game.players.length;

  const entry = pickRandomWord(game.category, game.usedWords, {
    round: game.round,
    totalRounds: game.totalRounds
  });
  game.usedWords.add(entry.word);

  if (game.mode === 'shared') {
    game.sharedBoard = createEmptyBoard(entry);
    game.raceWordEntry = null;
    game.raceBoards = null;
  } else {
    // Race mode: everyone gets the EXACT SAME random secret word simultaneously
    game.sharedBoard = null;
    game.raceWordEntry = entry;
    game.raceBoards = {};
    for (const p of game.players) {
      game.raceBoards[p.id] = createEmptyBoard(entry);
    }
  }

  game.phase = 'playing';
  return game;
}

function isWordSolved(word, guessedList) {
  const set = new Set(guessedList);
  for (const ch of word) {
    if (!set.has(ch)) return false;
  }
  return true;
}

export function makeGuess(game, playerId, letter) {
  if (game.phase !== 'playing') {
    return { ok: false, error: 'Oyun şu an tahmin aşamasında değil.' };
  }
  if (!TR_LETTERS.has(letter)) {
    return { ok: false, error: 'Geçersiz Türkçe harf.' };
  }

  if (game.mode === 'shared') {
    return makeSharedGuess(game, playerId, letter);
  }
  return makeRaceGuess(game, playerId, letter);
}

function makeSharedGuess(game, playerId, letter) {
  const activePlayer = game.players[game.turnIdx];
  if (!activePlayer || activePlayer.id !== playerId) {
    return { ok: false, error: 'Şu an sıra sende değil.' };
  }

  const board = game.sharedBoard;
  if (board.guessed.includes(letter)) {
    return { ok: false, error: 'Bu harf zaten seçildi.' };
  }

  board.guessed.push(letter);
  board.lastGuess = letter;

  const occurrences = [...board.word].filter(ch => ch === letter).length;

  if (occurrences > 0) {
    board.lastResult = 'correct';
    game.streak += 1;
    board.streak = game.streak;
    const streakBonus = game.streak >= 2 ? STREAK_BONUS : 0;
    const gained = occurrences * POINTS_PER_LETTER + streakBonus;
    activePlayer.score += gained;

    const solved = isWordSolved(board.word, board.guessed);
    if (solved) {
      board.completed = true;
      const bonus = SOLVE_BONUS_SHARED + (board.diff === 3 ? HARD_WORD_BONUS : 0);
      activePlayer.score += bonus;
      activePlayer.wins += 1;
      game.phase = game.round >= game.totalRounds ? 'game_over' : 'round_end';

      game.roundSummary = {
        outcome: 'solved',
        winnerId: activePlayer.id,
        winnerName: activePlayer.name,
        winnerAvatar: activePlayer.avatar,
        bonus,
        hardBonus: board.diff === 3 ? HARD_WORD_BONUS : 0,
        word: board.word,
        categoryLabel: board.categoryLabel
      };

      game.lastEvent = {
        type: 'solved',
        playerId: activePlayer.id,
        playerName: activePlayer.name,
        letter,
        gained: gained + bonus
      };
    } else {
      game.lastEvent = {
        type: 'correct',
        playerId: activePlayer.id,
        playerName: activePlayer.name,
        letter,
        occurrences,
        gained,
        streak: game.streak
      };
    }

    return { ok: true, result: 'correct', gained, solved };
  }

  // Wrong letter
  board.lastResult = 'wrong';
  board.wrongCount += 1;
  game.streak = 0;
  board.streak = 0;

  if (board.wrongCount >= MAX_ERRORS) {
    board.failed = true;
    activePlayer.score = Math.max(0, activePlayer.score - HANG_PENALTY_SHARED);
    game.phase = game.round >= game.totalRounds ? 'game_over' : 'round_end';

    game.roundSummary = {
      outcome: 'hanged',
      failedById: activePlayer.id,
      failedByName: activePlayer.name,
      penalty: HANG_PENALTY_SHARED,
      word: board.word,
      categoryLabel: board.categoryLabel
    };

    game.lastEvent = {
      type: 'hanged',
      playerId: activePlayer.id,
      playerName: activePlayer.name,
      letter
    };
    return { ok: true, result: 'wrong', hanged: true };
  }

  game.turnIdx = (game.turnIdx + 1) % game.players.length;
  game.lastEvent = {
    type: 'wrong',
    playerId: activePlayer.id,
    playerName: activePlayer.name,
    letter,
    nextPlayerId: game.players[game.turnIdx].id,
    nextPlayerName: game.players[game.turnIdx].name
  };
  return { ok: true, result: 'wrong', hanged: false };
}

function makeRaceGuess(game, playerId, letter) {
  const player = game.players.find(p => p.id === playerId);
  const board = game.raceBoards?.[playerId];
  if (!player || !board) {
    return { ok: false, error: 'Oyuncu tahtası bulunamadı.' };
  }
  if (board.failed) {
    return { ok: false, error: 'Bu tur için hakkın tükendi.' };
  }
  if (board.guessed.includes(letter)) {
    return { ok: false, error: 'Bu harf zaten seçildi.' };
  }

  board.guessed.push(letter);
  board.lastGuess = letter;

  const occurrences = [...board.word].filter(ch => ch === letter).length;

  if (occurrences > 0) {
    board.lastResult = 'correct';
    board.streak += 1;
    const streakBonus = board.streak >= 2 ? STREAK_BONUS : 0;
    const gained = occurrences * POINTS_PER_LETTER + streakBonus;
    player.score += gained;

    const solved = isWordSolved(board.word, board.guessed);
    if (solved) {
      board.completed = true;
      const bonus = SOLVE_BONUS_RACE + (board.diff === 3 ? HARD_WORD_BONUS : 0);
      player.score += bonus;
      player.wins += 1;
      game.phase = game.round >= game.totalRounds ? 'game_over' : 'round_end';

      game.roundSummary = {
        outcome: 'solved',
        winnerId: player.id,
        winnerName: player.name,
        winnerAvatar: player.avatar,
        bonus,
        hardBonus: board.diff === 3 ? HARD_WORD_BONUS : 0,
        word: board.word,
        categoryLabel: board.categoryLabel
      };

      game.lastEvent = {
        type: 'solved',
        playerId: player.id,
        playerName: player.name,
        letter,
        gained: gained + bonus
      };
    } else {
      game.lastEvent = {
        type: 'correct',
        playerId: player.id,
        playerName: player.name,
        letter,
        occurrences,
        gained,
        streak: board.streak
      };
    }

    return { ok: true, result: 'correct', gained, solved };
  }

  // Wrong letter in race mode: only hurts this player's own board
  board.lastResult = 'wrong';
  board.wrongCount += 1;
  board.streak = 0;

  if (board.wrongCount >= MAX_ERRORS) {
    board.failed = true;
    const everyoneFailed = game.players.every(p => game.raceBoards[p.id].failed);

    if (everyoneFailed) {
      game.phase = game.round >= game.totalRounds ? 'game_over' : 'round_end';
      game.roundSummary = {
        outcome: 'all_hanged',
        word: board.word,
        categoryLabel: board.categoryLabel
      };
    }

    game.lastEvent = {
      type: 'hanged',
      playerId: player.id,
      playerName: player.name,
      letter,
      allFailed: everyoneFailed
    };
    return { ok: true, result: 'wrong', hanged: true, allFailed: everyoneFailed };
  }

  game.lastEvent = {
    type: 'wrong',
    playerId: player.id,
    playerName: player.name,
    letter
  };
  return { ok: true, result: 'wrong', hanged: false };
}

export function getBoardPublicView(board, revealFullWord = false) {
  if (!board) return null;
  const guessedSet = new Set(board.guessed);
  const slots = [...board.word].map(ch => (revealFullWord || guessedSet.has(ch) ? ch : null));
  const revealedCount = [...board.word].filter(ch => guessedSet.has(ch)).length;
  const wrongLetters = board.guessed.filter(l => !board.word.includes(l));
  const correctLetters = board.guessed.filter(l => board.word.includes(l));

  return {
    slots,
    wordLength: board.word.length,
    revealedCount,
    category: board.category,
    categoryLabel: board.categoryLabel,
    diff: board.diff,
    guessed: [...board.guessed],
    correctLetters,
    wrongLetters,
    wrongCount: board.wrongCount,
    maxErrors: MAX_ERRORS,
    streak: board.streak || 0,
    lastGuess: board.lastGuess,
    lastResult: board.lastResult,
    completed: board.completed,
    failed: board.failed,
    ...(revealFullWord ? { word: board.word } : {})
  };
}

/**
 * Returns a sanitized snapshot tailored to a specific online viewer (or null for local trusted view).
 */
export function getPublicGameState(game, viewerPlayerId = null) {
  const revealAll = game.phase === 'round_end' || game.phase === 'game_over';
  const activePlayer = game.mode === 'shared' ? (game.players[game.turnIdx] || null) : null;

  const base = {
    mode: game.mode,
    category: game.category,
    categoryLabel: getCategoryLabel(game.category),
    round: game.round,
    totalRounds: game.totalRounds,
    phase: game.phase,
    players: game.players.map(p => ({ ...p })),
    turnIdx: game.turnIdx,
    activePlayerId: activePlayer ? activePlayer.id : null,
    streak: game.streak,
    roundSummary: game.roundSummary,
    lastEvent: game.lastEvent,
    leaderboard: [...game.players].sort((a, b) => b.score - a.score || b.wins - a.wins)
  };

  if (game.mode === 'shared') {
    base.board = getBoardPublicView(game.sharedBoard, revealAll);
  } else {
    // Race mode: viewer only sees their own full board + live progress counters for everyone
    const targetId = viewerPlayerId || game.players[0]?.id;
    base.board = getBoardPublicView(game.raceBoards[targetId], revealAll);
    base.raceProgress = {};
    for (const p of game.players) {
      const b = game.raceBoards[p.id];
      const guessedSet = new Set(b.guessed);
      const revealedCount = [...b.word].filter(ch => guessedSet.has(ch)).length;
      base.raceProgress[p.id] = {
        revealedCount,
        wordLength: b.word.length,
        wrongCount: b.wrongCount,
        maxErrors: MAX_ERRORS,
        failed: b.failed,
        completed: b.completed
      };
    }
  }

  return base;
}
