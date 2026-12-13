// Combat state + rules. Pure-ish helpers; main.js drives the UI and timing.
import { ENEMIES } from './enemies.js';
import { CARDS, cardFx } from './cards.js';

let uidSeq = 1;
export function makeCardInst(id, up = false) { return { uid: uidSeq++, id, up }; }

export function makeEnemy(rng, id, row, kind) {
  const base = ENEMIES[id];
  const scale = kind === 'boss' ? 1 : 1 + Math.max(0, row - 2) * 0.045;
  const hp = Math.round(base.hp * scale * (0.92 + rng.next() * 0.16));
  return {
    uid: uidSeq++, id, name: base.name, tier: base.tier, hue: base.hue, blurb: base.blurb,
    hp, maxHp: hp, block: 0, strength: 0, burn: 0, weak: 0, vuln: 0,
    moveIdx: rng.int(0, base.moves.length - 1), intent: null, charged: null,
    summoned: false, enraged: false, flash: 0,
  };
}
export function chooseIntent(rng, e) {
  const moves = ENEMIES[e.id].moves;
  if (e.charged) { e.intent = { kind:'attack', dmg: e.charged, label:'Snuffer falls!' }; e.charged = null; return e.intent; }
  // Boss phases: summon at 66%, enrage at 33%.
  if (e.tier === 'boss' && !e.summoned && e.hp <= e.maxHp * 0.66) {
    e.intent = { kind:'summon', label:'Calls the drowned' }; return e.intent;
  }
  if (e.tier === 'boss' && !e.enraged && e.hp <= e.maxHp * 0.33) {
    e.intent = { kind:'buff', str:4, label:'The dark takes him' }; e.enraged = true; return e.intent;
  }
  e.moveIdx = (e.moveIdx + rng.int(1, 2)) % moves.length;
  e.intent = moves[e.moveIdx];
  return e.intent;
}
// Damage after Weak (attacker -25%) and Vulnerable (target +50%).
export function calcDamage(base, attacker, target) {
  let d = base + (attacker.strength || 0);
  if (attacker.weak > 0) d = Math.floor(d * 0.75);
  if (target && target.vuln > 0) d = Math.floor(d * 1.5);
  return Math.max(0, d);
}
// Apply damage through block. Returns {dealt, blocked, killed}.
export function dealDamage(target, amount) {
  const blocked = Math.min(target.block || 0, amount);
  target.block = (target.block || 0) - blocked;
  const dealt = amount - blocked;
  target.hp -= dealt;
  return { dealt, blocked, killed: target.hp <= 0 };
}
export function createCombat(rng, run, enemyIds, kind, row) {
  const deck = rng.shuffle(run.deck.map(c => makeCardInst(c.id, c.up)));
  const has = id => run.relics.includes(id);
  const c = {
    kind, row, turn: 0, energy: 3, maxEnergy: 3,
    block: has('oilcan') ? 8 : 0,
    strength: has('brasswick') ? 1 : 0,
    weak: 0, vuln: 0, burn: 0,
    drawPile: deck, hand: [], discard: [], exhaustPile: [],
    enemies: enemyIds.map(id => makeEnemy(rng, id, row, kind)),
    playedThisTurn: 0, attacksThisTurn: 0, firstCardFree: has('mirrorlamp'),
    powers: {}, selectedUid: null, busy: false, over: false, log: [],
  };
  if (has('bellclapper')) for (const e of c.enemies) if (e.tier !== 'normal') e.vuln += 2;
  return c;
}
export function drawCards(rng, c, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = rng.shuffle(c.discard); c.discard = [];
    }
    const card = c.drawPile.pop(); c.hand.push(card); drawn.push(card);
  }
  return drawn;
}
export function cardCost(c, inst) {
  if (c && c.firstCardFree) return 0;
  return CARDS[inst.id].cost;
}
export function describeFx(inst) { return cardFx(inst); }
