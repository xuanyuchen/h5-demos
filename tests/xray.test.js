import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLUES,
  startXrayGame,
  moveLens,
  captureClueAtLens,
  slamSealStamp,
  stepXrayGame
} from '../xray-shop/engine.js';

const fixedRng = () => 0.25;

test('moving X-ray lens over clue detects hover and capturing all 4 unlocks seal stamp', () => {
  let s = startXrayGame();
  for (let i = 0; i < CLUES.length; i++) {
    const c = CLUES[i];
    s = moveLens(s, c.x, c.y);
    assert.equal(s.hoveredClueId, c.id);
    s = captureClueAtLens(s, fixedRng);
    assert.equal(s.foundIds.length, i + 1);
  }
  assert.equal(s.status, 'ready_to_seal');

  s = slamSealStamp(s, fixedRng);
  assert.equal(s.status, 'sealed');
  assert.ok(s.stampScale > 1);

  s = stepXrayGame(s, 0.6);
  assert.equal(s.revealProgress, 1);
});
