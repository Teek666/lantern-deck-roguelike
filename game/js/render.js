// All art is hand-drawn inline SVG — no image files, no fonts, no network.
import { CARDS, cardName, RARITY_COLOR } from './cards.js';

export function frogSVG(size = 150, mood = 'idle') {
  const mouth = mood === 'hurt' ? 'M78 96 q12 -8 24 0' : mood === 'win' ? 'M74 92 q16 14 32 0' : 'M78 94 q12 8 24 0';
  return `<svg viewBox="0 0 180 190" width="${size}" height="${size * 1.05}" class="frog-svg" aria-label="Teek the lamplighter frog">
  <ellipse cx="90" cy="176" rx="52" ry="9" fill="rgba(0,0,0,.35)"/>
  <path d="M52 118 q-14 34 -4 52 l16 0 q-4 -28 4 -44z" fill="#3a4a52"/>
  <path d="M128 118 q14 34 4 52 l-16 0 q4 -28 -4 -44z" fill="#3a4a52"/>
  <path d="M58 108 q32 -16 64 0 l6 62 q-38 12 -76 0z" fill="#5b4a3a"/>
  <path d="M58 108 q32 -16 64 0 l2 20 q-34 -12 -68 0z" fill="#6d5942"/>
  <path d="M78 104 h24 l-4 44 h-16z" fill="#f3ead8"/>
  <path d="M86 104 h8 l-2 16 h-4z" fill="#b8452e"/>
  <circle cx="90" cy="72" r="42" fill="#f7c948"/>
  <circle cx="72" cy="44" r="13" fill="#f7c948"/><circle cx="108" cy="44" r="13" fill="#f7c948"/>
  <circle cx="72" cy="44" r="8.5" fill="#2e9e5b"/><circle cx="108" cy="44" r="8.5" fill="#2e9e5b"/>
  <circle cx="72" cy="44" r="3.6" fill="#12211a"/><circle cx="108" cy="44" r="3.6" fill="#12211a"/>
  <circle cx="74.5" cy="41" r="1.6" fill="#fff"/><circle cx="110.5" cy="41" r="1.6" fill="#fff"/>
  <ellipse cx="62" cy="86" rx="8" ry="5" fill="#f0a35e" opacity=".65"/>
  <ellipse cx="118" cy="86" rx="8" ry="5" fill="#f0a35e" opacity=".65"/>
  <path d="${mouth}" stroke="#7a4a21" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <path d="M44 40 q46 -30 92 0 l-4 10 q-42 -20 -84 0z" fill="#6d4c2f"/>
  <path d="M56 32 q34 -22 68 0 l0 8 q-34 -16 -68 0z" fill="#7d5a38"/>
  <rect x="118" y="36" width="34" height="7" rx="3.5" fill="#5d3f24" transform="rotate(6 118 36)"/>
  <g class="lantern-swing">
    <line x1="140" y1="112" x2="150" y2="128" stroke="#3a2c1c" stroke-width="3"/>
    <rect x="138" y="128" width="24" height="30" rx="4" fill="#2b2b26" stroke="#c98a2e" stroke-width="2.5"/>
    <circle cx="150" cy="143" r="8" fill="#ffd97a"/>
    <circle cx="150" cy="143" r="15" fill="#ffbe4a" opacity=".28"/>
  </g>
  <path d="M126 112 q16 4 18 16" stroke="#f7c948" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M54 112 q-14 10 -12 24" stroke="#f7c948" stroke-width="9" fill="none" stroke-linecap="round"/>
</svg>`;
}

const ENEMY_SHAPES = {
  siltimp: c => `<path d="M50 88 q-26 -6 -22 -34 q3 -24 22 -26 q19 2 22 26 q4 28 -22 34z" fill="${c}"/><circle cx="40" cy="52" r="5" fill="#12211a"/><circle cx="60" cy="52" r="5" fill="#12211a"/><path d="M38 68 q12 8 24 0" stroke="#12211a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 30 q-8 -14 -18 -16 M70 30 q8 -14 18 -16" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  moth: c => `<ellipse cx="26" cy="46" rx="24" ry="14" fill="${c}" opacity=".75" transform="rotate(-24 26 46)"/><ellipse cx="74" cy="46" rx="24" ry="14" fill="${c}" opacity=".75" transform="rotate(24 74 46)"/><ellipse cx="50" cy="58" rx="13" ry="26" fill="${c}"/><circle cx="44" cy="40" r="4.5" fill="#1c1430"/><circle cx="56" cy="40" r="4.5" fill="#1c1430"/><path d="M44 30 q-8 -16 -18 -20 M56 30 q8 -16 18 -20" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  reedwraith: c => `<path d="M50 8 q20 26 16 52 q-2 22 8 32 q-24 -8 -48 0 q10 -10 8 -32 q-4 -26 16 -52z" fill="${c}" opacity=".9"/><circle cx="42" cy="44" r="4.5" fill="#eafff6"/><circle cx="58" cy="44" r="4.5" fill="#eafff6"/><ellipse cx="50" cy="60" rx="5" ry="8" fill="#0d2a24"/><path d="M28 84 q-4 -30 -12 -44 M72 84 q4 -30 12 -44" stroke="#3f7d5e" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  crab: c => `<ellipse cx="50" cy="62" rx="30" ry="22" fill="${c}"/><circle cx="38" cy="40" r="6" fill="${c}"/><circle cx="62" cy="40" r="6" fill="${c}"/><circle cx="38" cy="40" r="2.6" fill="#20130c"/><circle cx="62" cy="40" r="2.6" fill="#20130c"/><path d="M18 56 q-16 -14 -8 -26 q12 -4 16 10z M82 56 q16 -14 8 -26 q-12 -4 -16 10z" fill="${c}"/><path d="M26 80 l-14 10 M40 84 l-8 12 M60 84 l8 12 M74 80 l14 10" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M36 58 q14 8 28 0" stroke="#7a3a22" stroke-width="3" fill="none"/>`,
  acolyte: c => `<path d="M50 14 q22 8 20 34 l6 44 h-52 l6 -44 q-2 -26 20 -34z" fill="${c}"/><circle cx="50" cy="42" r="15" fill="#dfe9e4"/><circle cx="44" cy="42" r="3" fill="#16222e"/><circle cx="56" cy="42" r="3" fill="#16222e"/><path d="M42 54 q8 5 16 0" stroke="#16222e" stroke-width="2.5" fill="none"/><path d="M72 62 q14 4 12 18 l-16 0 q-2 -12 4 -18z" fill="#c9a24a"/><path d="M30 24 q20 -14 40 0 l-4 8 q-16 -9 -32 0z" fill="#2c4258"/>`,
  eel: c => `<path d="M14 76 q22 -34 44 -30 q24 4 28 -22" stroke="${c}" stroke-width="17" fill="none" stroke-linecap="round"/><circle cx="84" cy="22" r="11" fill="${c}"/><circle cx="87" cy="20" r="3" fill="#0b2420"/><path d="M92 27 q6 2 8 -2" stroke="#0b2420" stroke-width="2.5" fill="none"/><path d="M30 58 l-8 -12 M48 48 l-4 -14" stroke="#ffd97a" stroke-width="3" stroke-linecap="round"/>`,
  brute: c => `<path d="M24 92 q-6 -44 10 -60 q16 -12 32 0 q16 16 10 60z" fill="${c}"/><circle cx="50" cy="34" r="15" fill="${c}"/><circle cx="44" cy="34" r="3" fill="#1d2410"/><circle cx="56" cy="34" r="3" fill="#1d2410"/><path d="M40 46 h20" stroke="#1d2410" stroke-width="3.5" stroke-linecap="round"/><path d="M22 48 q-16 16 -12 36 M78 48 q16 16 12 36" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
  lanternthief: c => `<path d="M50 16 q20 6 18 30 l8 46 h-52 l8 -46 q-2 -24 18 -30z" fill="#4a3b28"/><circle cx="50" cy="40" r="14" fill="${c}"/><path d="M36 38 h28" stroke="#241a0e" stroke-width="7"/><circle cx="44" cy="38" r="2.6" fill="#fff2d8"/><circle cx="56" cy="38" r="2.6" fill="#fff2d8"/><rect x="70" y="58" width="17" height="22" rx="3" fill="#2b2b26" stroke="#c98a2e" stroke-width="2"/><circle cx="78" cy="69" r="5.5" fill="#ffd97a"/>`,
  keeper: c => `<path d="M50 10 q24 8 22 38 l8 46 h-60 l8 -46 q-2 -30 22 -38z" fill="${c}"/><circle cx="50" cy="40" r="16" fill="#e8d8ce"/><circle cx="43" cy="40" r="3.2" fill="#2a1220"/><circle cx="57" cy="40" r="3.2" fill="#2a1220"/><path d="M40 54 q10 -6 20 0" stroke="#2a1220" stroke-width="3" fill="none"/><path d="M76 30 q18 22 6 44 q-10 -6 -8 -20" stroke="#d8d8d8" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="50" cy="72" r="6" fill="#ffd97a"/>`,
  choir: c => `<g fill="${c}"><path d="M28 92 q-4 -40 8 -54 q12 14 8 54z"/><path d="M50 94 q-5 -52 10 -68 q15 16 10 68z"/><path d="M72 92 q-4 -40 8 -54 q12 14 8 54z" transform="translate(-16 0)"/></g><circle cx="36" cy="50" r="3" fill="#efeaff"/><circle cx="60" cy="42" r="3" fill="#efeaff"/><ellipse cx="60" cy="56" rx="4" ry="7" fill="#1c1430"/><ellipse cx="36" cy="62" rx="3.4" ry="6" fill="#1c1430"/>`,
  leviathan: c => `<path d="M6 78 q16 -30 44 -30 q30 0 44 22 q-22 14 -44 12 q-26 -2 -44 -4z" fill="${c}"/><circle cx="76" cy="58" r="4" fill="#0e2238"/><path d="M84 70 q8 4 12 0" stroke="#0e2238" stroke-width="3" fill="none"/><path d="M30 50 q6 -18 20 -22 q-2 14 -8 22z" fill="${c}" opacity=".8"/><path d="M14 84 q10 8 22 2 M52 88 q12 6 24 0" stroke="#9fd4e8" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  warden: c => `<path d="M50 6 q26 8 24 42 l10 50 h-68 l10 -50 q-2 -34 24 -42z" fill="#33302e"/><circle cx="50" cy="38" r="17" fill="#cfc4b4"/><circle cx="43" cy="38" r="3.4" fill="#ff5a3c"/><circle cx="57" cy="38" r="3.4" fill="#ff5a3c"/><path d="M40 52 q10 6 20 0" stroke="#241d16" stroke-width="3" fill="none"/><path d="M28 22 q22 -16 44 0 l-5 9 q-17 -10 -34 0z" fill="#1f1d1b"/><path d="M78 44 q20 6 18 30 l-20 0 q-2 -20 2 -30z" fill="#4a4238" stroke="#8a7a5c" stroke-width="2.5"/><circle cx="50" cy="76" r="8" fill="#3a3a36" stroke="#6a5a3c" stroke-width="2.5"/><circle cx="50" cy="76" r="3" fill="#ff8a5c"/>`,
};
export function enemySVG(e, size = 130) {
  const shape = (ENEMY_SHAPES[e.id] || ENEMY_SHAPES.siltimp)(e.hue);
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="enemy-svg">${shape}</svg>`;
}
export function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])); }

export function cardHTML(inst, opts = {}) {
  const def = CARDS[inst.id];
  const cost = opts.cost !== undefined ? opts.cost : def.cost;
  const cls = ['card', 'rar-' + def.rarity, 'type-' + def.type,
    opts.playable ? 'playable' : '', opts.selected ? 'selected' : '',
    opts.dim ? 'dim' : '', opts.small ? 'small' : ''].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const key = opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : '';
  return `<div class="${cls}" data-uid="${inst.uid}" data-card="${inst.id}"${style} role="button" tabindex="0"
    title="${esc(def.name)} — ${esc(def.text)}">
    <div class="card-cost">${cost}</div>${key}
    <div class="card-name">${esc(cardName(inst))}</div>
    <div class="card-art">${def.art}</div>
    <div class="card-type">${def.type} · ${def.rarity}</div>
    <div class="card-text">${esc(def.text)}</div>
    <div class="card-rarity" style="background:${RARITY_COLOR[def.rarity]}"></div>
  </div>`;
}
export function hpBar(hp, max, cls = '') {
  const pct = Math.max(0, Math.min(100, hp / max * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${Math.max(0, hp)} / ${max}</span></div>`;
}
export function statusChips(o) {
  const chips = [];
  if (o.block > 0) chips.push(`<span class="chip block" title="Block absorbs damage">🛡️ ${o.block}</span>`);
  if (o.strength) chips.push(`<span class="chip str" title="Strength: attacks deal more">💪 ${o.strength}</span>`);
  if (o.burn > 0) chips.push(`<span class="chip burn" title="Burn: damage at start of turn, then -1">🔥 ${o.burn}</span>`);
  if (o.weak > 0) chips.push(`<span class="chip weak" title="Weak: attacks deal 25% less">🌀 Weak ${o.weak}</span>`);
  if (o.vuln > 0) chips.push(`<span class="chip vuln" title="Vulnerable: takes 50% more attack damage">💥 Vuln ${o.vuln}</span>`);
  return chips.join('');
}
