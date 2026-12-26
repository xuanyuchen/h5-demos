import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORLD_W,
  startStackGame,
  dropCurrentBlock,
  stepStackGame,
  evaluateStackResult
} from '../cyber-stack/engine.js';

const fixedRng = () => 0.3;

test('dropping centered block lands PERFECT, increments floor & combo, and spawns next block', () => {
  let s = startStackGame();
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 40 && s.floors === 0; i++) {
    s = stepStackGame(s, 0.03, fixedRng);
  }
  assert.equal(s.floors, 1);
  assert.equal(s.combo, 1);
  assert.ok(s.score >= 200);
  assert.ok(s.currentBlock !== null);
});

test('dropping block far off-center topples and ends game', () => {
  let s = startStackGame();
  // Land floor 1 centered
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 40 && s.floors === 0; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.floors, 1);

  // Drop floor 2 way off-center
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 + 240 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 40 && s.status === 'playing'; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.status, 'lost');
  assert.ok(s.fallingBlock !== null);
  assert.ok(evaluateStackResult(s).rank.includes('塌房'));
});
