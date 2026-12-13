// Branching stair-tower map: rows of rooms, paths to the next row, boss on top.
export const ROOM = {
  battle:   { icon:'⚔️', name:'Battle',   desc:'Marsh spirits block the stair.' },
  elite:    { icon:'👹', name:'Elite',    desc:'A dreadful foe — and a relic if you win.' },
  rest:     { icon:'🔥', name:'Rest',     desc:'A dry landing. Heal, or upgrade a card.' },
  shop:     { icon:'🛒', name:'Shop',     desc:'A peddler with cards, relics and a card-removal saw.' },
  event:    { icon:'❓', name:'Unknown',  desc:'Something glimmers in the flooded dark…' },
  treasure: { icon:'🎁', name:'Treasure', desc:'A sealed coffer, humming faintly.' },
  boss:     { icon:'💀', name:'THE WARDEN', desc:'The last lamplighter, gone dark.' },
};
export const ROWS = 12; // rows 0..10 climb, row 11 is the boss

export function generateMap(rng) {
  const nodes = [];
  const byRow = [];
  for (let r = 0; r < ROWS; r++) {
    const count = r === ROWS - 1 ? 1 : (r === 0 ? 3 : rng.int(3, 4));
    const row = [];
    for (let c = 0; c < count; c++) {
      let type;
      if (r === ROWS - 1) type = 'boss';
      else if (r === 0) type = 'battle';
      else if (r === 5) type = rng.weighted([['treasure',40],['battle',30],['event',30]]);
      else if (r === ROWS - 2) type = rng.weighted([['rest',55],['elite',20],['shop',25]]);
      else type = rng.weighted([['battle',46],['elite',12],['rest',13],['shop',10],['event',19]]);
      const node = {
        id: r + '-' + c, row: r, col: c,
        x: count === 1 ? 0.5 : 0.5 + (c - (count - 1) / 2) * 0.23 + (rng.next() - 0.5) * 0.03,
        type, next: [],
      };
      row.push(node); nodes.push(node);
    }
    byRow.push(row);
  }
  // Guarantee at least one rest and one shop somewhere in the middle.
  const mid = nodes.filter(n => n.row >= 3 && n.row <= 8);
  if (!mid.some(n => n.type === 'rest')) rng.pick(mid).type = 'rest';
  if (!mid.some(n => n.type === 'shop')) rng.pick(mid.filter(n => n.type !== 'rest')).type = 'shop';
  // Connect each node to 1-2 nearest nodes in the row above; ensure every
  // upper node is reachable from below.
  for (let r = 0; r < ROWS - 1; r++) {
    const cur = byRow[r], up = byRow[r + 1];
    for (const n of cur) {
      const sorted = up.slice().sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x));
      n.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) n.next.push(sorted[1].id);
    }
    for (const u of up) {
      if (!cur.some(n => n.next.includes(u.id))) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x))[0];
        if (!nearest.next.includes(u.id)) nearest.next.push(u.id);
      }
    }
  }
  return { nodes, byRow: byRow.map(r => r.map(n => n.id)) };
}
export function nodeById(map, id) { return map.nodes.find(n => n.id === id); }
