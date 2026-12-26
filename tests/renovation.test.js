import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROOMS,
  MAX_PEACE,
  SUPER_CHARGE_NEEDED,
  createRenovationGame,
  startRenovationGame,
  findRoomAt,
  tapRoom,
  triggerSuperBlast,
  triggerEarplugs,
  stepRenovationGame,
  evaluateRenovationResult
} from '../renovation-hunt/engine.js';

const fixedRng = () => 0.2;

test('15 rooms grid maps exact coordinates and findRoomAt hits room 501', () => {
  assert.equal(ROOMS.length, 15);
  assert.equal(ROOMS[0].id, '501');
  assert.equal(ROOMS[14].id, '103');
  const hit = findRoomAt(185, 580);
  assert.ok(hit !== null);
  assert.equal(hit.id, '501');
});

test('tapping worker awards score, combo, and charges super blast', () => {
  let s = startRenovationGame();
  s = {
    ...s,
    occupants: [{ uid: 1, roomIndex: 0, kind: 'worker', ttl: 2.0, maxTtl: 2.0, age: 0, waveCooldown: 0.5 }]
  };
  s = tapRoom(s, 0, fixedRng);
  assert.equal(s.occupants.length, 0);
  assert.equal(s.caught, 1);
  assert.equal(s.combo, 1);
  assert.equal(s.superCharge, 1);
  assert.ok(s.score >= 125);
});

test('tapping cat or auntie spawns grandpa + flying slipper and drains peace', () => {
  let s = startRenovationGame();
  s = {
    ...s,
    occupants: [{ uid: 2, roomIndex: 4, kind: 'cat', ttl: 2.0, maxTtl: 2.0, age: 0, waveCooldown: 0.5 }]
  };
  s = tapRoom(s, 4, fixedRng);
  assert.equal(s.mistakes, 1);
  assert.equal(s.peace, MAX_PEACE - 22);
  assert.equal(s.slippers.length, 1);
  assert.equal(s.occupants[0].kind, 'grandpa');
});

test('super blast clears all active workers and earplugs prevent peace loss', () => {
  let s = startRenovationGame();
  s = triggerEarplugs(s);
  assert.equal(s.earplugsLeft, 0);
  assert.equal(s.earplugsTimer, 5.0);

  s = {
    ...s,
    superCharge: SUPER_CHARGE_NEEDED,
    occupants: [
      { uid: 1, roomIndex: 0, kind: 'worker', ttl: 2.0, maxTtl: 2.0, age: 0, waveCooldown: 0.5 },
      { uid: 2, roomIndex: 1, kind: 'worker', ttl: 2.0, maxTtl: 2.0, age: 0, waveCooldown: 0.5 },
      { uid: 3, roomIndex: 2, kind: 'auntie', ttl: 2.0, maxTtl: 2.0, age: 0, waveCooldown: 0.5 }
    ]
  };
  s = triggerSuperBlast(s, fixedRng);
  assert.equal(s.superCharge, 0);
  assert.equal(s.caught, 2);
  assert.equal(s.occupants.length, 1);
  assert.equal(s.occupants[0].kind, 'auntie');

  // Finishing timer wins
  s = { ...s, timeLeft: 0.05, caught: 15, mistakes: 0, spawnTimer: 10 };
  s = stepRenovationGame(s, 0.1, fixedRng);
  assert.equal(s.status, 'won');
  assert.ok(evaluateRenovationResult(s).rank.includes('S级'));
});
