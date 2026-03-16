const { WORDS, getShuffledWords } = require('../words');

test('WORDS has exactly 100 entries', () => {
  expect(WORDS).toHaveLength(100);
});

test('WORDS has no duplicates', () => {
  expect(new Set(WORDS).size).toBe(100);
});

test('getShuffledWords returns all 100 words', () => {
  const shuffled = getShuffledWords();
  expect(shuffled).toHaveLength(100);
  expect(new Set(shuffled).size).toBe(100);
});

test('getShuffledWords returns a different order each time (with high probability)', () => {
  const a = getShuffledWords();
  const b = getShuffledWords();
  expect(a.join(',')).not.toBe(b.join(','));
});

test('getShuffledWords does not mutate WORDS', () => {
  const original = [...WORDS];
  getShuffledWords();
  expect(WORDS).toEqual(original);
});
