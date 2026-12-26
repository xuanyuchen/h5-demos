import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORLD_W,
  getHeightStage,
  pickNextBlock,
  startStackGame,
  activateMagnet,
  dropCurrentBlock,
  stepStackGame,
  evaluateStackResult
} from '../cyber-stack/engine.js';

const fixedRng = () => 0.1;

test('height stages evolve at 5, 10, 15, and 20 floors', () => {
  assert.equal(getHeightStage(0).stage, 0);
  assert.equal(getHeightStage(5).stage, 1);
  assert.equal(getHeightStage(10).stage, 2);
  assert.equal(getHeightStage(15).stage, 3);
  assert.equal(getHeightStage(20).stage, 4);
});

test('pickNextBlock never repeats same item twice in a row and includes tall_pc & wide_monitor', () => {
  const b1 = pickNextBlock(4, 'box', () => 0.05); // tall_pc
  assert.equal(b1.id, 'tall_pc');
  const b2 = pickNextBlock(4, 'tall_pc', () => 0.05); // cannot repeat tall_pc
  assert.notEqual(b2.id, 'tall_pc');
  const b3 = pickNextBlock(4, 'box', () => 0.30); // wide_monitor
  assert.equal(b3.id, 'wide_monitor');
});

test('magnet stabilizer rescues off-center drops for 3 consecutive blocks', () => {
  let s = startStackGame(fixedRng);
  // Land floor 1 centered
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 45 && s.floors === 0; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.floors, 1);

  // Activate magnet stabilizer (starts with 1 item -> 3 drops)
  s = activateMagnet(s);
  assert.equal(s.magnetItems, 0);
  assert.equal(s.magnetActiveLeft, 3);

  // Drop significantly off-center — normally would topple, magnet rescues & snaps centered!
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 + 160 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 50 && s.floors === 1; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.status, 'playing');
  assert.equal(s.floors, 2);
  assert.equal(s.magnetActiveLeft, 2);
});

test('reaching floor 5 triggers milestone banner and grants +1 magnet item', () => {
  let s = startStackGame(fixedRng);
  for (let f = 0; f < 5; f++) {
    s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
    s = dropCurrentBlock(s);
    for (let i = 0; i < 50 && s.floors === f; i++) s = stepStackGame(s, 0.03, fixedRng);
  }
  assert.equal(s.floors, 5);
  assert.ok(s.milestoneBanner !== null);
  assert.ok(s.milestoneBanner.title.includes('5 层'));
  assert.ok(s.magnetItems >= 2);
});

test('dropping far off-center without magnet topples and ends game', () => {
  let s = startStackGame(fixedRng);
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 45 && s.floors === 0; i++) s = stepStackGame(s, 0.03, fixedRng);

  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 + 240 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 50 && s.status === 'playing'; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.status, 'lost');
  assert.ok(evaluateStackResult(s).rank.includes('塌房'));
});
