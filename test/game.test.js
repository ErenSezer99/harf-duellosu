import test from 'node:test';
import assert from 'node:assert/strict';
import { WORD_BANK, TR_LETTERS, pickRandomWord, getDifficultyWeights } from '../shared/words.js';
import {
  MAX_ERRORS,
  createPlayer,
  createGame,
  makeGuess,
  startNextRound,
  getPublicGameState
} from '../shared/gameEngine.js';
import { createAppServer } from '../server.js';

test('WORD_BANK contains only valid Turkish uppercase letters', () => {
  assert.ok(WORD_BANK.length >= 200, 'Expected at least 200 words');
  for (const entry of WORD_BANK) {
    assert.ok(entry.word.length >= 3, `Word too short: ${entry.word}`);
    for (const ch of entry.word) {
      assert.ok(TR_LETTERS.has(ch), `Invalid letter "${ch}" in word "${entry.word}"`);
    }
  }
});

test('Progressive difficulty: harder words become more frequent in later rounds', () => {
  const w1 = getDifficultyWeights(1, 5);
  const wMid = getDifficultyWeights(3, 5);
  const wLast = getDifficultyWeights(5, 5);
  assert.ok(wLast[3] > wMid[3] && wMid[3] > w1[3], 'Hard weight should increase across rounds');
  assert.equal(wLast[1], 0, 'Final round should not pick easy words');

  // Verify sampling on final round never returns diff=1 and mostly returns diff=3
  let hardCount = 0;
  for (let i = 0; i < 60; i++) {
    const picked = pickRandomWord('karisik', new Set(), { round: 5, totalRounds: 5 });
    assert.notEqual(picked.diff, 1);
    if (picked.diff === 3) hardCount += 1;
  }
  assert.ok(hardCount >= 35, `Expected mostly hard words in final round, got ${hardCount}/60`);
});

test('Shared mode: single system word, turn rotation, scoring, and round completion', () => {
  const players = [createPlayer('p1', 0), createPlayer('p2', 1), createPlayer('p3', 2)];
  const game = createGame({ mode: 'shared', category: 'hayvanlar', totalRounds: 2, players });

  assert.equal(game.phase, 'playing');
  assert.equal(game.turnIdx, 0);
  const targetWord = game.sharedBoard.word;

  // Wrong guess rotates turn
  const wrongLetter = [...TR_LETTERS].find(l => !targetWord.includes(l));
  const resWrong = makeGuess(game, 'p1', wrongLetter);
  assert.equal(resWrong.ok, true);
  assert.equal(resWrong.result, 'wrong');
  assert.equal(game.sharedBoard.wrongCount, 1);
  assert.equal(game.turnIdx, 1);

  // Out of turn guess rejected
  assert.equal(makeGuess(game, 'p1', targetWord[0]).ok, false);

  // p2 solves the word
  for (const ch of new Set([...targetWord])) {
    const r = makeGuess(game, 'p2', ch);
    assert.equal(r.ok, true);
    assert.equal(r.result, 'correct');
  }

  assert.equal(game.phase, 'round_end');
  assert.equal(game.roundSummary.outcome, 'solved');
  assert.equal(game.roundSummary.winnerId, 'p2');
  assert.equal(game.roundSummary.word, targetWord);

  startNextRound(game);
  assert.equal(game.round, 2);
  assert.equal(game.phase, 'playing');
});

test('Race mode: identical mystery word, simultaneous guessing, independent lives, first solver wins', () => {
  const players = [createPlayer('a', 0), createPlayer('b', 1)];
  const game = createGame({ mode: 'race', category: 'sehirler', totalRounds: 1, players });

  assert.equal(game.phase, 'playing');
  assert.equal(game.raceBoards.a.word, game.raceBoards.b.word);
  const secretWord = game.raceBoards.a.word;

  // Both players can guess simultaneously without waiting for turns!
  const wrongLetters = [...TR_LETTERS].filter(l => !secretWord.includes(l));
  assert.equal(makeGuess(game, 'a', wrongLetters[0]).ok, true);
  assert.equal(makeGuess(game, 'b', secretWord[0]).ok, true);

  // Player A's wrong guess did NOT affect Player B's board
  assert.equal(game.raceBoards.a.wrongCount, 1);
  assert.equal(game.raceBoards.b.wrongCount, 0);

  // Anti-cheat: Player A cannot see Player B's guessed letters or the secret word
  const viewA = getPublicGameState(game, 'a');
  assert.equal(viewA.board.word, undefined);
  assert.equal(viewA.board.guessed.includes(secretWord[0]), false);
  assert.ok(viewA.raceProgress.b.revealedCount >= 1);

  // Player A exhausts all 6 lives -> locked out, but game keeps going for Player B!
  for (let i = 1; i < MAX_ERRORS; i++) {
    assert.equal(makeGuess(game, 'a', wrongLetters[i]).ok, true);
  }
  assert.equal(game.raceBoards.a.failed, true);
  assert.equal(game.phase, 'playing');
  assert.equal(makeGuess(game, 'a', secretWord[0]).ok, false);

  // Player B solves remaining letters -> immediately wins the round & game!
  for (const ch of new Set([...secretWord])) {
    if (!game.raceBoards.b.guessed.includes(ch)) {
      assert.equal(makeGuess(game, 'b', ch).ok, true);
    }
  }
  assert.equal(game.phase, 'game_over');
  assert.equal(game.roundSummary.outcome, 'solved');
  assert.equal(game.roundSummary.winnerId, 'b');
  assert.equal(game.roundSummary.word, secretWord);
});

test('WebSocket online room flow: simultaneous Race mode with 2 live clients', async () => {
  const { httpServer, wss } = createAppServer();
  await new Promise(resolve => httpServer.listen(0, '127.0.0.1', resolve));
  const port = httpServer.address().port;
  const wsUrl = `ws://127.0.0.1:${port}`;

  function connectClient() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const queue = [];
      const waiters = [];
      ws.addEventListener('message', ev => {
        const data = JSON.parse(ev.data);
        if (waiters.length > 0) waiters.shift()(data);
        else queue.push(data);
      });
      ws.nextMsg = () => {
        if (queue.length > 0) return Promise.resolve(queue.shift());
        return new Promise(res => waiters.push(res));
      };
      ws.addEventListener('open', () => resolve(ws));
      ws.addEventListener('error', reject);
    });
  }

  let c1, c2;
  try {
    c1 = await connectClient();
    c2 = await connectClient();

    // Host creates room in race mode
    c1.send(JSON.stringify({
      type: 'create_room',
      name: 'Tilki',
      settings: { mode: 'race', category: 'sehirler', totalRounds: 2 }
    }));
    const created = await c1.nextMsg();
    const code = created.room.code;
    assert.equal(code.length, 4);

    // Guest joins
    c2.send(JSON.stringify({ type: 'join_room', code, name: 'Panda' }));
    await Promise.all([c1.nextMsg(), c2.nextMsg()]);

    // Host starts game -> immediately 'playing' (no card selection!)
    c1.send(JSON.stringify({ type: 'start_game' }));
    const [s1Start, s2Start] = await Promise.all([c1.nextMsg(), c2.nextMsg()]);
    assert.equal(s1Start.room.game.mode, 'race');
    assert.equal(s1Start.room.game.phase, 'playing');
    assert.equal(s1Start.room.game.board.wordLength, s2Start.room.game.board.wordLength);

    // Both clients guess simultaneously (even c2 guesses first!)
    c2.send(JSON.stringify({ type: 'guess', letter: 'A' }));
    const [s1AfterC2, s2AfterC2] = await Promise.all([c1.nextMsg(), c2.nextMsg()]);
    assert.ok(s2AfterC2.room.game.board.guessed.includes('A'));
    assert.equal(s1AfterC2.room.game.board.guessed.includes('A'), false);

    c1.send(JSON.stringify({ type: 'guess', letter: 'E' }));
    const [s1AfterC1, s2AfterC1] = await Promise.all([c1.nextMsg(), c2.nextMsg()]);
    assert.ok(s1AfterC1.room.game.board.guessed.includes('E'));
    assert.equal(s2AfterC1.room.game.board.guessed.includes('E'), false);
  } finally {
    if (c1) c1.close();
    if (c2) c2.close();
    wss.close();
    await new Promise(resolve => httpServer.close(resolve));
  }
});
