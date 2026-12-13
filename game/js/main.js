// Lantern Deck — The Drowned Stair. A complete roguelike deckbuilder run:
// cover -> branching map -> battles / elites / rest / shop / events / treasure
// -> boss -> victory or death. Seeded, saveable, keyboard friendly.
import { Rng, randomSeedWord } from './rng.js';
import { CARDS, STARTER_DECK, rollRewardCards, cardFx, cardName } from './cards.js';
import { ENEMIES, rollEncounter, intentText, intentDetail } from './enemies.js';
import { RELICS, RELIC_IDS, POTIONS, POTION_IDS } from './relics.js';
import { ROOM, ROWS, generateMap, nodeById } from './map.js';
import { createCombat, drawCards, calcDamage, dealDamage, chooseIntent, makeCardInst, makeEnemy, cardCost } from './combat.js';
import { frogSVG, enemySVG, cardHTML, hpBar, statusChips, esc } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const fxLayer = document.getElementById('fx');
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'lantern-deck-save-v1';
const sleep = ms => new Promise(r => setTimeout(r, ms));

let seed = params.get('seed') || randomSeedWord(new Rng(Date.now() % 2147483647));
let rng = new Rng(seed);
let run = null;          // persistent run state
let combat = null;       // active combat state
let screen = 'cover';    // cover|map|combat|reward|rest|shop|event|treasure|end
let overlay = null;      // null|'howto'|'deck'|'drawpile'|'discardpile'
let banner = '';
let reward = null, shop = null, eventState = null, treasure = null, restMode = null;
let armedPotion = -1;
let endInfo = null;

// ---------------------------------------------------------------- run setup
function newRun(newSeed) {
  seed = newSeed || seed;
  rng = new Rng(seed);
  run = {
    seed, hp: 72, maxHp: 72, gold: 55,
    deck: STARTER_DECK.map(id => ({ id, up: false })),
    relics: [], potions: [null, null],
    map: generateMap(rng), currentId: null, visited: [],
    floor: 0, battles: 0, cardsPlayed: 0, startedAt: Date.now(),
  };
  combat = null; reward = shop = eventState = treasure = null; restMode = null; armedPotion = -1;
  saveRun();
}
function saveRun() {
  if (!run || screen === 'end') return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ run, rngState: rng.s })); } catch {}
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data.run || !data.run.map) return null;
    return data;
  } catch { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
function hasRelic(id) { return run && run.relics.includes(id); }
function gainRelic(id) {
  if (hasRelic(id)) { run.gold += 40; toast('Already owned — sold for 40 gold'); return; }
  run.relics.push(id); sfx.relic();
  if (id === 'chalkheart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
  toast(`${RELICS[id].icon} Relic gained: ${RELICS[id].name}`);
}
function rollRelicChoices(n = 2) {
  const pool = RELIC_IDS.filter(id => !hasRelic(id));
  return rng.shuffle(pool).slice(0, n);
}
function maybePotion() {
  const slot = run.potions.indexOf(null);
  if (slot >= 0 && rng.chance(0.35)) { run.potions[slot] = rng.pick(POTION_IDS); return POTIONS[run.potions[slot]]; }
  return null;
}
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
function floatText(el, text, cls = '') {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'float-num ' + cls; d.textContent = text;
  d.style.left = (r.left + r.width / 2 + (Math.random() * 30 - 15)) + 'px';
  d.style.top = (r.top + r.height * 0.35) + 'px';
  fxLayer.appendChild(d); setTimeout(() => d.remove(), 1100);
}
function blockFlash(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div'); d.className = 'block-flash';
  d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
  fxLayer.appendChild(d); setTimeout(() => d.remove(), 600);
}
const enemyEl = uid => document.querySelector(`.enemy[data-uid="${uid}"]`);
const heroEl = () => document.querySelector('.hero-side');

// ---------------------------------------------------------------- top bar
function topbarHTML() {
  if (!run) return '';
  const relics = run.relics.map(id =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join('');
  const potions = run.potions.map((p, i) => p
    ? `<button class="potion ${armedPotion === i ? 'armed' : ''}" data-potion="${i}" title="${esc(POTIONS[p].name)} — ${esc(POTIONS[p].text)}${screen === 'combat' ? ' (click to use)' : ''}">${POTIONS[p].icon}</button>`
    : `<span class="potion empty" title="Empty potion slot">·</span>`).join('');
  return `<div class="topbar">
    <span class="brand">🏮 Lantern Deck</span>
    <span class="stat" title="Health">❤️ ${Math.max(0, run.hp)}<span class="lbl">/ ${run.maxHp} HP</span></span>
    <span class="stat" title="Gold">🪙 ${run.gold}</span>
    <span class="stat" title="Floor reached">🪜 <span class="lbl">Floor</span> ${run.floor} / ${ROWS}</span>
    <span class="stat" title="Seed">🌱 <span class="lbl">${esc(run.seed)}</span></span>
    <div class="relics">${relics}</div>
    <div class="spacer"></div>
    <div class="potions">${potions}</div>
    <button class="iconbtn" data-act="deck" title="View your deck">🃏 Deck (${run.deck.length})</button>
    <button class="iconbtn" data-act="howto" title="How to play">?</button>
    <button class="iconbtn" data-act="mute" title="Toggle sound">${isMuted() ? '🔇' : '🔊'}</button>
  </div>`;
}

// ---------------------------------------------------------------- cover
function coverHTML() {
  const save = loadSave();
  return `${run ? topbarHTML() : ''}
  <div class="cover">
    <div>
      <h1 class="title">Lantern Deck</h1>
      <div class="subtitle">The Drowned Stair</div>
      <p class="tagline" style="margin-top:18px">The tower flooded, the lamps went out, and something
      down there is snuffing the rest. You are <b>Teek</b>, a frog lamplighter with a flat cap,
      a deck of lantern, oil, chalk and thread — and twelve floors of marsh spirits between
      you and the Warden.</p>
      <div class="cover-btns">
        <button class="btn" data-act="start">▶ Start Run</button>
        ${save ? `<button class="btn ghost" data-act="continue">↩ Continue (floor ${save.run.floor}, ❤️ ${save.run.hp})</button>` : ''}
        <button class="btn ghost" data-act="howto">How to play</button>
        <button class="btn ghost" data-act="mute">${isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
      </div>
      <div class="seedline">Seed <code>${esc(seed)}</code> — add <code>?seed=your-word</code> to the address to replay the same tower.</div>
      <div class="feature-row">
        <span class="feature">🗺️ Branching map · 12 floors</span>
        <span class="feature">🃏 32 cards · upgrades</span>
        <span class="feature">👹 Elites &amp; a phased boss</span>
        <span class="feature">🏺 12 relics · potions</span>
        <span class="feature">⌨️ Keys 1–9 · Enter = end turn</span>
      </div>
    </div>
    <div class="cover-art">${frogSVG(330)}</div>
  </div>`;
}
function howtoHTML() {
  return `<div class="overlay" data-act="close-overlay"><div class="sheet" onclick="event.stopPropagation()">
    <h2>🏮 How to play</h2>
    <p>Climb the flooded stair-tower. Each floor, pick a room on the map — battles, elites,
    rests, shops, strange events and treasure — until you face <b>the Warden</b> at the top.
    Die, and the run ends. Every run is generated from its seed.</p>
    <ul>
      <li><b>Combat:</b> you have <b>3 Energy</b> ⚡ per turn and draw 5 cards. Click a card, then click an enemy to aim it (self/AoE cards play at once). Keys <b>1–9</b> select, <b>Enter/Space</b> ends the turn, <b>Esc</b> cancels.</li>
      <li><b>Intents:</b> the badge above each enemy shows exactly what it will do next — ⚔️ attack damage, 🛡️ defend, 💪 buff, 🌀 hex, ⚠️ a huge charged hit. Block before it lands!</li>
      <li><b>Block</b> 🛡️ absorbs damage and expires at the start of your turn. <b>Burn</b> 🔥 ticks damage each turn. <b>Weak</b> 🌀 cuts attack damage 25%. <b>Vulnerable</b> 💥 makes attacks hit 50% harder. <b>Strength</b> 💪 adds damage to every hit.</li>
      <li><b>After battles</b> pick 1 of 3 cards (or skip — a lean deck is a strong deck). Elites and treasure grant <b>relics</b> with permanent powers. Rests heal or <b>upgrade</b> a card. Shops sell cards, relics, potions and card removal.</li>
      <li><b>Potions</b> sit in the top bar — click one in combat to drink it. Your run auto-saves between rooms; Continue picks it back up.</li>
    </ul>
    <div class="close-row"><button class="btn" data-act="close-overlay">Got it</button></div>
  </div></div>`;
}
function deckOverlayHTML() {
  let title = '🃏 Your deck', cards = [];
  if (overlay === 'deck') cards = run.deck.map(c => makeCardInst(c.id, c.up));
  else if (overlay === 'drawpile' && combat) { title = '📥 Draw pile (shuffled order hidden)'; cards = combat.drawPile.slice(); }
  else if (overlay === 'discardpile' && combat) { title = '📤 Discard pile'; cards = combat.discard.slice(); }
  cards.sort((a, b) => CARDS[a.id].cost - CARDS[b.id].cost || CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  return `<div class="overlay" data-act="close-overlay"><div class="sheet" onclick="event.stopPropagation()">
    <h2>${title} · ${cards.length} cards</h2>
    <div class="deck-grid">${cards.map(c => cardHTML(c, { small: true })).join('') || '<p>Empty.</p>'}</div>
    <div class="close-row"><button class="btn" data-act="close-overlay">Close</button></div>
  </div></div>`;
}

// ---------------------------------------------------------------- map
function availableIds() {
  if (!run.currentId) return run.map.nodes.filter(n => n.row === 0).map(n => n.id);
  return nodeById(run.map, run.currentId).next;
}
function mapHTML() {
  const avail = new Set(availableIds());
  const W = 1100, H = 600;
  const pos = n => ({ x: n.x * W, y: H - 46 - (n.row / (ROWS - 1)) * (H - 96) });
  let paths = '';
  for (const n of run.map.nodes) for (const nid of n.next) {
    const a = pos(n), b = pos(nodeById(run.map, nid));
    const walked = run.visited.includes(n.id) && run.visited.includes(nid);
    const open = n.id === run.currentId && avail.has(nid);
    paths += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
      stroke="${walked ? '#5ec97e' : open ? '#ffc65c' : 'rgba(159,196,187,.35)'}"
      stroke-width="${walked || open ? 4.5 : 2.5}" stroke-dasharray="${walked || open ? '' : '7 7'}" stroke-linecap="round"/>`;
  }
  const nodes = run.map.nodes.map(n => {
    const p = pos(n);
    const cls = ['node', n.type,
      run.visited.includes(n.id) ? 'done' : '',
      n.id === run.currentId ? 'current' : '',
      avail.has(n.id) ? 'avail' : (!run.visited.includes(n.id) ? 'locked' : '')].join(' ');
    return `<button class="${cls}" style="left:${p.x / W * 100}%;top:${p.y / H * 100}%"
      ${avail.has(n.id) ? `data-node="${n.id}"` : 'disabled'}
      title="${ROOM[n.type].name} — ${ROOM[n.type].desc}">${ROOM[n.type].icon}
      <span class="nlabel">${n.type === 'boss' ? 'THE WARDEN' : ROOM[n.type].name}</span></button>`;
  }).join('');
  const legend = Object.entries(ROOM).map(([k, v]) => `<span>${v.icon} ${v.name}</span>`).join('');
  return `${topbarHTML()}<div class="map-wrap">
    <div class="map-head"><h2>🪜 The Drowned Stair</h2>
      <p>${run.currentId ? 'Choose your next room — the lit paths are open.' : 'Pick a starting room at the flooded base. The Warden waits at the top.'}</p></div>
    <div class="map-board"><svg class="paths" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${paths}</svg>${nodes}</div>
    <div class="map-legend">${legend}<span>· green path = where you have walked</span></div>
  </div>`;
}
function enterNode(id) {
  const node = nodeById(run.map, id);
  run.currentId = id;
  if (!run.visited.includes(id)) run.visited.push(id);
  run.floor = node.row + 1;
  sfx.select();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(node.type, node.row);
  } else if (node.type === 'rest') { restMode = null; screen = 'rest'; render(); }
  else if (node.type === 'shop') { makeShop(); screen = 'shop'; render(); }
  else if (node.type === 'event') { makeEvent(); screen = 'event'; render(); }
  else if (node.type === 'treasure') {
    treasure = { relics: rollRelicChoices(2), gold: rng.int(30, 60), taken: false };
    screen = 'treasure'; render();
  }
  saveRun();
}
function finishRoom() {
  screen = 'map'; combat = null; reward = shop = eventState = treasure = null; restMode = null; armedPotion = -1;
  saveRun(); render();
}

// ---------------------------------------------------------------- rooms
function restHTML() {
  const healAmt = Math.round(run.maxHp * 0.3 * (hasRelic('kettle') ? 1.5 : 1));
  if (restMode === 'upgrade') {
    const cards = run.deck.map((c, i) => ({ c, i })).filter(x => !x.c.up);
    return `${topbarHTML()}<div class="panel"><h2>🔥 Upgrade a card</h2>
      <p class="lede">Hold a card to the lantern flame. Upgraded cards are marked with a <b>+</b>.</p>
      <div class="card-grid">${cards.map(({ c, i }) =>
        `<div data-upgrade="${i}">${cardHTML(makeCardInst(c.id, false))}</div>`).join('') || '<p>Every card is already upgraded.</p>'}</div>
      <button class="btn ghost" data-act="rest-back">← Back</button></div>`;
  }
  return `${topbarHTML()}<div class="panel">
    <div style="font-size:64px">🔥</div><h2>A dry landing</h2>
    <p class="lede">A brazier still burns here, above the waterline. Rest a while, Teek — ❤️ ${run.hp} / ${run.maxHp}.</p>
    <div class="choices">
      <button class="choice" data-act="rest-heal"><h3>🛏️ Rest</h3><p>Heal <b>${healAmt} HP</b>${hasRelic('kettle') ? ' (Singing Kettle bonus included)' : ''}.</p></button>
      <button class="choice" data-act="rest-upgrade"><h3>🔆 Upgrade</h3><p>Improve one card in your deck permanently.</p></button>
    </div></div>`;
}
function makeShop() {
  const disc = hasRelic('sparekey') ? 0.8 : 1;
  const price = base => Math.round(base * disc);
  shop = {
    cards: rollRewardCards(rng, 3).map(id => ({ id, price: price({ common: 45, uncommon: 70, rare: 130 }[CARDS[id].rarity]), sold: false })),
    relic: (() => { const r = rollRelicChoices(1)[0]; return r ? { id: r, price: price(150), sold: false } : null; })(),
    potion: { id: rng.pick(POTION_IDS), price: price(50), sold: false },
    removePrice: price(75), removed: false, removing: false,
  };
}
function shopHTML() {
  if (shop.removing) {
    return `${topbarHTML()}<div class="panel"><h2>✂️ Remove a card</h2>
      <p class="lede">The peddler's saw hums. Pick a card to cut from your deck (${shop.removePrice} gold).</p>
      <div class="card-grid">${run.deck.map((c, i) =>
        `<div data-remove="${i}">${cardHTML(makeCardInst(c.id, c.up), { small: true })}</div>`).join('')}</div>
      <button class="btn ghost" data-act="shop-back">← Back to shop</button></div>`;
  }
  const cardItems = shop.cards.map((it, i) => `<div class="shop-item">
    ${cardHTML(makeCardInst(it.id), { dim: it.sold || run.gold < it.price })}
    ${it.sold ? '<span class="sold">SOLD</span>' :
      `<button class="btn ghost" data-buy-card="${i}" ${run.gold < it.price ? 'disabled' : ''}>Buy · 🪙 ${it.price}</button>`}
  </div>`).join('');
  const relicItem = shop.relic ? `<div class="shop-item">
      <div class="choice" style="text-align:center;cursor:default"><div style="font-size:44px">${RELICS[shop.relic.id].icon}</div>
      <h3>${RELICS[shop.relic.id].name}</h3><p>${RELICS[shop.relic.id].text}</p></div>
      ${shop.relic.sold ? '<span class="sold">SOLD</span>' :
        `<button class="btn ghost" data-act="buy-relic" ${run.gold < shop.relic.price ? 'disabled' : ''}>Buy · 🪙 ${shop.relic.price}</button>`}
    </div>` : '';
  const potionItem = `<div class="shop-item">
      <div class="choice" style="text-align:center;cursor:default"><div style="font-size:44px">${POTIONS[shop.potion.id].icon}</div>
      <h3>${POTIONS[shop.potion.id].name}</h3><p>${POTIONS[shop.potion.id].text}</p></div>
      ${shop.potion.sold ? '<span class="sold">SOLD</span>' :
        `<button class="btn ghost" data-act="buy-potion" ${run.gold < shop.potion.price || !run.potions.includes(null) ? 'disabled' : ''}>Buy · 🪙 ${shop.potion.price}</button>`}
    </div>`;
  return `${topbarHTML()}<div class="panel" style="justify-content:flex-start">
    <h2>🛒 The Peddler's Raft</h2>
    <p class="lede">“Cards, charms, bottled courage — all dry, all fairly priced.” You carry 🪙 <b>${run.gold}</b>.</p>
    <div class="shop-grid">${cardItems}${relicItem}${potionItem}</div>
    <div class="choices">
      <button class="choice" data-act="shop-remove" ${shop.removed || run.gold < shop.removePrice ? 'disabled' : ''}>
        <h3>✂️ Card removal · 🪙 ${shop.removePrice}</h3><p>${shop.removed ? 'Already used this visit.' : 'Cut one card from your deck forever.'}</p></button>
      <button class="choice" data-act="leave-room"><h3>🪜 Climb on</h3><p>Leave the raft and return to the stair.</p></button>
    </div></div>`;
}
const EVENTS = [
  { icon:'🪔', title:'A lamp that burns underwater', text:'A green flame dances inside a sunken lantern, untouched by the flood. It feels… generous. And hungry.',
    choices:[
      { label:'Feed it 8 HP', desc:'Gain a random relic.', can: () => run.hp > 8,
        run: () => { run.hp -= 8; const r = rollRelicChoices(1)[0]; if (r) gainRelic(r); return 'The flame bows. Something old settles into your pack.'; } },
      { label:'Take the oil instead', desc:'Gain 60 gold.', run: () => { run.gold += 60; sfx.coin(); return 'You siphon the strange oil and sell it later. Probably fine.'; } },
      { label:'Leave it burning', desc:'Heal 10 HP in its warmth.', run: () => { run.hp = Math.min(run.maxHp, run.hp + 10); sfx.heal(); return 'You dry your coat and breathe. Better.'; } },
    ] },
  { icon:'🐸', title:'An old frog on the landing', text:'“Lamplighter,” croaks the elder, “I kept this stair before the water. Trade me a memory, and I’ll sharpen your deck.”',
    choices:[
      { label:'Trade a memory', desc:'Upgrade 2 random cards.', run: () => {
          const idx = run.deck.map((c, i) => i).filter(i => !run.deck[i].up);
          rng.shuffle(idx).slice(0, 2).forEach(i => run.deck[i].up = true); sfx.relic();
          return 'You forget a birthday. Your cards remember being sharper.'; } },
      { label:'Ask for supplies', desc:'Gain a potion and 30 gold.', run: () => {
          run.gold += 30; const p = maybePotion(); sfx.coin();
          return p ? `She presses a ${p.name} into your hand.` : 'Your potion belt is full; she gives you coins instead.'; } },
      { label:'Bow and climb on', desc:'Nothing happens.', run: () => '“Mind the Warden,” she calls after you.' },
    ] },
  { icon:'🎲', title:'The gamblers’ shrine', text:'Dice carved from knucklebones sit in a dry niche. An inscription: “The stair provides — for a price.”',
    choices:[
      { label:'Gamble 50 gold', desc:'50%: win 130 gold. 50%: lose it.', can: () => run.gold >= 50,
        run: () => { run.gold -= 50; if (rng.chance(0.5)) { run.gold += 130; sfx.coin(); return 'Bones clatter. The stair provides! +130 gold.'; } return 'Bones clatter. The stair keeps your 50 gold.'; } },
      { label:'Offer blood', desc:'Lose 6 HP, gain a rare card.', can: () => run.hp > 6,
        run: () => { run.hp -= 6; const id = rollRewardCards(rng, 6).find(x => CARDS[x].rarity === 'rare') || 'finale';
          run.deck.push({ id, up: false }); sfx.relic(); return `A card surfaces from the niche: ${CARDS[id].name}.`; } },
      { label:'Walk away', desc:'Keep what you have.', run: () => 'The dice watch you go. Probably.' },
    ] },
  { icon:'📚', title:'The drowned library', text:'Shelves of swollen ledgers. One book is dry, warm, and humming your name in a familiar voice.',
    choices:[
      { label:'Read it', desc:'Add a random uncommon card, upgraded.', run: () => {
          const pool = Object.values(CARDS).filter(c => c.rarity === 'uncommon');
          const c = rng.pick(pool); run.deck.push({ id: c.id, up: true }); sfx.relic();
          return `You learn ${c.name}+ by heart. The book dissolves, satisfied.`; } },
      { label:'Burn it for warmth', desc:'Heal 16 HP.', run: () => { run.hp = Math.min(run.maxHp, run.hp + 16); sfx.heal(); return 'It burns with a cosy, literate crackle.'; } },
      { label:'Sell the dry pages', desc:'Gain 75 gold.', run: () => { run.gold += 75; sfx.coin(); return 'Collectors pay absurdly for dry paper down here.'; } },
    ] },
];
function makeEvent() { eventState = { ev: rng.pick(EVENTS), result: null }; }
function eventHTML() {
  const { ev, result } = eventState;
  if (result) return `${topbarHTML()}<div class="panel">
    <div style="font-size:64px">${ev.icon}</div><h2>${ev.title}</h2>
    <p class="lede">${esc(result)}</p>
    <button class="btn" data-act="leave-room">🪜 Climb on</button></div>`;
  return `${topbarHTML()}<div class="panel">
    <div style="font-size:64px">${ev.icon}</div><h2>${ev.title}</h2>
    <p class="lede">${esc(ev.text)}</p>
    <div class="choices">${ev.choices.map((ch, i) =>
      `<button class="choice" data-event="${i}" ${ch.can && !ch.can() ? 'disabled' : ''}>
        <h3>${esc(ch.label)}</h3><p>${esc(ch.desc)}</p></button>`).join('')}</div></div>`;
}
function treasureHTML() {
  return `${topbarHTML()}<div class="panel">
    <div style="font-size:68px">🎁</div><h2>A sealed coffer</h2>
    <p class="lede">Inside: 🪙 <b>${treasure.gold} gold</b> and your choice of one relic. Choose wisely, lamplighter.</p>
    <div class="choices">${treasure.relics.map(id =>
      `<button class="choice" data-treasure="${id}" style="text-align:center">
        <div style="font-size:46px">${RELICS[id].icon}</div><h3>${RELICS[id].name}</h3><p>${RELICS[id].text}</p></button>`).join('')}
      <button class="choice" data-treasure="" style="text-align:center"><div style="font-size:46px">🪙</div>
        <h3>Just the gold</h3><p>Take ${treasure.gold} gold and leave the relics.</p></button>
    </div></div>`;
}
function rewardHTML() {
  const relicPart = reward.relicChoices && reward.relicChoices.length ? `
    <p class="lede" style="margin-top:6px">🏺 <b>Elite spoils:</b> choose a relic.</p>
    <div class="choices">${reward.relicChoices.map(id =>
      `<button class="choice" data-reward-relic="${id}" style="text-align:center">
        <div style="font-size:40px">${RELICS[id].icon}</div><h3>${RELICS[id].name}</h3><p>${RELICS[id].text}</p></button>`).join('')}
    </div>` : '';
  return `${topbarHTML()}<div class="panel" style="justify-content:flex-start;padding-top:26px">
    <h2>🏆 Victory!</h2>
    <div class="reward-gold">+ 🪙 ${reward.gold} gold${reward.potion ? ` &nbsp;·&nbsp; ${reward.potion.icon} ${reward.potion.name}` : ''}</div>
    ${relicPart}
    <p class="lede">Choose a card for your deck — or skip to keep it lean.</p>
    <div class="card-grid">${reward.cards.map(id =>
      `<div data-reward-card="${id}">${cardHTML(makeCardInst(id))}</div>`).join('')}</div>
    <button class="btn ghost" data-act="reward-skip">Skip card →</button>
  </div>`;
}
function endHTML() {
  const win = endInfo.win;
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  return `${topbarHTML()}<div class="panel">
    <div style="font-size:72px">${win ? '🌅' : '🌑'}</div>
    <h2>${win ? 'The stair is lit again' : 'The lantern goes out'}</h2>
    <p class="lede">${win
      ? 'The Warden kneels, and his great snuffer clatters into the flood. One by one, up the whole drowned stair, the lamps catch light. Teek hangs his lantern at the top and watches the dawn.'
      : `On floor ${run.floor}, the marsh spirits finally douse your flame. But a lamplighter's work is never wasted — the next climb starts with everything you learned.`}</p>
    <div class="stats-grid">
      <div><div class="v">${run.floor}</div><div class="k">Floors</div></div>
      <div><div class="v">${run.battles}</div><div class="k">Battles won</div></div>
      <div><div class="v">${run.cardsPlayed}</div><div class="k">Cards played</div></div>
      <div><div class="v">${mins}m</div><div class="k">Time</div></div>
    </div>
    <p class="seedline">Seed <code>${esc(run.seed)}</code> · Deck of ${run.deck.length} · ${run.relics.length} relics · 🪙 ${run.gold}</p>
    <div class="cover-btns" style="justify-content:center">
      <button class="btn" data-act="restart">↻ New run, new seed</button>
      <button class="btn ghost" data-act="restart-same">Retry this seed</button>
      <button class="btn ghost" data-act="to-cover">Cover</button>
    </div></div>`;
}

// ---------------------------------------------------------------- combat UI
function combatHTML() {
  const c = combat;
  const alive = c.enemies.filter(e => e.hp > 0);
  const targeting = c.selectedUid !== null || armedPotion >= 0;
  const enemies = c.enemies.map(e => {
    const intent = e.intent;
    const danger = intent && ((intent.kind === 'attack' && intent.dmg + e.strength >= 14) || intent.kind === 'charge' || intent.kind === 'multi');
    return `<div class="enemy ${e.hp <= 0 ? 'dead' : ''} ${targeting && e.hp > 0 ? 'targetable' : ''}" data-uid="${e.uid}" title="${esc(e.blurb)}">
      ${e.hp > 0 && intent ? `<div class="intent ${danger ? 'danger' : ''}" title="${esc(intentDetail(intent, e.strength))}">${intentText(intent, e.strength)}</div>` : '<div class="intent" style="visibility:hidden">·</div>'}
      ${enemySVG(e, e.tier === 'boss' ? 156 : e.tier === 'elite' ? 138 : 118)}
      <div class="enemy-name ${e.tier}">${esc(e.name)}</div>
      ${hpBar(e.hp, e.maxHp, 'enemy-hp')}
      <div class="chips">${statusChips(e)}</div>
    </div>`;
  }).join('');
  const n = c.hand.length;
  const hand = c.hand.map((inst, i) => {
    const cost = cardCost(c, inst);
    const playable = !c.busy && cost <= c.energy;
    const rot = n > 1 ? (i - (n - 1) / 2) * Math.min(4.5, 26 / n) : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 5 : 0;
    return cardHTML(inst, {
      cost, playable, dim: !playable, selected: c.selectedUid === inst.uid,
      keyHint: i < 9 ? String(i + 1) : '',
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
    });
  }).join('');
  const playerChips = statusChips({ block: c.block, strength: c.strength, burn: c.burn, weak: c.weak, vuln: c.vuln });
  const powerChips = Object.keys(c.powers).map(p =>
    `<span class="chip" title="Active power">🔆 ${{ everburn:'Everburning', everburn2:'Everburning+', bulwark:'Tide Bulwark', bulwark2:'Tide Bulwark+', mirror:'Mirror Polish', mirror2:'Mirror Polish+', strength:'Strength' }[p] || p}</span>`).join('');
  const log = c.log.slice(-3).map(l => `<div>${esc(l)}</div>`).join('');
  return `${topbarHTML()}<div class="arena">
    <div class="battlefield">
      ${banner ? `<div class="turn-banner">${esc(banner)}</div>` : ''}
      <div class="combat-log">${log}</div>
      <div class="hero-side">
        ${frogSVG(148)}
        <div class="hero-name">Teek, Lamplighter</div>
        ${hpBar(run.hp, run.maxHp)}
        <div class="chips">${playerChips}${powerChips}</div>
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="hand-row">
      <div>
        <div class="energy-orb"><div>${c.energy}/${c.maxEnergy}<small>ENERGY</small></div></div>
        <div class="piles">
          <button class="pile" data-act="drawpile" title="View draw pile">📥 ${c.drawPile.length}</button>
          <button class="pile" data-act="discardpile" title="View discard pile">📤 ${c.discard.length}</button>
        </div>
      </div>
      <div class="hand">${hand || '<p style="color:var(--muted);padding-bottom:60px">No cards in hand.</p>'}</div>
      <div style="text-align:center">
        <button class="btn endturn" data-act="end-turn" ${c.busy || c.over ? 'disabled' : ''}>End Turn ⏭</button>
        <div class="piles"><span class="pile" title="Exhausted cards are gone for this combat">💨 Exhaust ${c.exhaustPile.length}</span></div>
      </div>
    </div>
    <div class="hint">${targeting
      ? '🎯 <b>Click an enemy</b> to aim — or press <b>Esc</b> to cancel.'
      : `Turn ${c.turn} · ${alive.length} ${alive.length === 1 ? 'enemy' : 'enemies'} · click a glowing card (keys 1–9), <b>Enter</b> ends your turn. Hover an intent badge to read it.`}</div>
  </div>`;
}
function logMsg(m) { combat.log.push(m); if (combat.log.length > 30) combat.log.shift(); }
async function showBanner(text, ms = 850) { banner = text; render(); await sleep(ms); banner = ''; }

// ---------------------------------------------------------------- combat flow
function startCombat(kind, row) {
  const ids = rollEncounter(rng, row, kind);
  combat = createCombat(rng, run, ids, kind, row);
  screen = 'combat'; armedPotion = -1;
  for (const e of combat.enemies) chooseIntent(rng, e);
  logMsg(kind === 'boss' ? '💀 The Warden rises from the flood…' :
         kind === 'elite' ? `👹 Elite: ${combat.enemies[0].name}!` :
         `⚔️ ${combat.enemies.map(e => e.name).join(' & ')} block the stair.`);
  startPlayerTurn(true);
}
function startPlayerTurn(first = false) {
  const c = combat;
  c.turn++;
  c.block = first ? c.block : 0; // block expires; opening relic block stands
  if (c.powers.bulwark) c.block += 4;
  if (c.powers.bulwark2) c.block += 7;
  c.energy = c.maxEnergy + (first && hasRelic('threadspool') ? 1 : 0);
  c.playedThisTurn = 0; c.attacksThisTurn = 0; c.selectedUid = null;
  if (c.burn > 0) {
    run.hp -= c.burn; logMsg(`🔥 Burn sears you for ${c.burn}.`); sfx.burn();
    c.burn = Math.max(0, c.burn - 1);
    if (run.hp <= 0) { render(); return gameOver(); }
  }
  if (c.powers.everburn || c.powers.everburn2) {
    const amt = c.powers.everburn2 ? 3 : 2;
    for (const e of c.enemies) if (e.hp > 0) e.burn += amt;
    logMsg(`🔆 Everburning Wick sets the foe alight (+${amt} Burn).`);
  }
  const drawN = 5 + (first && hasRelic('mothwing') ? 1 : 0);
  drawCards(rng, c, drawN);
  banner = first ? '⚔️ Your turn' : `⚔️ Turn ${c.turn} — your move`;
  render();
  setTimeout(() => { if (banner.startsWith('⚔️')) { banner = ''; if (screen === 'combat') render(); } }, 900);
}
function playerProxy() { return { strength: combat.strength, weak: combat.weak, vuln: combat.vuln, block: combat.block, hp: run.hp }; }

async function damageEnemy(e, base, opts = {}) {
  const c = combat;
  let dmg = calcDamage(base, playerProxy(), e);
  if (opts.mirrorBonus) dmg += opts.mirrorBonus;
  const res = dealDamage(e, dmg);
  render();
  const el = enemyEl(e.uid);
  if (el) { el.classList.add('hitshake'); floatText(el, res.dealt > 0 ? `-${res.dealt}` : 'Blocked', res.dealt > 0 ? 'hurt' : 'block'); if (res.blocked) blockFlash(el); }
  if (res.dealt >= 14) sfx.heavy(); else if (res.dealt > 0) sfx.hit(); else sfx.block();
  if (res.killed) logMsg(`💥 ${e.name} dissolves into the flood!`);
  await sleep(240);
}
async function damagePlayer(base, attacker, label) {
  const c = combat;
  const dmg = calcDamage(base, attacker, playerProxy());
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  render();
  const el = heroEl();
  if (el) { floatText(el, dealt > 0 ? `-${dealt}` : 'Blocked!', dealt > 0 ? 'hurt' : 'block'); if (blocked) blockFlash(el); }
  if (dealt > 0) sfx.hurt(); else sfx.block();
  logMsg(`${label} hits you for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
  await sleep(300);
}
function checkCombatEnd() {
  if (run.hp <= 0) { gameOver(); return true; }
  if (combat.enemies.every(e => e.hp <= 0)) { combatVictory(); return true; }
  return false;
}
async function playCard(inst, target) {
  const c = combat;
  if (c.busy || c.over) return;
  const def = CARDS[inst.id], fx = cardFx(inst);
  const cost = cardCost(c, inst);
  if (cost > c.energy) { toast('Not enough Energy ⚡'); return; }
  c.busy = true; c.selectedUid = null;
  c.energy -= cost;
  if (c.firstCardFree) c.firstCardFree = false;
  c.hand = c.hand.filter(x => x.uid !== inst.uid);
  const playedBefore = c.playedThisTurn;
  c.playedThisTurn++; run.cardsPlayed++;
  if (def.type === 'attack') c.attacksThisTurn++;
  sfx.card();
  logMsg(`🃏 You play ${cardName(inst)}.`);
  render();
  await sleep(160);

  const targets = fx.target === 'all' ? c.enemies.filter(e => e.hp > 0)
    : fx.target === 'enemy' ? [target].filter(Boolean) : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      for (const e of targets) {
        if (e.hp <= 0) continue;
        let base = fx.dmg + (fx.perPlayed ? fx.perPlayed * playedBefore : 0);
        if (fx.bonusBurn && e.burn > 0) base += fx.bonusBurn;
        const mirrorBonus = (def.type === 'attack' && c.attacksThisTurn === 1 && h === 0)
          ? (c.powers.mirror2 ? 10 : c.powers.mirror ? 6 : 0) : 0;
        await damageEnemy(e, base, { mirrorBonus });
        if (checkCombatEnd()) { c.busy = false; return; }
      }
    }
  }
  for (const e of targets) {
    if (e.hp <= 0) continue;
    if (fx.burn) { e.burn += fx.burn; floatText(enemyEl(e.uid), `🔥 +${fx.burn}`, 'burn'); sfx.burn(); }
    if (fx.weak) e.weak += fx.weak;
    if (fx.vuln) e.vuln += fx.vuln;
  }
  if (fx.block || fx.blockPerPlayed) {
    const gain = (fx.block || 0) + (fx.blockPerPlayed ? fx.blockPerPlayed * playedBefore : 0);
    c.block += gain; sfx.block(); blockFlash(heroEl()); floatText(heroEl(), `🛡️ +${gain}`, 'block');
  }
  if (fx.strength) c.strength += fx.strength;
  if (fx.power) { c.powers[fx.power] = true; toast(`🔆 Power active: ${def.name}`); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); sfx.heal(); floatText(heroEl(), `❤️ +${fx.heal}`, 'heal'); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.draw) drawCards(rng, c, fx.draw);
  if (def.type === 'power' || fx.exhaust) c.exhaustPile.push(inst); else c.discard.push(inst);
  c.busy = false;
  render();
  checkCombatEnd();
}
async function usePotion(i, target) {
  const c = combat, id = run.potions[i];
  if (!id || !c || c.busy) return;
  const p = POTIONS[id];
  run.potions[i] = null; armedPotion = -1;
  logMsg(`${p.icon} You drink ${p.name}.`);
  if (id === 'fire' && target) await damageEnemy(target, 12);
  else if (id === 'block') { c.block += 12; sfx.block(); blockFlash(heroEl()); }
  else if (id === 'energy') c.energy += 2;
  else if (id === 'heal') { run.hp = Math.min(run.maxHp, run.hp + 10); sfx.heal(); floatText(heroEl(), '❤️ +10', 'heal'); }
  else if (id === 'swift') drawCards(rng, c, 3);
  else if (id === 'strength') c.strength += 2;
  render(); checkCombatEnd();
}
async function endTurn() {
  const c = combat;
  if (!c || c.busy || c.over) return;
  c.busy = true; c.selectedUid = null; armedPotion = -1;
  // Discard hand except Retain cards.
  const keep = [];
  for (const inst of c.hand) (cardFx(inst).retain ? keep : c.discard).push(inst);
  c.hand = keep;
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  sfx.turn();
  await showBanner('🌊 Enemy turn');
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.burn > 0) {
      const tick = e.burn + (hasRelic('emberstone') ? 1 : 0);
      e.hp -= tick; e.burn = Math.max(0, e.burn - 1);
      render(); floatText(enemyEl(e.uid), `🔥 -${tick}`, 'burn'); sfx.burn();
      logMsg(`🔥 ${e.name} burns for ${tick}.`);
      await sleep(340);
      if (e.hp <= 0) { logMsg(`💥 ${e.name} burns away!`); render(); if (checkCombatEnd()) { c.busy = false; return; } continue; }
    }
    e.block = 0;
    const mv = e.intent;
    if (mv) await enemyAct(e, mv);
    if (checkCombatEnd()) { c.busy = false; return; }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    if (e.hp > 0) chooseIntent(rng, e);
    render();
    await sleep(180);
  }
  c.busy = false;
  if (!checkCombatEnd()) startPlayerTurn(false);
}
async function enemyAct(e, mv) {
  const c = combat;
  logMsg(`${e.name}: ${mv.label}.`);
  render(); await sleep(260);
  switch (mv.kind) {
    case 'attack': await damagePlayer(mv.dmg, e, e.name); break;
    case 'multi': for (let i = 0; i < mv.hits; i++) { await damagePlayer(mv.dmg, e, e.name); if (run.hp <= 0) return; } break;
    case 'defend': e.block += mv.block; sfx.block(); blockFlash(enemyEl(e.uid)); floatText(enemyEl(e.uid), `🛡️ +${mv.block}`, 'block'); break;
    case 'buff': e.strength += mv.str; floatText(enemyEl(e.uid), `💪 +${mv.str}`, 'burn'); sfx.relic(); break;
    case 'debuff':
      if (mv.weak) c.weak += mv.weak;
      if (mv.vuln) c.vuln += mv.vuln;
      floatText(heroEl(), '🌀 Hexed!', 'hurt'); sfx.hurt(); break;
    case 'burn': c.burn += mv.n; floatText(heroEl(), `🔥 Burn ${mv.n}`, 'burn'); sfx.burn(); break;
    case 'charge': e.charged = mv.dmg; floatText(enemyEl(e.uid), '⚠️ CHARGING', 'hurt'); sfx.heavy(); break;
    case 'summon': {
      e.summoned = true;
      const helper = makeEnemy(rng, rng.pick(['siltimp', 'moth']), c.row, 'normal');
      chooseIntent(rng, helper);
      c.enemies.push(helper);
      logMsg(`👥 ${e.name} calls a ${helper.name} from the flood!`);
      sfx.heavy(); break;
    }
  }
  render(); await sleep(220);
}
function combatVictory() {
  const c = combat;
  if (c.over) return;
  c.over = true; run.battles++;
  if (hasRelic('frogboots')) run.hp = Math.min(run.maxHp, run.hp + 3);
  sfx.victory();
  if (c.kind === 'boss') {
    endInfo = { win: true }; screen = 'end'; clearSave(); render(); return;
  }
  let gold = c.kind === 'elite' ? rng.int(45, 70) : rng.int(18, 34) + c.row * 2;
  if (hasRelic('tidecoin')) gold = Math.round(gold * 1.25);
  run.gold += gold; sfx.coin();
  reward = {
    gold, potion: maybePotion(),
    cards: rollRewardCards(rng, 3, c.kind === 'elite'),
    relicChoices: c.kind === 'elite' ? rollRelicChoices(2) : null,
  };
  screen = 'reward'; combat = null; saveRun(); render();
}
function gameOver() {
  if (screen === 'end') return;
  run.hp = Math.max(0, run.hp);
  endInfo = { win: false }; screen = 'end'; combat = null;
  clearSave(); sfx.defeat(); render();
}

// ---------------------------------------------------------------- render + input
function render() {
  let html = '';
  if (screen === 'cover') html = coverHTML();
  else if (screen === 'map') html = mapHTML();
  else if (screen === 'combat') html = combatHTML();
  else if (screen === 'reward') html = rewardHTML();
  else if (screen === 'rest') html = restHTML();
  else if (screen === 'shop') html = shopHTML();
  else if (screen === 'event') html = eventHTML();
  else if (screen === 'treasure') html = treasureHTML();
  else if (screen === 'end') html = endHTML();
  if (overlay === 'howto') html += howtoHTML();
  else if (overlay) html += deckOverlayHTML();
  app.innerHTML = html;
}
function onCardClick(uid) {
  const c = combat;
  if (!c || c.busy || c.over) return;
  const inst = c.hand.find(x => x.uid === uid);
  if (!inst) return;
  if (cardCost(c, inst) > c.energy) { toast('Not enough Energy ⚡'); return; }
  const fx = cardFx(inst);
  sfx.select();
  if (fx.target === 'enemy') {
    const alive = c.enemies.filter(e => e.hp > 0);
    if (alive.length === 1) { playCard(inst, alive[0]); return; }
    c.selectedUid = c.selectedUid === uid ? null : uid;
    render(); return;
  }
  playCard(inst, null);
}
app.addEventListener('click', ev => {
  const nodeBtn = ev.target.closest('[data-node]');
  if (nodeBtn) { enterNode(nodeBtn.dataset.node); return; }
  const enemyBox = ev.target.closest('.enemy');
  if (enemyBox && screen === 'combat' && combat && !combat.busy) {
    const e = combat.enemies.find(x => x.uid === Number(enemyBox.dataset.uid));
    if (e && e.hp > 0) {
      if (armedPotion >= 0) { usePotion(armedPotion, e); return; }
      if (combat.selectedUid !== null) {
        const inst = combat.hand.find(x => x.uid === combat.selectedUid);
        if (inst) { playCard(inst, e); return; }
      }
    }
  }
  const potionBtn = ev.target.closest('[data-potion]');
  if (potionBtn && screen === 'combat' && combat && !combat.busy) {
    const i = Number(potionBtn.dataset.potion);
    if (POTIONS[run.potions[i]].target === 'enemy' && combat.enemies.filter(e => e.hp > 0).length > 1) {
      armedPotion = armedPotion === i ? -1 : i; combat.selectedUid = null; render();
    } else {
      usePotion(i, combat.enemies.find(e => e.hp > 0));
    }
    return;
  }
  const rewardCard = ev.target.closest('[data-reward-card]');
  if (rewardCard) {
    run.deck.push({ id: rewardCard.dataset.rewardCard, up: false });
    toast(`🃏 Added ${CARDS[rewardCard.dataset.rewardCard].name} to your deck`);
    sfx.card(); finishRoom(); return;
  }
  const rewardRelic = ev.target.closest('[data-reward-relic]');
  if (rewardRelic) { gainRelic(rewardRelic.dataset.rewardRelic); reward.relicChoices = null; saveRun(); render(); return; }
  const treasureBtn = ev.target.closest('[data-treasure]');
  if (treasureBtn) {
    run.gold += treasure.gold; sfx.coin();
    if (treasureBtn.dataset.treasure) gainRelic(treasureBtn.dataset.treasure);
    toast(`🪙 +${treasure.gold} gold`); finishRoom(); return;
  }
  const upgradeBox = ev.target.closest('[data-upgrade]');
  if (upgradeBox) {
    const i = Number(upgradeBox.dataset.upgrade);
    run.deck[i].up = true; sfx.relic();
    toast(`🔆 Upgraded ${cardName(run.deck[i])}`); finishRoom(); return;
  }
  const removeBox = ev.target.closest('[data-remove]');
  if (removeBox) {
    const i = Number(removeBox.dataset.remove);
    run.gold -= shop.removePrice; shop.removed = true; shop.removing = false;
    toast(`✂️ Removed ${CARDS[run.deck[i].id].name}`);
    run.deck.splice(i, 1); sfx.coin(); saveRun(); render(); return;
  }
  const eventBtn = ev.target.closest('[data-event]');
  if (eventBtn) {
    const ch = eventState.ev.choices[Number(eventBtn.dataset.event)];
    eventState.result = ch.run(); saveRun(); render(); return;
  }
  const buyCard = ev.target.closest('[data-buy-card]');
  if (buyCard) {
    const it = shop.cards[Number(buyCard.dataset.buyCard)];
    if (run.gold >= it.price && !it.sold) {
      run.gold -= it.price; it.sold = true;
      run.deck.push({ id: it.id, up: false }); sfx.coin();
      toast(`🃏 Bought ${CARDS[it.id].name}`); saveRun(); render();
    }
    return;
  }
  const cardBox = ev.target.closest('.hand .card');
  if (cardBox && screen === 'combat') { onCardClick(Number(cardBox.dataset.uid)); return; }

  const act = ev.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  switch (act) {
    case 'start': newRun(seed); screen = 'map'; sfx.select(); render(); break;
    case 'continue': {
      const data = loadSave();
      if (data) { run = data.run; seed = run.seed; rng = new Rng(seed); rng.s = data.rngState >>> 0; screen = 'map'; render(); }
      break;
    }
    case 'howto': overlay = 'howto'; render(); break;
    case 'deck': overlay = 'deck'; render(); break;
    case 'drawpile': overlay = 'drawpile'; render(); break;
    case 'discardpile': overlay = 'discardpile'; render(); break;
    case 'close-overlay': overlay = null; render(); break;
    case 'mute': setMuted(!isMuted()); render(); break;
    case 'end-turn': endTurn(); break;
    case 'reward-skip': finishRoom(); break;
    case 'leave-room': finishRoom(); break;
    case 'rest-heal': {
      const amt = Math.round(run.maxHp * 0.3 * (hasRelic('kettle') ? 1.5 : 1));
      run.hp = Math.min(run.maxHp, run.hp + amt); sfx.heal();
      toast(`🛏️ Rested: +${amt} HP`); finishRoom(); break;
    }
    case 'rest-upgrade': restMode = 'upgrade'; render(); break;
    case 'rest-back': restMode = null; render(); break;
    case 'buy-relic':
      if (shop.relic && run.gold >= shop.relic.price) {
        run.gold -= shop.relic.price; shop.relic.sold = true;
        gainRelic(shop.relic.id); saveRun(); render();
      } break;
    case 'buy-potion': {
      const slot = run.potions.indexOf(null);
      if (slot >= 0 && run.gold >= shop.potion.price && !shop.potion.sold) {
        run.gold -= shop.potion.price; shop.potion.sold = true;
        run.potions[slot] = shop.potion.id; sfx.coin(); saveRun(); render();
      } break;
    }
    case 'shop-remove': shop.removing = true; render(); break;
    case 'shop-back': shop.removing = false; render(); break;
    case 'restart': newRun(randomSeedWord(new Rng(Date.now() % 2147483647))); screen = 'map'; render(); break;
    case 'restart-same': newRun(run.seed); screen = 'map'; render(); break;
    case 'to-cover': screen = 'cover'; render(); break;
  }
});
document.addEventListener('keydown', ev => {
  if (overlay) { if (ev.key === 'Escape') { overlay = null; render(); } return; }
  if (screen !== 'combat' || !combat || combat.busy) return;
  if (ev.key >= '1' && ev.key <= '9') {
    const inst = combat.hand[Number(ev.key) - 1];
    if (inst) onCardClick(inst.uid);
  } else if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault(); endTurn();
  } else if (ev.key === 'Escape') {
    combat.selectedUid = null; armedPotion = -1; render();
  }
});

// ---------------------------------------------------------------- screenshot scenes
function setupShot(kind) {
  seed = 'lantern-42';
  newRun(seed);
  run.gold = 128; run.relics = ['brasswick', 'emberstone', 'tidecoin'];
  run.potions = ['fire', 'energy'];
  run.deck.push({ id: 'flurry', up: true }, { id: 'kindle', up: false }, { id: 'aegis', up: false }, { id: 'emberjab', up: true });
  if (kind === 'cover') { run = null; clearSave(); screen = 'cover'; render(); return; }
  // Walk a plausible path up the tower for map/combat/reward shots.
  let cur = run.map.nodes.find(n => n.row === 0);
  run.visited = [cur.id];
  for (let r = 0; r < 4; r++) { cur = nodeById(run.map, cur.next[0]); run.visited.push(cur.id); }
  run.currentId = cur.id; run.floor = cur.row + 1; run.hp = 54;
  if (kind === 'map') { screen = 'map'; render(); return; }
  if (kind === 'reward') {
    reward = { gold: 47, potion: POTIONS.fire, cards: ['inferno', 'rhythm', 'aegis'], relicChoices: null };
    screen = 'reward'; render(); return;
  }
  if (kind === 'combat') {
    combat = createCombat(rng, run, ['reedwraith', 'crab'], 'battle', 5);
    screen = 'combat';
    combat.turn = 3; combat.energy = 3; combat.block = 7; combat.strength = 1;
    combat.enemies[0].intent = { kind: 'attack', dmg: 11, label: 'Reed lash' };
    combat.enemies[0].burn = 3; combat.enemies[0].hp -= 9;
    combat.enemies[1].intent = { kind: 'defend', block: 10, label: 'Kettle up' };
    combat.enemies[1].block = 6; combat.enemies[1].vuln = 1;
    combat.hand = ['emberjab', 'flurry', 'brace', 'kindle', 'sweep'].map((id, i) => makeCardInst(id, i === 0));
    combat.drawPile = combat.drawPile.slice(0, 7); combat.discard = [makeCardInst('strike'), makeCardInst('guard')];
    combat.log = ['⚔️ Reed Wraith & Cistern Crab block the stair.', '🃏 You play Wick Spark.'];
    banner = '⚔️ Turn 3 — your move';
    render(); return;
  }
  screen = 'cover'; render();
}
const shot = params.get('shot');
if (shot) setupShot(shot);
else render();
