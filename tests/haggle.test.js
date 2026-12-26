import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_BP,
  MAX_BP,
  createHaggleGame,
  pickReply,
  advanceToNextBuyer,
  evaluateHaggleResult
} from '../anti-haggle/engine.js';

test('blocking all 3 weirdos and accepting real buyer wins with S rank', () => {
  let s = createHaggleGame('handheld');
  assert.equal(s.bp, INITIAL_BP);

  // Buyer 1: sarcastic
  s = pickReply(s, 'sarcastic');
  assert.equal(s.awaitingNext, true);
  assert.equal(s.weirdosHandled, 1);
  s = advanceToNextBuyer(s);

  // Buyer 2: sarcastic
  s = pickReply(s, 'sarcastic');
  assert.equal(s.weirdosHandled, 2);
  s = advanceToNextBuyer(s);

  // Buyer 3: sarcastic
  s = pickReply(s, 'sarcastic');
  assert.equal(s.weirdosHandled, 3);
  s = advanceToNextBuyer(s);

  // Buyer 4 (real buyer): accept_polite
  s = pickReply(s, 'accept_polite');
  assert.equal(s.status, 'won');
  assert.equal(s.soldPrice, 1410);
  assert.ok(evaluateHaggleResult(s).rank.includes('出物老狐狸'));
});

test('being overly polite to all 3 lowballers causes blood pressure explosion', () => {
  let s = createHaggleGame('handheld');
  s = pickReply(s, 'polite'); // 85 + 35 = 120
  s = advanceToNextBuyer(s);
  s = pickReply(s, 'polite'); // 120 + 40 = 160
  s = advanceToNextBuyer(s);
  s = pickReply(s, 'polite'); // 160 + 45 -> 180 MAX_BP
  assert.equal(s.status, 'lost_bp');
  assert.equal(s.bp, MAX_BP);
  assert.equal(evaluateHaggleResult(s).rank, '血压爆表受害者');
});

test('using sarcasm on the real buyer scares them away', () => {
  let s = createHaggleGame('figure');
  for (let i = 0; i < 3; i++) {
    s = pickReply(s, 'nonsense');
    s = advanceToNextBuyer(s);
  }
  s = pickReply(s, 'sarcastic');
  assert.equal(s.status, 'lost_scared');
  assert.equal(evaluateHaggleResult(s).rank, '杀红眼误伤惨案');
});
