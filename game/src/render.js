// Terrace world renderer: noon sun from the north-west, long shadows to the south-east,
// three depth layers (reeds + egrets in front, paddy grid, red-roof village + hazy hills),
// hand-drawn grain and wobbly bund lines. Canvas 2D only, no assets, no network.
export const W = 1280, H = 800;
export const GRID = { x: 16, y: 132, cols: 10, rows: 7, tw: 82, th: 75 };
export const tileXY = (c, r) => [GRID.x + c * GRID.tw + GRID.tw / 2, GRID.y + r * GRID.th + GRID.th / 2];

let seed = 7;
export function rngReset(s) { seed = s; }
function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = 'rgba(255,250,235,0.96)') {
  ctx.save(); ctx.shadowColor = 'rgba(60,40,10,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  rr(ctx, x, y, w, h, 14); ctx.strokeStyle = '#6b4a1f'; ctx.lineWidth = 2.5; ctx.stroke();
}
export function text(ctx, s, x, y, size, color = '#2b1d0e', weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
}
export function wrap(ctx, s, x, y, maxW, size, lh, color = '#2b1d0e', weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { text(ctx, line, x, yy, size, color, weight); line = w; yy += lh; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) text(ctx, line, x, yy, size, color, weight);
  return yy + lh;
}

const PALETTES = {
  noon: { sky: ['#bfe6f2', '#eaf7e8'], hill: '#8fb98a', hill2: '#c4dcb2', rows: ['#a8d45e', '#8fc94e', '#d9c84a', '#7fbf57', '#b5d95f', '#93c94f', '#cdbb45'], water: '#2fb3a8' },
  channel: { sky: ['#aee0ee', '#e2f4e4'], hill: '#7fb08c', hill2: '#b7d8b0', rows: ['#8fd0a0', '#79c48e', '#a8d45e', '#6fb98f', '#93cf9a', '#7fbf57', '#a4d47e'], water: '#1f9fb8' },
  golden: { sky: ['#f7d9a0', '#fdeed0'], hill: '#c2a06a', hill2: '#e0c48e', rows: ['#d9b84a', '#c9a83e', '#a8c45e', '#d9c84a', '#bfae4a', '#93b94f', '#e0c050'], water: '#3aa8a0' },
};

// Distant layer: hazy hills, red-roof village, egrets, NW sun.
export function drawBackdrop(ctx, palette) {
  const p = PALETTES[palette] || PALETTES.noon;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.sky[0]); g.addColorStop(0.35, p.sky[1]); g.addColorStop(1, '#e8dfae');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun top-left (north-west) with rays
  const sg = ctx.createRadialGradient(90, 40, 6, 90, 40, 190);
  sg.addColorStop(0, 'rgba(255,246,190,0.95)'); sg.addColorStop(1, 'rgba(255,246,190,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 420, 280);
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(90, 40, 30, 0, 7); ctx.fill();
  // hills (atmospheric perspective)
  for (const [col, base, amp] of [[p.hill2, 128, 42], [p.hill, 140, 30]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(x / 170 + base)));
    ctx.lineTo(W, 150); ctx.lineTo(0, 150); ctx.closePath(); ctx.fill();
  }
  // village: red roofs on the far bund
  rngReset(31);
  for (let i = 0; i < 9; i++) {
    const x = 880 + i * 44 + rnd() * 10, y = 104 + rnd() * 12, w = 30 + rnd() * 12;
    ctx.fillStyle = '#f3e6c8'; ctx.fillRect(x, y, w, 16);
    ctx.fillStyle = i % 3 ? '#b8402e' : '#9c3524';
    ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + w / 2, y - 14); ctx.lineTo(x + w + 4, y); ctx.closePath(); ctx.fill();
  }
  // egrets
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [x, y, s] of [[300, 66, 16], [380, 48, 12], [1080, 60, 14], [640, 40, 11]]) {
    ctx.beginPath(); ctx.moveTo(x - s, y); ctx.quadraticCurveTo(x - s / 2, y - s * 0.7, x, y);
    ctx.quadraticCurveTo(x + s / 2, y - s * 0.7, x + s, y); ctx.stroke();
  }
}

// The paddy grid: each tile a flooded plot with a wobbly earth bund, rice tufts,
// one turquoise channel (the firing lane), long SE shadows baked into every bund.
export function drawTerraces(ctx, palette, opts = {}) {
  const p = PALETTES[palette] || PALETTES.noon;
  rngReset(opts.seed || 13);
  for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
    const x = GRID.x + c * GRID.tw, y = GRID.y + r * GRID.th;
    const base = p.rows[(r + (c % 2)) % p.rows.length];
    ctx.fillStyle = base; ctx.fillRect(x, y, GRID.tw, GRID.th);
    const grad = ctx.createLinearGradient(x, y, x + GRID.tw, y + GRID.th);
    grad.addColorStop(0, 'rgba(255,255,220,0.20)'); grad.addColorStop(1, 'rgba(70,90,20,0.16)');
    ctx.fillStyle = grad; ctx.fillRect(x, y, GRID.tw, GRID.th);
    // flooded sheen + rice tufts
    ctx.fillStyle = 'rgba(190,235,240,0.35)';
    ctx.beginPath(); ctx.ellipse(x + 24 + rnd() * 34, y + 20 + rnd() * 34, 20 + rnd() * 14, 6 + rnd() * 4, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(52,110,36,0.75)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const tx = x + 8 + rnd() * (GRID.tw - 16), ty = y + 14 + rnd() * (GRID.th - 20);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - 3, ty - 9); ctx.moveTo(tx, ty); ctx.lineTo(tx + 1, ty - 11); ctx.moveTo(tx, ty); ctx.lineTo(tx + 4, ty - 8); ctx.stroke();
    }
    // bund: dark earth line with SE shadow side
    ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + rnd() * 3, y + 2); ctx.lineTo(x + GRID.tw - rnd() * 3, y + 1 + rnd() * 3);
    ctx.lineTo(x + GRID.tw - 2, y + GRID.th - rnd() * 3); ctx.lineTo(x + 2, y + GRID.th - 2); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,60,20,0.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 4, y + GRID.th - 2); ctx.lineTo(x + GRID.tw, y + GRID.th - 2); ctx.stroke();
  }
  // turquoise channel running down the terraces (row 3 lane)
  const cy = GRID.y + 3 * GRID.th + GRID.th / 2;
  ctx.strokeStyle = p.water; ctx.lineWidth = 20; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(GRID.x + 6, cy + 16);
  ctx.bezierCurveTo(280, cy - 26, 520, cy + 30, GRID.x + GRID.cols * GRID.tw - 6, cy - 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(GRID.x + 20, cy + 10); ctx.bezierCurveTo(300, cy - 30, 540, cy + 22, 820, cy - 14); ctx.stroke();
  rr(ctx, 560, cy + 16, 150, 24, 7); ctx.fillStyle='rgba(255,250,235,0.92)'; ctx.fill(); text(ctx, 'channel −2 move', 568, cy + 33, 15, '#0d5a54', 800);
  // foreground reeds cutting the bottom of the grid
  rngReset(97); ctx.strokeStyle = '#3f7a2e'; ctx.lineWidth = 3.5;
  for (let i = 0; i < 46; i++) {
    const x = GRID.x + rnd() * GRID.cols * GRID.tw, hgt = 26 + rnd() * 44, lean = 6 + rnd() * 12;
    ctx.beginPath(); ctx.moveTo(x, GRID.y + GRID.rows * GRID.th + 4);
    ctx.quadraticCurveTo(x + lean / 2, GRID.y + GRID.rows * GRID.th - hgt / 2, x + lean, GRID.y + GRID.rows * GRID.th - hgt); ctx.stroke();
  }
}

export function longShadow(ctx, x, y, len = 46, wid = 13) {
  ctx.fillStyle = 'rgba(60,50,20,0.30)';
  ctx.beginPath(); ctx.ellipse(x + len / 2, y + 8, len / 2, wid / 2, 0.32, 0, 7); ctx.fill();
}

export function drawKeeper(ctx, u, big = false) {
  const [x, y] = tileXY(u.c, u.r); const s = big ? 1.25 : 1;
  longShadow(ctx, x, y + 24 * s, 58 * s);
  // legs in indigo trousers, tunic, arms, head with face, coloured scarf flying SE
  ctx.strokeStyle = '#2c3550'; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4 * s, y + 6 * s); ctx.lineTo(x - 11 * s, y + 27 * s);
  ctx.moveTo(x + 5 * s, y + 6 * s); ctx.lineTo(x + 14 * s, y + 26 * s); ctx.stroke();
  ctx.fillStyle = '#33406e';
  ctx.beginPath(); ctx.moveTo(x - 15 * s, y + 10 * s); ctx.lineTo(x - 10 * s, y - 20 * s); ctx.lineTo(x + 11 * s, y - 20 * s); ctx.lineTo(x + 16 * s, y + 10 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0c297'; // sash + arms
  ctx.fillRect(x - 13 * s, y - 2 * s, 27 * s, 6 * s);
  ctx.strokeStyle = '#c98d5a'; ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.moveTo(x + 8 * s, y - 14 * s); ctx.lineTo(x + 26 * s, y - 30 * s); // raised firing arm
  ctx.moveTo(x - 9 * s, y - 14 * s); ctx.lineTo(x - 22 * s, y + 2 * s); ctx.stroke();
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3 * s; // sling / spear / bow by role
  ctx.beginPath(); ctx.moveTo(x + 26 * s, y - 30 * s); ctx.lineTo(x + 38 * s, y - 44 * s); ctx.stroke();
  ctx.fillStyle = '#f0c297'; ctx.beginPath(); ctx.arc(x, y - 31 * s, 12 * s, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#2b1d0e'; // eyes + determined mouth
  ctx.beginPath(); ctx.arc(x - 4 * s, y - 32 * s, 1.9 * s, 0, 7); ctx.arc(x + 5 * s, y - 32 * s, 1.9 * s, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a3a22'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(x - 3 * s, y - 24 * s); ctx.lineTo(x + 4 * s, y - 24 * s); ctx.stroke();
  ctx.fillStyle = u.scarf; // scarf knot + tail streaming south-east
  ctx.beginPath(); ctx.arc(x, y - 40 * s, 12.5 * s, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 9 * s, y - 38 * s); ctx.quadraticCurveTo(x + 34 * s, y - 34 * s, x + 40 * s, y - 18 * s);
  ctx.quadraticCurveTo(x + 26 * s, y - 24 * s, x + 11 * s, y - 27 * s); ctx.closePath(); ctx.fill();
  namePlate(ctx, x, y + 34 * s, `${u.name} ${u.hp}HP`, u.bank);
}

export function drawFoe(ctx, u, big = false) {
  const [x, y] = tileXY(u.c, u.r); const s = (big ? 1.5 : 1) * (u.species === 'Mud-boar' ? 1.12 : 0.95);
  longShadow(ctx, x, y + 22 * s, 66 * s, 16);
  if (u.species === 'Heron-thief') {
    ctx.fillStyle = '#e8eef2'; ctx.beginPath(); ctx.ellipse(x, y, 26 * s, 16 * s, -0.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#cfd8de'; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.moveTo(x - 14 * s, y - 6 * s); ctx.quadraticCurveTo(x - 34 * s, y - 26 * s, x - 12 * s, y - 34 * s); ctx.stroke();
    ctx.fillStyle = '#e8eef2'; ctx.beginPath(); ctx.arc(x - 12 * s, y - 36 * s, 9 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8a020'; ctx.beginPath(); ctx.moveTo(x - 20 * s, y - 36 * s); ctx.lineTo(x - 42 * s, y - 30 * s); ctx.lineTo(x - 19 * s, y - 29 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1d0e'; ctx.beginPath(); ctx.arc(x - 14 * s, y - 38 * s, 2 * s, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a97a0'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x, y + 14 * s); ctx.lineTo(x - 4 * s, y + 30 * s); ctx.moveTo(x + 10 * s, y + 13 * s); ctx.lineTo(x + 14 * s, y + 30 * s); ctx.stroke();
  } else if (u.species === 'Tax-collector') {
    ctx.fillStyle = '#4a2c5a'; ctx.beginPath(); ctx.moveTo(x - 16 * s, y + 26 * s); ctx.lineTo(x - 10 * s, y - 22 * s); ctx.lineTo(x + 12 * s, y - 22 * s); ctx.lineTo(x + 18 * s, y + 26 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(x, y - 33 * s, 12 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#2b1d0e'; ctx.beginPath(); ctx.arc(x - 4 * s, y - 34 * s, 2 * s, 0, 7); ctx.arc(x + 5 * s, y - 34 * s, 2 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#1e1430'; ctx.fillRect(x - 17 * s, y - 46 * s, 34 * s, 6 * s); ctx.fillRect(x - 10 * s, y - 60 * s, 20 * s, 15 * s);
    ctx.fillStyle = '#f2c94c'; ctx.fillRect(x + 14 * s, y - 8 * s, 20 * s, 15 * s); // ledger of taxes
    text(ctx, 'TAX', x + 24 * s, y + 4 * s, 11 * s, '#5a3a00', 900, 'center');
  } else { // boar / rat quadruped with face, ears, snout, tusks
    const body = u.species === 'Mud-boar' ? '#6e4a33' : '#7d7d84';
    ctx.strokeStyle = body; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath(); for (const dx of [-20, -8, 12, 24]) { ctx.moveTo(x + dx * s, y + 12 * s); ctx.lineTo(x + (dx + 3) * s, y + 30 * s); } ctx.stroke();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(x, y, 34 * s, 21 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,210,0.25)'; ctx.beginPath(); ctx.ellipse(x - 8 * s, y - 10 * s, 24 * s, 10 * s, -0.2, 0, 7); ctx.fill();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(x - 34 * s, y - 4 * s, 16 * s, 13 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = u.species === 'Mud-boar' ? '#c98d7a' : '#b8a0a8';
    ctx.beginPath(); ctx.ellipse(x - 47 * s, y, 8 * s, 7 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2b1d0e'; ctx.beginPath(); ctx.arc(x - 50 * s, y - 2 * s, 1.8 * s, 0, 7); ctx.arc(x - 45 * s, y - 2 * s, 1.8 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.moveTo(x - 42 * s, y + 8 * s); ctx.lineTo(x - 36 * s, y - 4 * s); ctx.lineTo(x - 33 * s, y + 8 * s); ctx.closePath(); ctx.fill(); // tusk
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 14 * s); ctx.lineTo(x - 24 * s, y - 28 * s); ctx.lineTo(x - 16 * s, y - 13 * s); ctx.closePath(); ctx.fill(); // ear
    ctx.fillStyle = '#1c1208'; ctx.beginPath(); ctx.arc(x - 34 * s, y - 9 * s, 3 * s, 0, 7); ctx.fill(); // angry eye
    ctx.strokeStyle = '#1c1208'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x - 40 * s, y - 15 * s); ctx.lineTo(x - 28 * s, y - 12 * s); ctx.stroke();
    if (u.rank === 'Captain') { ctx.fillStyle = '#c62f2f'; ctx.fillRect(x - 6 * s, y - 30 * s, 26 * s, 12 * s); text(ctx, 'CAPT', x + 7 * s, y - 20 * s, 10 * s, '#fff', 900, 'center'); }
  }
  namePlate(ctx, x, y + 38 * s, `${u.name} ${u.hp}HP`, null, '#7a1e14');
}

export function namePlate(ctx, x, y, label, bank, color = '#1e3a5a') {
  ctx.font = '800 15px Georgia, serif';
  const w = ctx.measureText(label).width + (bank != null ? 52 : 16);
  rr(ctx, x - w / 2, y - 15, w, 22, 8); ctx.fillStyle = 'rgba(255,250,235,0.94)'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, label, x - (bank != null ? 22 : 0), y + 1, 15, color, 800, 'center');
  if (bank != null) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(x + w / 2 - 34 + i * 13, y - 4, 5, 0, 7);
    ctx.fillStyle = i < bank ? '#e8a020' : 'rgba(120,100,60,0.25)'; ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.2; ctx.stroke();
  }
}

export function drawSluice(ctx, c, r, label, hp, maxHp, broken = false) {
  const [x, y] = tileXY(c, r); longShadow(ctx, x, y + 22, 60);
  ctx.fillStyle = broken ? '#8a7a66' : '#a9743c'; ctx.fillRect(x - 30, y - 24, 12, 52); ctx.fillRect(x + 18, y - 24, 12, 52);
  ctx.fillStyle = broken ? '#6e5f4e' : '#c98d4e';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 20, y - 20 + i * 13, 40, 10);
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y - 34, 15, 0, 7); ctx.stroke();
  ctx.beginPath(); for (let a = 0; a < 6; a++) { ctx.moveTo(x, y - 34); ctx.lineTo(x + 15 * Math.cos(a), y - 34 + 15 * Math.sin(a)); } ctx.stroke();
  ctx.strokeStyle = '#2fb3a8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 26, y + 30); ctx.quadraticCurveTo(x, y + 40, x + 28, y + 30); ctx.stroke();
  namePlate(ctx, x, y + 52, `${label} ${hp}/${maxHp}HP`, null, '#0d5a54');
}

// Paper grain, coarse 2-3px flecks, kept off text panels by drawing before panels.
export function grain(ctx, alpha = 0.05) {
  rngReset(1234); ctx.fillStyle = `rgba(90,64,30,${alpha})`;
  for (let i = 0; i < 2600; i++) ctx.fillRect(rnd() * W, rnd() * H, 2.4, 2.4);
  ctx.fillStyle = `rgba(255,252,240,${alpha})`;
  for (let i = 0; i < 1600; i++) ctx.fillRect(rnd() * W, rnd() * H, 2.2, 2.2);
}
