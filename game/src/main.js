// WAITED TWO TURNS, FIRES THREE — turn-based terrace volley tactics.
// bankShot: holding still banks +1 extra shot (cap 3). priceVolley: shots = 1 + bank.
// spendVolley: firing spends the whole bank at once. declareIntent: foes announce
// a sentence with a number and how they read your bank, before they act.
import { KEEPERS, FOE_KINDS, MAPS, RULE, INVENTORY, SCORE } from './data.js';
import { W, H, GRID, tileXY, rr, panel, text, wrap, drawBackdrop, drawTerraces, drawKeeper, drawFoe, drawSluice, grain } from './render.js';

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const shot = new URLSearchParams(location.search).get('shot');

export function bankShot(u) { u.bank = Math.min(3, u.bank + 1); u.waited = u.bank; return u.bank; }
export function priceVolley(u) { return { shots: 1 + u.bank, each: u.shot, total: (1 + u.bank) * u.shot }; }
export function spendVolley(u) { const p = priceVolley(u); u.bank = 0; u.waited = 0; return p; }
export function declareIntent(foe, target) {
  return `${foe.name.toUpperCase()} INTENDS: ${foe.verb} ${target} for ${foe.dmg} next turn. READS YOU: ${foe.reads}.`;
}
export function readsYourBank(foe, keeper) {
  return keeper.bank >= 2 ? `${foe.name} sees ${keeper.name} banked ${keeper.bank} and charges the gate, not ${keeper.name}.`
    : `${foe.name} ignores ${keeper.name}'s empty bank and hunts the sluice.`;
}

// ---- shot states: one run, numbers monotone, every sum derivable from SCORE ----
const K = (i, c, r, bank, hp) => ({ ...KEEPERS[i], c, r, bank, waited: bank, hp: hp ?? KEEPERS[i].hp, side: 'keeper' });
const F = (name, species, rank, c, r, hp, dmg) => ({ name, species, rank, c, r, hp, dmg, side: 'foe' });

const SHOTS = [
  { // frame 0 cover: Map 3, the payoff moment. 2,310 + 210 = 2,520.
    palette: 'noon', map: 'Map 3 · The High Terrace', turn: 'Turn 7/12', score: 2520, routed: 12, gates: 'gates 2/5 held + Gate-3 at risk',
    headline: 'WAITED 2 TURNS — FIRES 3 SHOTS: 7 + 7 + 7 = 21', headSub: 'Maia held still twice. Now the whole bank leaves at once.',
    keepers: [K(0, 2, 2, 2), K(1, 1, 4, 1), K(2, 3, 5, 0), K(4, 0, 1, 1), K(5, 4, 4, 0), K(3, 1, 6, 0)],
    foes: [F('Brusk', 'Mud-boar', 'Captain', 7, 2, 20, 9), F('Pell', 'Dike-rat', 'Brute', 8, 4, 15, 7), F('Sable', 'Heron-thief', 'Young', 6, 0, 9, 4)],
    sluices: [[8, 2, 'Sluice-3', 9, 18], [9, 5, 'Sluice-2', 14, 18]],
    waitedStamps: [[2, 3, 'WAITED 1'], [1, 2, 'WAITED 2']], hero: 0, target: 0, range: 5,
    choices: [
      ['1  FIRE ALL 3', '21 dmg ≥ 20 HP: Brusk routed, +210', '(foe 120 + banked volley 90).', 'Score 2,310 + 210 = 2,520. Bank 2→0.', 'Routed 12 → 13. Sluice-3 safe.'],
      ['2  WAIT 1 MORE', 'Bank 2→3, tomorrow 4×7 = 28 —', 'but Brusk smashes Sluice-3:', '9 dmg into 9 HP → 0. Gate lost,', 'bonus 300 gone, row 6 floods.'],
      ['3  STEP & FIRE 1', 'Only 7 dmg: Brusk 20 → 13.', 'Keep bank +2, but Maia leaves', 'bund cover +2 and enters his', 'charge range 6.'],
    ],
    intent: 'BRUSK INTENDS: smash Sluice-3 for 9 next turn (9 HP → 0). READS YOU: you banked twice, so he charges the gate, not Maia.',
    threat: 'FLOODGATE OPENS IN 3 TURNS — row 6 floods; 4 keepers standing in the wet.',
    audit: 'AUDIT ✓ 2,310+210=2,520 · 7+7+7=21≥20 · bank 2/3 · routed 12→13 · gates 2/5',
  },
  { // frame 1 breadth: Map 4. 15x120+3x300+5x90 = 3,150.
    palette: 'channel', map: 'Map 4 · Floodgate Row', turn: 'Turn 5/12', score: 3150, routed: 15, gates: 'gates 3/5 held + Gate-4 at risk',
    headline: 'SIX KEEPERS, SIX BANKS: 0 · 1 · 2 · 3 · 1 · 2', headSub: 'Toma waited 3 — his volley is 6 × 4 shots = 24.',
    keepers: [K(0, 1, 2, 2), K(1, 3, 3, 3), K(2, 5, 5, 0), K(3, 2, 6, 1), K(4, 0, 0, 1), K(5, 4, 1, 2)],
    foes: [F('Vess', 'Mud-boar', 'Brute', 7, 3, 15, 7), F('Nib', 'Dike-rat', 'Captain', 8, 5, 20, 9), F('Odo', 'Tax-collector', 'Brute', 6, 1, 15, 7), F('Wren', 'Heron-thief', 'Brute', 9, 0, 15, 7)],
    sluices: [[8, 3, 'Sluice-1', 12, 18], [9, 6, 'Sluice-3', 16, 18]],
    waitedStamps: [[3, 4, 'WAITED 2'], [2, 3, 'WAITED 3'], [1, 3, 'WAITED 2'], [4, 2, 'WAITED 2']],
    hero: 1, target: 0, range: 3,
    choices: [
      ['1  TOMA FIRES 4', 'Waited 3 → 6 × 4 shots = 24.', 'Vess 15 HP routed, +210.', 'Score 3,150 → 3,360 if fired.', 'Bank 3→0.'],
      ['2  HOLD THE ROW', 'Hold 2 of 3 sluices to Turn 12.', 'Objective: routed 15, score 3,150.', 'An mends Sluice-1 +4 (12→16).'],
      ['3  BO SHOVES NIB', 'Bo pushes Nib 2 tiles off', 'Sluice-3, keeps bank 2,', 'takes 8 counter-damage.'],
    ],
    intent: 'NIB INTENDS: gnaw Sluice-3 for 9. ODO INTENDS: seize Sef, who moved. WREN INTENDS: dive on Toma, banked 3.',
    threat: 'FLOODGATE IN 4 TURNS — channel row rises. Bund +2 · reeds hide · mud slides.',
    audit: 'AUDIT ✓ 15×120+3×300+5×90=3,150 · 6×4=24 · banks 0–3 · sluices 3/map',
  },
  { // frame 2 boss: Map 5 golden hour. 17x120+4x300+7x90 = 3,870.
    palette: 'golden', map: "Map 5 · Vesska's Dike", turn: 'Turn 6/8', score: 3870, routed: 17, gates: 'gates 4/5 held + Gate-5 at risk',
    headline: 'WAITED 3 TURNS — FIRES 4: 6 × 4 = 24', headSub: 'AN: “Hold the wheel, Maia. One more volley.”',
    keepers: [K(1, 3, 3, 3, 15), K(0, 2, 1, 2), K(3, 6, 5, 1, 8), K(5, 5, 2, 1, 18), K(4, 1, 5, 2), K(2, 4, 6, 0)],
    foes: [F('Vesska', 'Mud-boar', 'Captain', 7, 3, 46, 12), F('Sable', 'Heron-thief', 'Captain', 8, 1, 20, 9)],
    sluices: [[8, 5, 'Gate-5 sluice', 10, 18]],
    waitedStamps: [[3, 4, 'WAITED 2'], [2, 3, 'WAITED 3'], [2, 2, 'WAITED 2']],
    hero: 0, target: 0, range: 3, boss: true,
    choices: [
      ['1  TOMA FIRES 4', '6 × 4 = 24 into Vesska:', '46 → 22 HP. Bank 3/3 FULL', 'spent to 0. She cannot', 'reach the gate this turn.'],
      ['2  WAIT — BANK FULL', 'Bank 3/3 FULL: waiting gains', 'nothing. Vesska rams the last', 'sluice 12 into 10 HP → broken.', 'Gate-5 and 300 lost.'],
      ['3  BO PUSHES HER', 'Bo shoves Vesska 2 tiles off', 'the gate row. Toma keeps', 'bank 3. Bo eats 8 counter.', 'Bo 18 → 10 HP.'],
    ],
    intent: 'VESSKA, THE DIKE-BREAKER (46 HP) INTENDS: ram the last sluice for 12 (10 HP → broken). READS YOU: Toma banked 3, so she goes for the gate.',
    threat: 'DIKE BREAKS IN 2 TURNS if Vesska stands on the gate row. Score 3,870 · routed 17 · gates 4/5.',
    audit: 'AUDIT ✓ 17×120+4×300+7×90=3,870 · 46−24=22 · bank 3/3 FULL',
  },
];

// ---- playable state (same rules, deterministic seed) ----
let game = null;
function newGame(mapIdx = 2) {
  const s = SHOTS[0];
  game = { ...structuredClone(s), sel: 0, msg: 'Click a keeper, click a lit tile to move, click a foe in range to fire. H = hold & bank. Space = end turn.', over: false, mapIdx };
  return game;
}

function drawTopStrip(st) {
  panel(ctx, 12, 10, W - 24, 52, 'rgba(43,32,16,0.92)');
  text(ctx, 'WAITED TWO TURNS, FIRES THREE', 28, 43, 21, '#ffe9b0', 900);
  text(ctx, `${st.map} · ${st.turn}`, 420, 43, 19, '#fff6dd', 800);
  text(ctx, `SCORE ${st.score.toLocaleString('en-US')}`, 800, 44, 25, '#ffd94c', 900);
  text(ctx, `routed ${st.routed} · ${st.gates}`, 1264, 43, 16.5, '#cfe8c8', 800, 'right');
}
function drawHeadline(st) {
  panel(ctx, 12, 68, W - 24, 58, 'rgba(255,246,214,0.97)');
  text(ctx, st.headline, 28, 108, 40, '#8a1e12', 900);
}
function drawTurnOrder(st) {
  const units = [...st.keepers, ...st.foes].slice(0, 7);
  units.forEach((u, i) => {
    const x = 24 + i * 118, y = GRID.y + GRID.rows * GRID.th + 12;
    rr(ctx, x, y, 110, 34, 9); ctx.fillStyle = u.side === 'keeper' ? 'rgba(30,58,90,0.92)' : 'rgba(122,30,20,0.92)'; ctx.fill();
    text(ctx, `${i + 1} ${u.name} ${u.hp}`, x + 9, y + 22, 15.5, '#fff6dd', 800);
    if (u.bank != null) for (let b = 0; b < 3; b++) { ctx.beginPath(); ctx.arc(x + 74 + b * 11, y + 26, 4, 0, 7); ctx.fillStyle = b < u.bank ? '#ffd94c' : 'rgba(255,255,255,0.3)'; ctx.fill(); }
  });
  text(ctx, 'turn order →', 862, GRID.y + GRID.rows * GRID.th + 34, 16, '#3a2a12', 800);
}
function drawDecisionPanel(st) {
  const x = 852, y = GRID.y, w = 412, h = GRID.rows * GRID.th;
  panel(ctx, x, y, w, h);
  text(ctx, 'THE DECISION — priced, numbered', x + 18, y + 32, 20, '#8a1e12', 900);
  let yy = y + 44;
  st.choices.forEach((ch, i) => {
    const bh = 126;
    rr(ctx, x + 14, yy, w - 28, bh, 12);
    ctx.fillStyle = i === 0 ? '#ffe9b0' : '#f3ecd8'; ctx.fill();
    ctx.strokeStyle = i === 0 ? '#c62f2f' : '#a68a5a'; ctx.lineWidth = i === 0 ? 3 : 1.8; ctx.stroke();
    text(ctx, ch[0], x + 28, yy + 30, 22, i === 0 ? '#8a1e12' : '#2b1d0e', 900);
    ch.slice(1).forEach((ln, j) => text(ctx, ln, x + 28, yy + 54 + j * 20, 17, '#2b1d0e', 600));
    yy += bh + 10;
  });
  text(ctx, 'Press 1 / 2 / 3 · H hold & bank · Space end turn', x + 18, y + h - 16, 16, '#5a4020', 800);
}
function drawFooter(st) {
  const y = 712;
  panel(ctx, 12, y, W - 24, 76, 'rgba(43,32,16,0.94)');
  wrap(ctx, st.intent, 28, y + 25, 690, 16.5, 20, '#ffe9b0', 700);
  text(ctx, '⚠ ' + st.threat, 28, y + 68, 16.5, '#ffb08a', 800);
  text(ctx, st.audit, 1264, y + 25, 15, '#a8e6a0', 800, 'right');
  text(ctx, RULE, 1264, y + 48, 15.5, '#fff6dd', 700, 'right');
  text(ctx, INVENTORY, 1264, y + 68, 15.5, '#cfe8c8', 700, 'right');
}
function drawBoard(st) {
  drawBackdrop(ctx, st.palette);
  drawTerraces(ctx, st.palette);
  // move tiles + range ring around hero
  const hero = st.keepers[st.hero ?? st.sel ?? 0];
  if (hero) {
    const [hx, hy] = tileXY(hero.c, hero.r);
    ctx.strokeStyle = 'rgba(198,47,47,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.ellipse(hx, hy, (st.range || hero.range) * GRID.tw * 0.62, (st.range || hero.range) * GRID.th * 0.62, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, `range ${st.range || hero.range}`, Math.max(24, hx - (st.range || hero.range) * GRID.tw * 0.62), hy - 8, 16, '#8a1e12', 900);
    ctx.fillStyle = 'rgba(80,180,255,0.35)';
    for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
      if (Math.abs(c - hero.c) + Math.abs(r - hero.r) <= hero.move && !(c === hero.c && r === hero.r))
        ctx.fillRect(GRID.x + c * GRID.tw + 5, GRID.y + r * GRID.th + 5, GRID.tw - 10, GRID.th - 10);
    }
    text(ctx, `move ${hero.move} · bund cover +2`, GRID.x + 14, GRID.y + 24, 16, '#123a5a', 900);
  }
  for (const [c, r, label] of st.waitedStamps || []) {
    const [x, y] = tileXY(c, r);
    ctx.save(); ctx.translate(x, y + 24); ctx.rotate(-0.06);
    rr(ctx, -44, -13, 88, 24, 6); ctx.fillStyle = 'rgba(198,47,47,0.92)'; ctx.fill();
    text(ctx, label, 0, 4, 15, '#fff6dd', 900, 'center'); ctx.restore();
  }
  for (const [c, r, label, hp, max] of st.sluices) drawSluice(ctx, c, r, label, hp, max);
  // dotted volley lines hero -> target, one per banked shot + 1
  const target = st.foes[st.target ?? 0];
  if (hero && target) {
    const [hx, hy] = tileXY(hero.c, hero.r), [tx, ty] = tileXY(target.c, target.r);
    const shots = 1 + hero.bank;
    for (let i = 0; i < shots; i++) {
      ctx.strokeStyle = '#c62f2f'; ctx.lineWidth = 3.5; ctx.setLineDash([2, 9]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx + 30, hy - 40);
      ctx.quadraticCurveTo((hx + tx) / 2, Math.min(hy, ty) - 90 - i * 26, tx - 30, ty - 18 - i * 8); ctx.stroke();
    }
    ctx.setLineDash([]);
    text(ctx, `${shots} shots × ${hero.shot} = ${shots * hero.shot}`, (hx + tx) / 2, Math.min(hy, ty) - 104, 24, '#8a1e12', 900, 'center');
  }
  st.keepers.forEach((u, i) => drawKeeper(ctx, u, i === (st.hero ?? 0)));
  st.foes.forEach((u, i) => drawFoe(ctx, u, !!st.boss && i === 0));
  grain(ctx, 0.045);
}
function drawTrophy() {
  const st = { palette: 'golden', map: 'Campaign complete', turn: '34/40 turns', score: 5010, routed: 18, gates: 'gates 5/5 held' };
  drawBackdrop(ctx, 'golden'); drawTerraces(ctx, 'golden', { seed: 41 });
  const team = [K(0, 2, 2, 0), K(3, 3, 2, 0), K(1, 1, 3, 0), K(5, 4, 3, 0), K(4, 2, 4, 0), K(2, 3, 4, 0)];
  team.forEach((u, i) => drawKeeper(ctx, u, i < 2));
  drawSluice(ctx, 7, 2, 'Gate-5', 18, 18);
  grain(ctx, 0.045);
  drawTopStrip(st);
  panel(ctx, 12, 68, W - 24, 62, 'rgba(255,246,214,0.97)');
  text(ctx, 'THE TERRACES HOLD — GRADE A (≥4,800)', 28, 110, 40, '#8a1e12', 900);
  text(ctx, 'Maia never fired early.', 1264, 108, 20, '#5a4020', 700, 'right');
  // journey map strip
  panel(ctx, 24, 520, 800, 128);
  text(ctx, 'THE JOURNEY — 5 maps · 15 sluices · 34 turns (5+6+9+7+7) · par 40', 42, 550, 19, '#8a1e12', 900);
  MAPS.forEach((m, i) => {
    const x = 52 + i * 156;
    ctx.fillStyle = '#2fb3a8'; ctx.beginPath(); ctx.arc(x + 34, 592, 24, 0, 7); ctx.fill();
    text(ctx, '✓', x + 34, 602, 26, '#fff', 900, 'center');
    text(ctx, m.name, x + 34, 622, 14, '#2b1d0e', 800, 'center');
    if (i < 4) { ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(x + 62, 592); ctx.lineTo(x + 152, 592); ctx.stroke(); ctx.setLineDash([]); }
  });
  text(ctx, 'Five maps, fifteen sluices. Best volley — Turn 7: waited 2, fired 3, 21 into 20.', 42, 642, 16.5, '#2b1d0e', 700);
  // ledger, sums exact
  panel(ctx, 852, GRID.y, 412, 516);
  text(ctx, 'FINAL LEDGER', 870, GRID.y + 38, 24, '#8a1e12', 900);
  const rows = [
    ['Foes routed', '18 × 120', '2,160'], ['Terrace gates held', '5 × 300', '1,500'],
    ['Banked volleys', '9 × 90', '810'], ['Turns under par', '6 × 50', '300'],
    ['Keepers standing', '6 × 40', '240'],
  ];
  rows.forEach((r, i) => {
    const y = GRID.y + 86 + i * 52;
    text(ctx, r[0], 870, y, 19, '#2b1d0e', 700);
    text(ctx, r[1], 1090, y, 19, '#5a4020', 700, 'right');
    text(ctx, r[2], 1246, y, 21, '#2b1d0e', 900, 'right');
  });
  ctx.strokeStyle = '#6b4a1f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(870, GRID.y + 352); ctx.lineTo(1246, GRID.y + 352); ctx.stroke();
  text(ctx, '2,160 + 1,500 + 810 + 300 + 240 =', 870, GRID.y + 390, 19, '#5a4020', 700);
  text(ctx, '5,010', 1058, GRID.y + 472, 92, '#8a1e12', 900, 'center');
  text(ctx, 'volleys landed 3 → 5 → 7 → 9 · gates 2 → 3 → 4 → 5', 1058, GRID.y + 502, 16, '#5a4020', 700, 'center');
  drawFooter({ intent: 'AN: “We waited. The water waited with us.” Maia, Toma, Sef, An, Riu and Bo all standing — 6 × 40 = 240.',
    threat: 'No floodgate left to open. The terraces hold.',
    audit: 'AUDIT ✓ ledger = 5,010 · routed 18 · gates 5/5 · grade A ≥4,800' });
}
function draw(st) {
  ctx.clearRect(0, 0, W, H);
  drawBoard(st); drawTopStrip(st); drawHeadline(st); drawDecisionPanel(st); drawTurnOrder(st); drawFooter(st);
  if (game && st === game && game.msg) { panel(ctx, 24, 656, 800, 44, 'rgba(255,250,235,0.95)'); text(ctx, game.msg, 40, 684, 17, '#2b1d0e', 700); }
}

// ---- interaction: click select/move/fire, keys 1/2/3/H/Space/R ----
function beep(freq, dur = 0.12) {
  try { const ac = beep.ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.08, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur); } catch {}
}
function fireAt(foe) {
  const u = game.keepers[game.sel], p = spendVolley(u);
  foe.hp -= p.total; beep(880, 0.18);
  if (foe.hp <= 0) { game.foes = game.foes.filter((f) => f !== foe); game.routed++; game.score += SCORE.routed + (p.shots > 1 ? SCORE.volley : 0);
    game.msg = `${u.name} fires ${p.shots} × ${p.each} = ${p.total}: ${foe.name} routed! +${SCORE.routed + (p.shots > 1 ? SCORE.volley : 0)} score.`; }
  else game.msg = `${u.name} fires ${p.shots} × ${p.each} = ${p.total}: ${foe.name} down to ${foe.hp} HP. Bank spent.`;
  if (!game.foes.length) { game.over = true; game.msg = 'MAP WON — every foe routed, the sluices hold. Press R for the next map.'; }
  draw(game);
}
function endTurn() {
  for (const f of game.foes) { // foes act on their declared intent: hit nearest sluice or keeper
    const s = game.sluices[0];
    if (s) { s[3] -= f.dmg; game.msg = `${f.name} ${f.rank} hits ${s[2]} for ${f.dmg} (now ${s[3]} HP), as declared.`; if (s[3] <= 0) game.sluices.shift(); }
  }
  if (!game.sluices.length) { game.over = true; game.msg = 'MAP LOST — the sluices broke. Press R to retry: wait longer, fire bigger.'; }
  beep(220, 0.2); draw(game);
}
cv.addEventListener('click', (e) => {
  if (shot !== null || !game || game.over) return;
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  const c = Math.floor((x - GRID.x) / GRID.tw), rw = Math.floor((y - GRID.y) / GRID.th);
  const ki = game.keepers.findIndex((u) => u.c === c && u.r === rw);
  if (ki >= 0) { game.sel = ki; game.hero = ki; game.msg = `${game.keepers[ki].name} the ${game.keepers[ki].role}: shot ${game.keepers[ki].shot}, range ${game.keepers[ki].range}, bank ${game.keepers[ki].bank}/3. H = hold & bank +1.`; draw(game); return; }
  const foe = game.foes.find((u) => u.c === c && u.r === rw);
  const u = game.keepers[game.sel];
  if (foe && Math.abs(foe.c - u.c) + Math.abs(foe.r - u.r) <= u.range) { fireAt(foe); return; }
  if (c >= 0 && c < GRID.cols && rw >= 0 && rw < GRID.rows && Math.abs(c - u.c) + Math.abs(rw - u.r) <= u.move) {
    u.c = c; u.r = rw; game.msg = `${u.name} steps to a new bund. Moving keeps bank ${u.bank} but banks nothing — only holding still does.`; beep(440); draw(game);
  }
});
addEventListener('keydown', (e) => {
  if (shot !== null) return;
  if (!game) newGame();
  const u = game.keepers[game.sel];
  if (e.key === 'h' || e.key === 'H') { bankShot(u); game.msg = `${u.name} holds still and banks +1: bank ${u.bank}/3 — next volley ${1 + u.bank} × ${u.shot} = ${(1 + u.bank) * u.shot}.`; beep(660); draw(game); }
  else if (e.key === ' ') { e.preventDefault(); endTurn(); }
  else if (e.key === 'r' || e.key === 'R') { newGame(); draw(game); }
  else if (['1', '2', '3'].includes(e.key)) {
    if (e.key === '1' && game.foes[0]) fireAt(game.foes[0]);
    else if (e.key === '2') { bankShot(u); game.msg = `${u.name} waits one more turn: bank ${u.bank}/3. The foe intent below still happens — that is the price.`; draw(game); }
    else { u.c = Math.min(GRID.cols - 1, u.c + 1); game.msg = `${u.name} steps east, keeping bank ${u.bank}, leaving bund cover +2.`; draw(game); }
  }
});

if (shot === '3') drawTrophy();
else if (shot !== null) draw(SHOTS[Number(shot)] || SHOTS[0]);
else { newGame(); draw(game); }
