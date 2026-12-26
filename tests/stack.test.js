import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORLD_W,
  MILESTONE_LIST,
  getHeightStage,
  getCareerRank,
  buildNearMissHint,
  pickNextBlockSpec,
  startStackGame,
  activateMagnet,
  dropCurrentBlock,
  stepStackGame
} from '../cyber-stack/engine.js';

const fixedRng = () => 0.1;

test('100-floor gentle arithmetic milestone curve spans 10 stages up to 100F', () => {
  assert.equal(MILESTONE_LIST.length, 10);
  assert.equal(MILESTONE_LIST[0].floor, 5);
  assert.equal(MILESTONE_LIST[1].floor, 11);
  assert.equal(MILESTONE_LIST[9].floor, 100);
  assert.equal(getHeightStage(0).stage, 0);
  assert.equal(getHeightStage(11).stage, 2);
  assert.equal(getHeightStage(100).stage, 10);
});

test('sawtooth scheduler enforces 0-4F confidence zone and 2-block breather after hard items', () => {
  // Floor 3 must stay calm normal
  const early = pickNextBlockSpec(3, 'box', 0, () => 0.05);
  assert.equal(early.tpl.diff, 'normal');
  assert.equal(early.windDir, 0);

  // Floor 6 unlocks slippery wide_monitor and triggers breather
  const slip = pickNextBlockSpec(6, 'box', 0, () => 0.05);
  assert.equal(slip.tpl.id, 'wide_monitor');
  assert.equal(slip.tpl.slippery, true);
  assert.equal(slip.triggersBreather, true);

  // During breather valley (breatherLeft > 0), guaranteed calm normal block
  const calm = pickNextBlockSpec(20, 'wide_monitor', 2, () => 0.05);
  assert.equal(calm.tpl.diff, 'normal');
  assert.equal(calm.windDir, 0);
});

test('magnet stabilizer rescues off-center drops for 3 consecutive blocks', () => {
  let s = startStackGame(fixedRng);
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 45 && s.floors === 0; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.floors, 1);

  s = activateMagnet(s);
  assert.equal(s.magnetActiveLeft, 3);
  s = { ...s, currentBlock: { ...s.currentBlock, x: WORLD_W / 2 + 160 } };
  s = dropCurrentBlock(s);
  for (let i = 0; i < 50 && s.floors === 1; i++) s = stepStackGame(s, 0.03, fixedRng);
  assert.equal(s.status, 'playing');
  assert.equal(s.floors, 2);
  assert.equal(s.magnetActiveLeft, 2);
});

test('near-miss hint and career rank progression calculate accurately', () => {
  assert.ok(buildNearMissHint(9, 10).includes('就差 1 层'));
  assert.ok(buildNearMissHint(12, 10).includes('新纪录 12 层'));
  const rank = getCareerRank(50);
  assert.equal(rank.title, 'Lv.3 摸鱼组长');
  assert.equal(rank.neededForNext, 50);
});
