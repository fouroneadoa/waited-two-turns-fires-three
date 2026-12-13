// WAITED TWO TURNS, FIRES THREE — data: 6 keepers, 12 foe kinds (4 species x 3 ranks),
// 5 terrace maps, 15 sluice objectives (5 maps x 3), 5 terrace gates (1 per map).
export const RULE = 'ONE RULE: hold still to bank +1 shot (bank max 3) — fire to spend them all at once (up to 4 shots)';
export const INVENTORY = '6 keepers · 5 maps · 12 foe kinds (4×3) · 9 skills · 15 sluices · 5 terrace gates';

export const KEEPERS = [
  { name: 'Maia', role: 'Slinger', shot: 7, range: 5, move: 4, hp: 14, scarf: '#c62f2f', skill: 'Red-scarf volley' },
  { name: 'Toma', role: 'Spearhand', shot: 6, range: 3, move: 4, hp: 18, scarf: '#2456a6', skill: 'Gate spear' },
  { name: 'Sef', role: 'Channel-runner', shot: 4, range: 3, move: 6, hp: 12, scarf: '#1d8a6e', skill: 'Runs the channel' },
  { name: 'An', role: 'Sluice-keeper', shot: 3, range: 2, move: 3, hp: 10, scarf: '#7a4a21', skill: 'Mends a sluice +4' },
  { name: 'Riu', role: 'Reed-archer', shot: 5, range: 6, move: 4, hp: 11, scarf: '#5b7a1e', skill: 'Hidden in reeds' },
  { name: 'Bo', role: 'Mud-wrestler', shot: 8, range: 1, move: 4, hp: 22, scarf: '#8a2f6e', skill: 'Shoves a foe 2 tiles' },
];
export const SHARED_SKILLS = ['Hold (bank +1)', 'Volley (spend all)', 'Mend (+4 sluice)']; // 6 keeper skills + 3 shared = 9 skills

export const FOE_SPECIES = [
  { species: 'Mud-boar', verb: 'smash', reads: 'charges the gate, not the keeper' },
  { species: 'Dike-rat', verb: 'gnaw', reads: 'slips to the weakest sluice' },
  { species: 'Heron-thief', verb: 'steal', reads: 'dives on whoever banked most' },
  { species: 'Tax-collector', verb: 'seize', reads: 'taxes the keeper holding still' },
];
export const FOE_RANKS = [
  { rank: 'Young', hp: 9, dmg: 4, move: 4 },
  { rank: 'Brute', hp: 15, dmg: 7, move: 3 },
  { rank: 'Captain', hp: 20, dmg: 9, move: 3 },
];
// 12 foe kinds = 4 species x 3 ranks, each with its own intent sentence template.
export const FOE_KINDS = FOE_SPECIES.flatMap((s) => FOE_RANKS.map((r) => ({
  kind: `${s.species} ${r.rank}`, species: s.species, rank: r.rank, hp: r.hp, dmg: r.dmg, move: r.move, verb: s.verb, reads: s.reads,
})));

export const MAPS = [
  { name: 'First Channels', turns: 5, sluices: 3, gate: 'Gate-1', palette: 'noon' },
  { name: 'Nine Channels', turns: 6, sluices: 3, gate: 'Gate-2', palette: 'noon' },
  { name: 'The High Terrace', turns: 9, sluices: 3, gate: 'Gate-3', palette: 'noon' },
  { name: 'Floodgate Row', turns: 7, sluices: 3, gate: 'Gate-4', palette: 'channel' },
  { name: "Vesska's Dike", turns: 7, sluices: 3, gate: 'Gate-5', palette: 'golden' },
]; // campaign turns 5+6+9+7+7 = 34, par 40, so 6 turns under par

export const SCORE = { routed: 120, gate: 300, volley: 90, underPar: 50, standing: 40, gradeA: 4800 };
// One-run score path, every frame derived from the same components:
// frame0 12x120+2x300+3x90=2,310 then +210=2,520 · frame1 15x120+3x300+5x90=3,150
// frame2 17x120+4x300+7x90=3,870 · frame3 ledger 2,160+1,500+810+300+240=5,010
