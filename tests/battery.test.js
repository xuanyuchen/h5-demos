import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_TIME_SEC,
  MISSIONS,
  createBatteryGame,
  startGame,
  tickGame,
  resolvePopup,
  completeMetroMission,
  chooseRideExit,
  inputPlateDigit,
  evaluateBatteryResult
} from '../battery-1pct/engine.js';

const fixedRng = () => 0.25;

test('battery game starts at 45s and spawns popup after timer threshold (max 3)', () => {
  let s = startGame(createBatteryGame(fixedRng));
  assert.equal(s.status, 'playing');
  assert.equal(s.timeLeft, INITIAL_TIME_SEC);
  assert.equal(s.activePopup, null);

  // Should NOT spam popup at 3.5s
  s = tickGame(s, 3.5, fixedRng);
  assert.equal(s.activePopup, null);

  // Spawns first popup after 7.5s
  s = tickGame(s, 4.5, fixedRng);
  assert.ok(s.activePopup !== null, 'should spawn first popup after 7.5s');
  assert.equal(s.activePopup.id, 'shake_ad');
});

test('dismissing popup safely adds bonus; clicking trap penalizes and can lose', () => {
  let s = startGame(createBatteryGame(fixedRng));
  s = tickGame(s, 8.0, fixedRng);
  const before = s.timeLeft;
  s = resolvePopup(s, 'safe');
  assert.equal(s.activePopup, null);
  assert.equal(s.popupsDodged, 1);
  assert.ok(s.timeLeft > before);

  // Trigger second popup and hit trap with low time
  s = { ...s, timeLeft: 5.0, nextPopupIn: 0.1 };
  s = tickGame(s, 0.2, fixedRng);
  assert.ok(s.activePopup !== null);
  s = resolvePopup(s, 'trap');
  assert.equal(s.status, 'lost');
  assert.equal(s.timeLeft, 0);
  assert.ok(evaluateBatteryResult(s).summary.includes('重启'));
});

test('completing all 3 missions wins the game', () => {
  let s = startGame(createBatteryGame(fixedRng));
  s = completeMetroMission(s);
  assert.equal(s.missionIndex, 1);

  // Wrong exit costs 4s
  const beforeWrong = s.timeLeft;
  s = chooseRideExit(s, MISSIONS[1].exits[0]);
  assert.equal(s.missionIndex, 1);
  assert.equal(s.timeLeft, +(beforeWrong - 4.0).toFixed(2));

  // Correct exit advances to plate mission
  s = chooseRideExit(s, MISSIONS[1].correctExit);
  assert.equal(s.missionIndex, 2);

  // Enter correct 3 digits
  for (const ch of s.plate.tail3) {
    s = inputPlateDigit(s, ch);
  }
  assert.equal(s.status, 'won');
  assert.equal(s.completedMissions, 3);
  assert.equal(evaluateBatteryResult(s).rank, '1% 电量战神');
});
