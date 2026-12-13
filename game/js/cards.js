// Card catalogue. Effects are data; combat.js interprets them.
// Fields: cost, type, target ('enemy'|'self'|'all'|'none'), dmg, hits, block,
// draw, energy, burn (damage over time), weak, vuln, strength, heal, exhaust,
// retain, power (id), bonusBurn (extra dmg if target burning), perPlayed
// (extra dmg per card already played this turn), blockPerPlayed, gold.
const C = (id, name, cost, type, rarity, art, text, fx, up) =>
  ({ id, name, cost, type, rarity, art, text, fx, up: up || {} });

export const CARDS = {};
function def(c) { CARDS[c.id] = c; }

// ---- starter ----
def(C('strike','Lantern Jab',1,'attack','starter','🏮','Deal 6 damage.',{dmg:6,target:'enemy'},{dmg:9}));
def(C('guard','Oilskin Guard',1,'skill','starter','🛡️','Gain 5 Block.',{block:5,target:'self'},{block:8}));
def(C('spark','Wick Spark',0,'attack','starter','✨','Deal 3 damage. Apply 1 Burn.',{dmg:3,burn:1,target:'enemy'},{dmg:4,burn:2}));
def(C('chalk','Chalk Line',1,'skill','starter','✏️','Gain 4 Block. Draw 1 card.',{block:4,draw:1,target:'self'},{block:6,draw:1}));
export const STARTER_DECK = ['strike','strike','strike','strike','guard','guard','guard','spark','spark','chalk'];

// ---- common ----
def(C('flurry','Thread Flurry',1,'attack','common','🧵','Deal 3 damage 3 times.',{dmg:3,hits:3,target:'enemy'},{dmg:4,hits:3}));
def(C('sweep','Stair Sweep',1,'attack','common','🧹','Deal 5 to ALL enemies.',{dmg:5,target:'all'},{dmg:7}));
def(C('kindle','Kindle',1,'skill','common','🔥','Apply 3 Burn.',{burn:3,target:'enemy'},{burn:5}));
def(C('brace','Brace the Door',1,'skill','common','🚪','Gain 8 Block.',{block:8,target:'self'},{block:11}));
def(C('peek','Peek Ahead',0,'skill','common','👁️','Draw 2 cards. Exhaust.',{draw:2,exhaust:true,target:'self'},{draw:3,exhaust:true}));
def(C('trip','Tripwire',1,'skill','common','🪢','Apply 2 Weak, 1 Vulnerable.',{weak:2,vuln:1,target:'enemy'},{weak:3,vuln:2}));
def(C('emberjab','Ember Jab',1,'attack','common','🕯️','Deal 5. +5 if enemy is Burning.',{dmg:5,bonusBurn:5,target:'enemy'},{dmg:7,bonusBurn:7}));
def(C('secondwind','Second Wind',1,'skill','common','🌬️','Gain 1 Energy. Draw 1. Exhaust.',{energy:1,draw:1,exhaust:true,target:'self'},{energy:1,draw:2,exhaust:true}));
def(C('steady','Steady Hand',1,'skill','common','✋','Gain 6 Block. Retain.',{block:6,retain:true,target:'self'},{block:9,retain:true}));
def(C('hook','Grapple Hook',1,'attack','common','🪝','Deal 7 damage. Apply 1 Vulnerable.',{dmg:7,vuln:1,target:'enemy'},{dmg:10,vuln:1}));

// ---- uncommon ----
def(C('oilflask','Oil Flask',1,'attack','uncommon','🫙','Deal 4 to ALL. Apply 2 Burn to ALL.',{dmg:4,burn:2,target:'all'},{dmg:6,burn:3}));
def(C('rhythm','Lamplighter Rhythm',1,'attack','uncommon','🎵','Deal 4, +3 per card played this turn.',{dmg:4,perPlayed:3,target:'enemy'},{dmg:6,perPlayed:3}));
def(C('aegis','Chalk Aegis',2,'skill','uncommon','⭕','Gain 14 Block.',{block:14,target:'self'},{block:18}));
def(C('focus','Trim the Wick',1,'power','uncommon','🔆','Power: gain 1 Strength.',{strength:1,power:'strength',target:'self'},{strength:2,power:'strength'}));
def(C('siphon','Siphon Oil',1,'attack','uncommon','⛽','Deal 8 damage. Gain 1 Energy.',{dmg:8,energy:1,target:'enemy'},{dmg:11,energy:1}));
def(C('mend','Mend Coat',1,'skill','uncommon','🩹','Heal 6 HP. Exhaust.',{heal:6,exhaust:true,target:'self'},{heal:9,exhaust:true}));
def(C('dazzle','Dazzle',1,'skill','uncommon','💫','Apply 2 Weak to ALL. Draw 1.',{weak:2,draw:1,target:'all'},{weak:3,draw:1}));
def(C('heavy','Bell Hammer',2,'attack','uncommon','🔔','Deal 16 damage.',{dmg:16,target:'enemy'},{dmg:21}));
def(C('weave','Thread Weave',1,'skill','uncommon','🕸️','Gain 2 Block, +3 per card played this turn.',{blockPerPlayed:3,block:2,target:'self'},{blockPerPlayed:4,block:3}));
def(C('flare','Signal Flare',0,'skill','uncommon','🎇','Gain 2 Energy. Exhaust.',{energy:2,exhaust:true,target:'self'},{energy:2,draw:1,exhaust:true}));

// ---- rare ----
def(C('inferno','Stairwell Inferno',2,'attack','rare','🌋','Deal 10 to ALL. Apply 4 Burn to ALL.',{dmg:10,burn:4,target:'all'},{dmg:13,burn:5}));
def(C('everburn','Everburning Wick',2,'power','rare','♾️','Power: each turn, apply 2 Burn to ALL.',{power:'everburn',target:'self'},{power:'everburn2'}));
def(C('bulwark','Tide Bulwark',2,'power','rare','🌊','Power: gain 4 Block each turn.',{power:'bulwark',target:'self'},{power:'bulwark2'}));
def(C('finale','Grand Illumination',3,'attack','rare','🎆','Deal 24. +8 if enemy is Burning.',{dmg:24,bonusBurn:8,target:'enemy'},{dmg:30,bonusBurn:10}));
def(C('masterkey','Master Key',1,'skill','rare','🗝️','Draw 3. Gain 1 Energy. Exhaust.',{draw:3,energy:1,exhaust:true,target:'self'},{draw:4,energy:1,exhaust:true}));
def(C('phoenix','Phoenix Oil',2,'skill','rare','🦅','Heal 12 HP. Gain 8 Block. Exhaust.',{heal:12,block:8,exhaust:true,target:'self'},{heal:16,block:11,exhaust:true}));
def(C('crescendo','Crescendo',2,'attack','rare','📈','Deal 6 twice, +2 per card played.',{dmg:6,hits:2,perPlayed:2,target:'enemy'},{dmg:8,hits:2,perPlayed:2}));
def(C('mirror','Mirror Polish',1,'power','rare','🪞','Power: first Attack each turn +6 damage.',{power:'mirror',target:'self'},{power:'mirror2'}));

export const REWARD_POOL = Object.values(CARDS).filter(c => c.rarity !== 'starter').map(c => c.id);
export function cardFx(inst) {
  const base = CARDS[inst.id];
  return inst.up ? { ...base.fx, ...base.up } : { ...base.fx };
}
export function cardName(inst) { return CARDS[inst.id].name + (inst.up ? '+' : ''); }
export function rollRewardCards(rng, count = 3, elite = false) {
  const out = [], seen = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const rarity = rng.weighted(elite ? [['common',45],['uncommon',40],['rare',15]] : [['common',62],['uncommon',30],['rare',8]]);
    const pool = REWARD_POOL.filter(id => CARDS[id].rarity === rarity && !seen.has(id));
    if (!pool.length) continue;
    const id = rng.pick(pool); seen.add(id); out.push(id);
  }
  return out;
}
export const RARITY_COLOR = { starter:'#9db4a8', common:'#cfd8ce', uncommon:'#7fd4c1', rare:'#ffc65c' };
