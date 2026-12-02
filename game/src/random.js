// Seeded chance (splitmix32): the same seed always grows the same garden, so a
// screenshot scene and a replayed year play out identically.
export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    next() {
      state = (state + 0x9e3779b9) >>> 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
      z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
      z ^= z >>> 15;
      return (z >>> 0) / 4294967296;
    },
    chance(p) {
      return this.next() < p;
    },
    whole(n) {
      return Math.floor(this.next() * n);
    },
    pick(list) {
      return list[this.whole(list.length)];
    },
  };
}
