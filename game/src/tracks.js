// tracks.js — eight original circuits, spline sampling, road geometry queries.

export const TRACKS = [
  {
    id: "meadow", name: "Meadow Loop", sub: "Petal fields & a windmill hairpin",
    laps: 3, roadHalf: 92,
    theme: { ground: "#79b657", groundAlt: "#6cab4e", road: "#4c4f57", kerbA: "#e8e4da", kerbB: "#d64541",
             line: "#f5f2e8", decor: "tree", decorSet: ["tree","tree","flower","bush","rock","sign"], speckle: ["#8fce6a","#5da24a","#ffb7d5","#fff3b0"], sky: "#bfe3ff", accent: "#ffd94d" },
    points: [[0,-560],[330,-520],[560,-300],[520,-40],[700,170],[560,420],[250,520],[-60,430],[-330,540],[-600,380],[-560,90],[-720,-140],[-520,-380],[-250,-470]],
    itemRows: [0.10, 0.34, 0.58, 0.82], boostPads: [0.24, 0.70], shortcut: null,
  },
  {
    id: "harbor", name: "Harbor Sunset", sub: "Docks, cranes and a lighthouse bend",
    laps: 3, roadHalf: 88,
    theme: { ground: "#e8c98a", groundAlt: "#dfbd7c", road: "#55565e", kerbA: "#f4ead2", kerbB: "#2e7fa8",
             line: "#fff6df", decor: "crate", decorSet: ["crate","barrel","palm","lamp","rock","sign"], speckle: ["#f2dcab","#d9b878","#ffffff","#2e7fa8"], sky: "#ffd9a0", accent: "#ff8c42" },
    points: [[0,-600],[420,-540],[640,-260],[430,-60],[640,190],[470,470],[90,560],[-240,420],[-560,520],[-700,210],[-470,-30],[-660,-320],[-380,-520],[-140,-430]],
    itemRows: [0.08, 0.30, 0.55, 0.80], boostPads: [0.44, 0.90], shortcut: { from: 0.60, to: 0.68 },
  },
  {
    id: "canyon", name: "Neon Canyon", sub: "Dusk mesas and glowing gates",
    laps: 3, roadHalf: 86,
    theme: { ground: "#8a5a44", groundAlt: "#7d513c", road: "#3d3a4a", kerbA: "#f2e6ff", kerbB: "#b04df0",
             line: "#ffe9ff", decor: "cactus", decorSet: ["cactus","mesa","neon","rock","sign","bush"], speckle: ["#9c6a4e","#6e4630","#37e0c8","#b04df0"], sky: "#3b2d5e", accent: "#37e0c8" },
    points: [[0,-620],[360,-580],[620,-380],[480,-110],[720,90],[540,380],[180,540],[-170,430],[-520,560],[-690,260],[-450,10],[-680,-260],[-430,-520],[-160,-450]],
    itemRows: [0.12, 0.36, 0.60, 0.84], boostPads: [0.26, 0.74], shortcut: { from: 0.46, to: 0.54 },
  },
  {
    id: "snowcap", name: "Snowcap Circuit", sub: "Pine forest, ice patches, big air",
    laps: 3, roadHalf: 90,
    theme: { ground: "#eef4fb", groundAlt: "#e2ecf7", road: "#5a6472", kerbA: "#ffffff", kerbB: "#3f7fd6",
             line: "#ffffff", decor: "pine", decorSet: ["pine","pine","snowman","rock","lamp","sign"], speckle: ["#ffffff","#d4e6f5","#a8c8e8","#ff5d73"], sky: "#cfe6ff", accent: "#ff5d73" },
    points: [[0,-580],[400,-500],[580,-230],[380,-20],[660,230],[480,480],[110,540],[-260,440],[-590,500],[-680,170],[-440,-60],[-640,-350],[-360,-540],[-130,-440]],
    itemRows: [0.09, 0.32, 0.57, 0.81], boostPads: [0.20, 0.66], shortcut: null,
  },
  {
    id: "volcano", name: "Volcano Ridge", sub: "Lava flows & ember shortcuts",
    laps: 3, roadHalf: 88,
    theme: { ground: "#57434b", groundAlt: "#4c3a42", road: "#332f38", kerbA: "#f6e8da", kerbB: "#e6511e",
             line: "#ffd9a0", decor: "basalt", decorSet: ["basalt","ember","basalt","rock","sign","lavaRock"],
             speckle: ["#5a464c","#33262b","#ff7a2f","#ffc46b"], sky: "#5e2d2d", accent: "#ff7a2f" },
    points: [[0,-600],[390,-560],[630,-330],[470,-80],[710,150],[520,440],[150,550],[-210,440],[-570,540],[-700,230],[-460,-20],[-670,-300],[-400,-530],[-150,-440]],
    itemRows: [0.09, 0.33, 0.57, 0.81], boostPads: [0.22, 0.68], shortcut: { from: 0.44, to: 0.52 },
  },
  {
    id: "coral", name: "Coral Coast", sub: "Beach straights & a pier bend",
    laps: 3, roadHalf: 90,
    theme: { ground: "#f2dfae", groundAlt: "#ecd49c", road: "#5d6a72", kerbA: "#ffffff", kerbB: "#ff7d9c",
             line: "#ffffff", decor: "palm", decorSet: ["palm","umbrella","shell","palm","rock","sign"],
             speckle: ["#f8ecc4","#e3c98d","#7fd8d0","#ff7d9c"], sky: "#aee7ff", accent: "#ff7d9c" },
    points: [[0,-590],[410,-530],[620,-280],[440,-40],[680,200],[490,470],[110,560],[-250,430],[-580,520],[-690,200],[-460,-40],[-650,-330],[-370,-530],[-140,-440]],
    itemRows: [0.10, 0.32, 0.56, 0.80], boostPads: [0.26, 0.72], shortcut: { from: 0.62, to: 0.70 },
  },
  {
    id: "aurora", name: "Aurora Tundra", sub: "Night ice, igloos & a frozen-lake shortcut",
    laps: 3, roadHalf: 92,
    theme: { ground: "#26355e", groundAlt: "#212f54", road: "#3d4a6b", kerbA: "#eaf6ff", kerbB: "#37e0c8",
             line: "#bfe9ff", decor: "pine", decorSet: ["pine","iceCrystal","igloo","lamp","snowman","sign"],
             speckle: ["#ffffff","#9fd8ff","#37e0c8","#b04df0"], sky: "#101a3a", accent: "#37e0c8" },
    points: [[0,-610],[380,-570],[650,-360],[470,-90],[730,120],[540,410],[170,560],[-190,440],[-550,570],[-710,240],[-470,-10],[-680,-300],[-420,-540],[-150,-450]],
    itemRows: [0.09, 0.31, 0.55, 0.79], boostPads: [0.21, 0.67], shortcut: { from: 0.47, to: 0.55 },
  },
  {
    id: "sakura", name: "Sakura Shrine", sub: "Petal carpets, torii gates & a shrine climb",
    laps: 3, roadHalf: 88,
    theme: { ground: "#7fae5f", groundAlt: "#74a356", road: "#5b5560", kerbA: "#fff5f8", kerbB: "#e63b6e",
             line: "#ffe3ee", decor: "sakuraTree", decorSet: ["sakuraTree","sakuraTree","torii","lantern","flower","sign"],
             speckle: ["#ffb7d5","#fff5f8","#ff8fb2","#fff3b0"], sky: "#ffd9e8", accent: "#ff5d9e" },
    points: [[0,-590],[400,-540],[630,-300],[450,-50],[700,180],[510,450],[130,560],[-230,430],[-570,530],[-700,210],[-460,-30],[-660,-330],[-390,-530],[-140,-440]],
    itemRows: [0.10, 0.33, 0.57, 0.81], boostPads: [0.25, 0.71], shortcut: { from: 0.60, to: 0.68 },
  },
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample a closed spline into evenly spaced centerline points with tangents.
export function buildTrack(def, samples = 720) {
  const pts = def.points, n = pts.length, raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < 60; j++) raw.push(catmull(p0, p1, p2, p3, j / 60));
  }
  // resample by arc length
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[cum.length - 1], center = [];
  let seg = 1;
  for (let i = 0; i < samples; i++) {
    const d = (i / samples) * total;
    while (seg < cum.length - 1 && cum[seg] < d) seg++;
    const a = raw[(seg - 1) % raw.length], b = raw[seg % raw.length];
    const span = Math.max(1e-6, cum[seg] - cum[seg - 1]);
    const f = (d - cum[seg - 1]) / span;
    center.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  const tangents = [], normals = [];
  for (let i = 0; i < samples; i++) {
    const a = center[(i - 1 + samples) % samples], b = center[(i + 1) % samples];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    tangents.push([tx, ty]); normals.push([-ty, tx]);
  }
  return { def, center, tangents, normals, samples, length: total, roadHalf: def.roadHalf };
}

export function pointAt(track, frac, lateral = 0) {
  const i = ((Math.floor(frac * track.samples) % track.samples) + track.samples) % track.samples;
  const c = track.center[i], nrm = track.normals[i];
  return { x: c[0] + nrm[0] * lateral, y: c[1] + nrm[1] * lateral, index: i,
           angle: Math.atan2(track.tangents[i][1], track.tangents[i][0]) };
}

// Nearest centerline index near a hint (window search keeps it cheap and stable).
export function nearestIndex(track, x, y, hint) {
  const N = track.samples;
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 90; k++) {
    const i = (((hint + k) % N) + N) % N;
    const dx = track.center[i][0] - x, dy = track.center[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function lateralOffset(track, x, y, index) {
  const c = track.center[index], nrm = track.normals[index];
  return (x - c[0]) * nrm[0] + (y - c[1]) * nrm[1];
}
