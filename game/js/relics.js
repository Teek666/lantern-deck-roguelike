// Relics (passive treasures) and potions (one-use, 2 slots).
export const RELICS = {
  brasswick:   { id:'brasswick',   icon:'🕯️', name:'Brass Wick',     text:'Start each combat with 1 Strength.' },
  oilcan:      { id:'oilcan',      icon:'🛢️', name:'Bottomless Oilcan', text:'Start each combat with 8 Block.' },
  chalkheart:  { id:'chalkheart',  icon:'🤍', name:'Chalk Heart',    text:'+12 Max HP. Heal 12 now.' },
  mothwing:    { id:'mothwing',    icon:'🦋', name:'Moth Wing',      text:'Draw 1 extra card on the first turn of combat.' },
  emberstone:  { id:'emberstone',  icon:'🪨', name:'Ember Stone',    text:'Your Burn deals +1 damage each tick.' },
  threadspool: { id:'threadspool', icon:'🧵', name:'Silver Thread',  text:'Gain 1 Energy on the first turn of combat.' },
  tidecoin:    { id:'tidecoin',    icon:'🪙', name:'Tide Coin',      text:'Gain 25% more gold from battles.' },
  frogboots:   { id:'frogboots',   icon:'🥾', name:'Frog Boots',     text:'Heal 3 HP after each battle.' },
  mirrorlamp:  { id:'mirrorlamp',  icon:'🪞', name:'Mirror Lamp',    text:'The first card you play each combat costs 0.' },
  kettle:      { id:'kettle',      icon:'🫖', name:'Singing Kettle', text:'Rest sites heal 50% more.' },
  sparekey:    { id:'sparekey',    icon:'🔑', name:'Spare Key',      text:'Shops charge 20% less.' },
  bellclapper: { id:'bellclapper', icon:'🔔', name:'Bell Clapper',   text:'Elites and the boss start with 2 Vulnerable.' },
};
export const RELIC_IDS = Object.keys(RELICS);

export const POTIONS = {
  fire:   { id:'fire',   icon:'🧪', name:'Fire Potion',   text:'Deal 12 damage to an enemy.', target:'enemy' },
  block:  { id:'block',  icon:'🫙', name:'Stone Salve',   text:'Gain 12 Block.', target:'self' },
  energy: { id:'energy', icon:'⚡', name:'Spark Draught', text:'Gain 2 Energy.', target:'self' },
  heal:   { id:'heal',   icon:'🍯', name:'Honey Tonic',   text:'Heal 10 HP.', target:'self' },
  swift:  { id:'swift',  icon:'💨', name:'Swift Mist',    text:'Draw 3 cards.', target:'self' },
  strength:{ id:'strength',icon:'💪', name:'Brute Broth',  text:'Gain 2 Strength this combat.', target:'self' },
};
export const POTION_IDS = Object.keys(POTIONS);
