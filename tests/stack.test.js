import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORLD_W,
  getComboTier,
  selectBlockTemplate,
  startStackGame,
  dropCurrentBlock,
  stepStackGame,
  evaluateStackResult
} from '../cyber-stack/engine.js';

const fixedRng = () => 0.3;

test('progressive combo tiers escalate from tier 1 to overdrive (3) to godmode (5+)', () => {
  assert.equal(getComboTier(1).tier, 1);
  assert.equal(getComboTier(2).tier, 2);
  assert.equal(getComboTier(3).tier, 3);
  assert.equal(getComboTier(3).mult, 2);
  assert.equal(getComboTier(5).tier, 4);
  assert.equal(getComboTier(5).mult, 3);
});

test('block scheduler injects tall narrow hard block at floor 3 and wide easy stabilizer at floor 4', () => {
  const hard = selectBlockTemplate(3, 3);
  assert.equal(hard.id, 'tall_cup');
  assert.equal(hard.diff, 'hard');
  assert.equal(hard.scoreMult, 2);
  assert.ok(hard.w <= 120 && hard.h >= 190);

  const easy = selectBlockTemplate(4, 4);
  assert.equal(easy.id, 'wide_pad');
  assert.equal(easy.diff, 'easy');
  assert.ok(easy.w >= 270);
});

test('dropping 5 consecutive centered blocks triggers godmode bolts and high score', () => {
  let s = startStackGame();
  for (let floor = 0; floor < 5; floor++) {
    s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
    s = dropCurrentBlock(s);
    for (let i = 0; i < 45 && s.floors === floor; i++) {
      s = stepStackGame(s, 0.03, fixedRng);
    }
    assert.equal(s.floors, floor + 1);
  }
  assert.equal(s.combo, 5);
  assert.ok(s.bolts.length >= 2, 'godmode should trigger double lightning bolts');
  assert.ok(s.score >= 1500);
});

test('dropping block far off-center topples and ends game', () => {
  let s = startStackGame();
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 45 && s.floors === 0; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.floors, 1);

  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 + 240 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 45 && s.status === 'playing'; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.status, 'lost');
  assert.ok(s.fallingBlock !== null);
  assert.ok(evaluateStackResult(s).rank.includes('塌房'));
});
