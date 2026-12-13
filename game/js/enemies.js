// Enemy catalogue. Each has a move list; combat picks intents from it so the
// player always sees what is coming. Move kinds: attack, multi, defend, buff,
// debuff (weak/vuln on player), burn (on player), charge (big hit next), summon.
const E = (id, name, hp, tier, hue, blurb, moves) => ({ id, name, hp, tier, hue, blurb, moves });
const atk = (dmg, label) => ({ kind:'attack', dmg, label: label || 'Attack' });
const multi = (dmg, hits, label) => ({ kind:'multi', dmg, hits, label: label || 'Flurry' });
const defMove = (block, label) => ({ kind:'defend', block, label: label || 'Defend' });
const buff = (str, label) => ({ kind:'buff', str, label: label || 'Gather strength' });
const debuff = (weak, vuln, label) => ({ kind:'debuff', weak, vuln, label: label || 'Hex' });
const burnP = (n, label) => ({ kind:'burn', n, label: label || 'Sear' });
const charge = (dmg, label) => ({ kind:'charge', dmg, label: label || 'Charging…' });

export const ENEMIES = {};
function defE(e) { ENEMIES[e.id] = e; }

defE(E('siltimp','Silt Imp',26,'normal','#7fae8e','A muddy giggler that steals wicks.',
  [atk(6,'Mud slap'), atk(8,'Mud slap'), defMove(6,'Sink into silt'), debuff(1,0,'Splash grit')]));
defE(E('moth','Gloam Moth',22,'normal','#b8a6d9','Drawn to your flame. Jealous of it, too.',
  [multi(3,2,'Wing beats'), atk(7,'Dive'), debuff(0,1,'Dust veil')]));
defE(E('reedwraith','Reed Wraith',34,'normal','#6fb3a6','It whistles through hollow reeds.',
  [atk(9,'Reed lash'), burnP(2,'Marsh gas'), defMove(8,'Mist shroud'), atk(11,'Reed lash')]));
defE(E('crab','Cistern Crab',40,'normal','#d98a6a','Its shell is a stolen kettle.',
  [defMove(10,'Kettle up'), atk(10,'Clamp'), atk(13,'Clamp'), buff(2,'Boil over')]));
defE(E('acolyte','Drowned Acolyte',32,'normal','#7d9fc4','Still ringing a bell nobody hears.',
  [debuff(1,1,'Toll of gloom'), atk(8,'Bell swing'), burnP(3,'Cold flame'), defMove(7,'Pray')]));
defE(E('eel','Stair Eel',28,'normal','#5ec8b4','It lives in the flooded steps.',
  [multi(2,3,'Static bites'), charge(16,'Coiling…'), atk(9,'Lunge')]));
defE(E('brute','Sump Brute',52,'normal','#a8b06a','Mostly shoulders. Some grudge.',
  [atk(12,'Sump slam'), buff(3,'Work itself up'), atk(14,'Sump slam'), defMove(9,'Hunch')]));
defE(E('lanternthief','Lantern Thief',36,'normal','#e0b45c','Wants your light. All of it.',
  [atk(7,'Snatch'), multi(4,2,'Quick hands'), debuff(2,0,'Douse'), atk(11,'Snatch')]));

defE(E('keeper','The Sunken Keeper',78,'elite','#c46a8a','He kept these stairs for a century. He is not done.',
  [atk(13,'Keeper’s hook'), defMove(14,'Brace'), multi(5,3,'Hook flurry'), buff(2,'Old anger'), charge(22,'Raising the hook…')]));
defE(E('choir','Choir of Reeds',68,'elite','#8a7fd4','Five voices, one drowned hymn.',
  [debuff(1,1,'Drowning hymn'), multi(4,3,'Harmony of thorns'), burnP(3,'Marshfire verse'), atk(15,'Crescendo')]));
defE(E('leviathan','Cistern Leviathan',92,'elite','#5a8ac4','Something vast turns over below.',
  [charge(24,'The water rises…'), atk(14,'Tail sweep'), defMove(16,'Submerge'), multi(6,2,'Twin fins')]));

defE(E('warden','WARDEN OF THE DROWNED STAIR',165,'boss','#e05a4e','The last lamplighter, gone dark. Relight him — or join him.',
  [atk(14,'Extinguisher swing'), multi(5,3,'Snuffing flurry'), debuff(1,1,'Gutter the flame'),
   charge(28,'Raising the great snuffer…'), defMove(16,'Iron shroud'), burnP(3,'Backdraft')]));

export const NORMAL_IDS = Object.values(ENEMIES).filter(e => e.tier === 'normal').map(e => e.id);
export const ELITE_IDS = Object.values(ENEMIES).filter(e => e.tier === 'elite').map(e => e.id);

// Encounter composition by depth (row). Returns array of enemy ids.
export function rollEncounter(rng, row, kind) {
  if (kind === 'boss') return ['warden'];
  if (kind === 'elite') return [rng.pick(ELITE_IDS)];
  const early = ['siltimp','moth','reedwraith','eel'];
  const mid = ['siltimp','moth','reedwraith','crab','acolyte','eel','lanternthief'];
  const late = ['reedwraith','crab','acolyte','brute','lanternthief','eel'];
  const pool = row <= 2 ? early : row <= 6 ? mid : late;
  const n = row <= 1 ? rng.weighted([[1,70],[2,30]]) : rng.weighted([[1,35],[2,50],[3,15]]);
  const out = [];
  for (let i = 0; i < n; i++) out.push(rng.pick(pool));
  return out;
}
export function intentText(move, str = 0) {
  switch (move.kind) {
    case 'attack': return `⚔️ ${move.dmg + str}`;
    case 'multi': return `⚔️ ${move.dmg + str}×${move.hits}`;
    case 'defend': return `🛡️ ${move.block}`;
    case 'buff': return `💪 +${move.str} Str`;
    case 'debuff': return '🌀 Hex';
    case 'burn': return `🔥 Burn ${move.n}`;
    case 'charge': return `⚠️ ${move.dmg + str} next!`;
    case 'summon': return '👥 Summon';
    default: return '?';
  }
}
export function intentDetail(move, str = 0) {
  switch (move.kind) {
    case 'attack': return `${move.label}: deal ${move.dmg + str} damage to you.`;
    case 'multi': return `${move.label}: deal ${move.dmg + str} damage ${move.hits} times.`;
    case 'defend': return `${move.label}: gain ${move.block} Block.`;
    case 'buff': return `${move.label}: gain ${move.str} Strength (attacks hit harder).`;
    case 'debuff': return `${move.label}: apply ${move.weak ? move.weak + ' Weak ' : ''}${move.vuln ? move.vuln + ' Vulnerable' : ''} to you.`;
    case 'burn': return `${move.label}: apply ${move.n} Burn to you (damage each turn).`;
    case 'charge': return `${move.label} Next turn it strikes for ${move.dmg + str}. Block now!`;
    case 'summon': return `${move.label}: call a helper into the fight.`;
    default: return move.label;
  }
}
