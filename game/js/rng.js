// Deterministic seeded RNG (mulberry32). The whole run — map, rewards,
// enemy intents — derives from one seed so runs are shareable via ?seed=.
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export class Rng {
  constructor(seed) { this.s = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0 || 1; }
  next() {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); } // inclusive
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  weighted(pairs) { // [[value, weight], ...]
    let total = 0; for (const [, w] of pairs) total += w;
    let r = this.next() * total;
    for (const [v, w] of pairs) { r -= w; if (r <= 0) return v; }
    return pairs[pairs.length - 1][0];
  }
}
export function randomSeedWord(rng) {
  const a = ['amber','brine','cinder','drowned','ember','foggy','gloam','hollow','lantern','marsh','moth','silt','stair','tide','wick'];
  const b = ['bell','chalk','flame','frog','gate','keeper','oil','reed','thread','tower','veil','well'];
  return rng.pick(a) + '-' + rng.pick(b) + '-' + rng.int(10, 99);
}
