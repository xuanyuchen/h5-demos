import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BATTERY_X,
  BATTERY_Y,
  SURVIVE_GOAL_SEC,
  createActionGame,
  startActionGame,
  spawnEntity,
  hitAtPoint,
  stepActionGame,
  evaluateActionResult
} from '../battery-1pct/engine.js';

const fixedRng = () => 0.1;

test('action game spawns enemy popups and smashing them increments combo and score', () => {
  let s = startActionGame();
  s = spawnEntity(s, fixedRng);
  assert.equal(s.entities.length, 1);
  const target = s.entities[0];
  assert.equal(target.kind, 'enemy');

  s = hitAtPoint(s, target.x, target.y, fixedRng);
  assert.equal(s.entities.length, 0);
  assert.equal(s.smashed, 1);
  assert.equal(s.combo, 1);
  assert.ok(s.score > 0);
  assert.ok(s.particles.length > 0);
});

test('enemy hitting battery deals damage and can trigger blackout loss', () => {
  let s = startActionGame();
  s = {
    ...s,
    energy: 15,
    entities: [{
      uid: 99,
      id: 'shake_ad',
      kind: 'enemy',
      label: '摇一摇广告',
      color: '#ff3b30',
      radius: 34,
      vx: 0,
      vy: 100,
      x: BATTERY_X,
      y: BATTERY_Y - 10,
      damage: 24,
      deathReason: '被“摇一摇开屏广告”砸关机了',
      rot: 0,
      vrot: 0,
      wobblePhase: 0
    }]
  };

  s = stepActionGame(s, 0.1, fixedRng);
  assert.equal(s.status, 'lost');
  assert.equal(s.energy, 0);
  assert.ok(evaluateActionResult(s).summary.includes('摇一摇'));
});

test('surviving 30 seconds wins with S rank when no hits taken', () => {
  let s = startActionGame();
  s = { ...s, survived: SURVIVE_GOAL_SEC - 0.05, smashed: 18, maxCombo: 9, hitsTaken: 0, spawnTimer: 10 };
  s = stepActionGame(s, 0.1, fixedRng);
  assert.equal(s.status, 'won');
  assert.ok(evaluateActionResult(s).rank.includes('无伤通关'));
});
