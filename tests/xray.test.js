import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateShopRound,
  moveLens,
  captureAtLens,
  submitVerdict,
  stepXrayGame,
  getInspectorRank
} from '../xray-shop/engine.js';

const fixedRng = () => 0.1; // < 0.32 -> Round 2+ becomes Good Shop

test('round 1 is always a Black Shop; capturing clues and sealing gives S/A win', () => {
  let s = generateShopRound(1, () => 0.5);
  assert.equal(s.isGoodShop, false);
  assert.equal(s.items.length, 3);

  for (const it of s.items) {
    s = moveLens(s, it.x, it.y);
    s = captureAtLens(s, () => 0.5);
  }
  s = submitVerdict(s, 'seal', () => 0.5);
  assert.equal(s.status, 'resolved');
  assert.equal(s.verdictCorrect, true);
  assert.equal(s.stampText, '依法查封');
  assert.equal(s.verdictGrade, 'S');
});

test('good shop twist rewards medal and punishes wrongful sealing', () => {
  let good = generateShopRound(2, fixedRng);
  assert.equal(good.isGoodShop, true);
  for (const it of good.items) {
    good = moveLens(good, it.x, it.y);
    good = captureAtLens(good, fixedRng);
  }
  const wrongSeal = submitVerdict(good, 'seal', fixedRng);
  assert.equal(wrongSeal.verdictCorrect, false);
  assert.equal(wrongSeal.stampText, '误封好店');

  const rightMedal = submitVerdict(good, 'medal', fixedRng);
  assert.equal(rightMedal.verdictCorrect, true);
  assert.equal(rightMedal.stampText, '良心好店');
});

test('timeout ends raid and inspector rank progresses properly', () => {
  let s = generateShopRound(1, () => 0.5);
  s = { ...s, timeLeft: 0.05 };
  s = stepXrayGame(s, 0.1);
  assert.equal(s.status, 'resolved');
  assert.equal(s.verdict, 'timeout');
  assert.equal(getInspectorRank(4).title, 'Lv.2 暗访专员');
});
