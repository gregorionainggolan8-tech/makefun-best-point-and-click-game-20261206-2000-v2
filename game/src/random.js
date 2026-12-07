// A small seeded number source (mulberry32): the same seed gives the same decorative
// sparkle and dust, which is what makes the screenshot scenes repeatable.
//
// The scrambling is written as one helper applied twice, so the sequence is the classic
// one: add the golden constant, stir the bits, and scale the result into [0, 1).

export function seededRandom(seed) {
  let state = seed | 0;

  const stir = (value, shift, factor) => Math.imul(value ^ (value >>> shift), factor | value);

  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = stir(state, 15, 1);
    mixed = (mixed + stir(mixed, 7, 61)) ^ mixed;
    const spread = mixed ^ (mixed >>> 14);
    return (spread >>> 0) / 4294967296;
  };
}
