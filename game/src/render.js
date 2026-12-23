// render.js — canvas art: themed tracks, dense scenery, karts, items, minimap.

const TAU = Math.PI * 2;

function seededRand(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Deterministic scenery: roadside rows + infield scatter + landmarks,
// grandstands by the start line, banner arches and drifting cloud shadows.
export function buildScenery(track) {
  const rng = seededRand(track.def.id.length * 7919 + track.def.name.length * 131 + 13);
  const kinds = track.def.theme.decorSet || [track.def.theme.decor];
  const pick = () => kinds[Math.floor(rng() * kinds.length)];
  const items = [];
  for (let i = 0; i < track.samples; i += 9) {
    for (const side of [-1, 1]) {
      if (rng() < 0.30) continue;
      const lat = side * (track.roadHalf + 34 + rng() * 235);
      const c = track.center[i], n = track.normals[i];
      items.push({ x: c[0] + n[0] * lat, y: c[1] + n[1] * lat, kind: pick(),
                   size: 0.75 + rng() * 0.85, hue: rng(),
                   angle: Math.atan2(track.tangents[i][1], track.tangents[i][0]) });
    }
  }
  // infield / outfield scatter so no big empty checkerboard remains
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const c of track.center) {
    minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]);
    minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]);
  }
  for (let t = 0; t < 340; t++) {
    const x = minX - 260 + rng() * (maxX - minX + 520);
    const y = minY - 260 + rng() * (maxY - minY + 520);
    let dMin = Infinity;
    for (let i = 0; i < track.samples; i += 6) {
      const dx = track.center[i][0] - x, dy = track.center[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < dMin) dMin = d;
    }
    if (Math.sqrt(dMin) < track.roadHalf + 44) continue;
    items.push({ x, y, kind: pick(), size: 0.7 + rng() * 0.9, hue: rng(), angle: rng() * TAU });
  }
  const at = (frac, lat) => {
    const i = Math.floor(frac * track.samples) % track.samples;
    const c = track.center[i], n = track.normals[i];
    return { x: c[0] + n[0] * lat, y: c[1] + n[1] * lat,
             angle: Math.atan2(track.tangents[i][1], track.tangents[i][0]) };
  };
  const crowd = () => Array.from({ length: 90 }, () =>
    ["#e63b4e", "#2e9be6", "#ffd94d", "#37c978", "#b04df0", "#ffffff", "#ff8c42"][Math.floor(rng() * 7)]);
  const stands = [
    { ...at(0.962, -(track.roadHalf + 118)), label: track.def.name.toUpperCase(), crowd: crowd() },
    { ...at(0.038, track.roadHalf + 118), label: "PETALDRIFT GP", crowd: crowd() },
  ];
  const banners = [0.25, 0.5, 0.75].map((frac, i) => ({
    frac, label: [track.def.name.toUpperCase(), "★ PETALDRIFT ★", "DRIFT! BOOST!"][i],
    color: [track.def.theme.kerbB, "#20222b", track.def.theme.accent][i],
  }));
  const clouds = Array.from({ length: 16 }, () => ({
    x: minX - 200 + rng() * (maxX - minX + 400),
    y: minY - 200 + rng() * (maxY - minY + 400),
    rx: 130 + rng() * 190, ry: 46 + rng() * 60,
  }));
  const landmarkKind = { meadow: "windmill", harbor: "lighthouse", canyon: "crystal",
                         snowcap: "lodge", volcano: "volcano", coral: "pier",
                         aurora: "observatory", sakura: "shrine" }[track.def.id];
  return { items, stands, banners, clouds, landmark: { kind: landmarkKind, x: -40, y: -30 } };
}

function drawGround(ctx, cam, theme, w, h) {
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, w, h);
  const cell = 92;
  const x0 = Math.floor((cam.x - w / 2 / cam.zoom) / cell) * cell;
  const y0 = Math.floor((cam.y - h / 2 / cam.zoom) / cell) * cell;
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = theme.groundAlt;
  for (let x = x0; x < cam.x + w / 2 / cam.zoom + cell; x += cell) {
    for (let y = y0; y < cam.y + h / 2 / cam.zoom + cell; y += cell) {
      if (((x / cell) + (y / cell)) % 2 === 0) {
        const sx = (x - cam.x) * cam.zoom + w / 2, sy = (y - cam.y) * cam.zoom + h / 2;
        ctx.fillRect(sx, sy, cell * cam.zoom + 1, cell * cam.zoom + 1);
      }
    }
  }
  ctx.globalAlpha = 1;
  // speckles: flowers / shells / embers / snow sparkle, hash-placed
  const sc = 54, cols = theme.speckle || ["#ffffff"];
  const sx0 = Math.floor((cam.x - w / 2 / cam.zoom) / sc), sy0 = Math.floor((cam.y - h / 2 / cam.zoom) / sc);
  const sx1 = sx0 + Math.ceil(w / cam.zoom / sc) + 1, sy1 = sy0 + Math.ceil(h / cam.zoom / sc) + 1;
  for (let cx = sx0; cx < sx1; cx++) {
    for (let cy = sy0; cy < sy1; cy++) {
      const r = hash2(cx, cy);
      if (r < 0.22) continue;
      const dots = r > 0.8 ? 3 : 2;
      for (let d = 0; d < dots; d++) {
        const hx = hash2(cx * 3 + d, cy * 7 - d), hy = hash2(cx * 5 - d, cy * 3 + d);
        const px = ((cx + hx) * sc - cam.x) * cam.zoom + w / 2;
        const py = ((cy + hy) * sc - cam.y) * cam.zoom + h / 2;
        ctx.fillStyle = cols[Math.floor(hash2(cx + d * 11, cy - d * 13) * cols.length)];
        ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.arc(px, py, (2 + hx * 2.6) * cam.zoom, 0, TAU); ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function roadPath(ctx, track, cam, w, h, widthScale, style) {
  ctx.beginPath();
  for (let i = 0; i <= track.samples; i += 3) {
    const c = track.center[i % track.samples];
    const sx = (c[0] - cam.x) * cam.zoom + w / 2, sy = (c[1] - cam.y) * cam.zoom + h / 2;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.lineWidth = track.roadHalf * 2 * widthScale * cam.zoom;
  ctx.strokeStyle = style;
  ctx.stroke();
}

function edgePath(ctx, track, cam, w, h, side) {
  ctx.beginPath();
  for (let i = 0; i <= track.samples; i += 3) {
    const j = i % track.samples, c = track.center[j], n = track.normals[j];
    const lat = side * (track.roadHalf - 7);
    const sx = (c[0] + n[0] * lat - cam.x) * cam.zoom + w / 2;
    const sy = (c[1] + n[1] * lat - cam.y) * cam.zoom + h / 2;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.lineWidth = 3.4 * cam.zoom;
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.stroke();
}

function drawKerbs(ctx, track, cam, w, h) {
  const theme = track.def.theme;
  for (let i = 0; i < track.samples; i += 6) {
    const c = track.center[i], n = track.normals[i];
    for (const side of [-1, 1]) {
      const x = c[0] + n[0] * side * (track.roadHalf + 7);
      const y = c[1] + n[1] * side * (track.roadHalf + 7);
      const sx = (x - cam.x) * cam.zoom + w / 2, sy = (y - cam.y) * cam.zoom + h / 2;
      if (sx < -40 || sy < -40 || sx > w + 40 || sy > h + 40) continue;
      ctx.fillStyle = (Math.floor(i / 6) % 2 === 0) ? theme.kerbA : theme.kerbB;
      ctx.save(); ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(track.tangents[i][1], track.tangents[i][0]));
      ctx.fillRect(-13 * cam.zoom, -8 * cam.zoom, 26 * cam.zoom, 16 * cam.zoom);
      ctx.restore();
    }
  }
}

function drawArch(ctx, track, cam, w, h, frac, label, color, big) {
  const i = Math.floor(frac * track.samples) % track.samples;
  const c = track.center[i], n = track.normals[i], t = track.tangents[i];
  const postH = big ? 62 : 48;
  for (const side of [-1, 1]) {
    const x = c[0] + n[0] * side * (track.roadHalf + 26), y = c[1] + n[1] * side * (track.roadHalf + 26);
    const sx = (x - cam.x) * cam.zoom + w / 2, sy = (y - cam.y) * cam.zoom + h / 2;
    ctx.fillStyle = "#2b2f42";
    ctx.fillRect(sx - 7 * cam.zoom, sy - (postH - 8) * cam.zoom, 14 * cam.zoom, postH * cam.zoom);
    ctx.fillStyle = track.def.theme.accent;
    ctx.beginPath(); ctx.arc(sx, sy - (postH + 4) * cam.zoom, 11 * cam.zoom, 0, TAU); ctx.fill();
    // pennant flags down the post
    for (let f = 0; f < 3; f++) {
      ctx.fillStyle = ["#e63b4e", "#ffd94d", "#37e0c8"][f];
      const fy = sy - (postH - 16 - f * 15) * cam.zoom;
      ctx.beginPath();
      ctx.moveTo(sx, fy); ctx.lineTo(sx + side * 20 * cam.zoom, fy + 6 * cam.zoom); ctx.lineTo(sx, fy + 12 * cam.zoom);
      ctx.closePath(); ctx.fill();
    }
  }
  const bx = (c[0] - cam.x) * cam.zoom + w / 2, by = (c[1] - cam.y) * cam.zoom + h / 2;
  if (bx < -320 || by < -200 || bx > w + 320 || by > h + 200) return;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(t[1], t[0]) + Math.PI / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-(track.roadHalf + 20) * cam.zoom, -(postH + 14) * cam.zoom,
                (track.roadHalf * 2 + 40) * cam.zoom, 30 * cam.zoom, 8 * cam.zoom);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2 * cam.zoom; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round((big ? 21 : 18) * cam.zoom)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, 0, -(postH - 1) * cam.zoom);
  ctx.restore();
}

function drawStartLine(ctx, track, cam, w, h) {
  const i = 0, c = track.center[i], n = track.normals[i], t = track.tangents[i];
  const cols = 8, rows = 2, cw = (track.roadHalf * 2) / cols;
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    const lat = -track.roadHalf + cw * (col + 0.5);
    const along = (r - 0.5) * 17;
    const x = c[0] + n[0] * lat + t[0] * along, y = c[1] + n[1] * lat + t[1] * along;
    const sx = (x - cam.x) * cam.zoom + w / 2, sy = (y - cam.y) * cam.zoom + h / 2;
    ctx.fillStyle = (r + col) % 2 ? "#20222b" : "#f6f3ea";
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.atan2(t[1], t[0]));
    ctx.fillRect(-9 * cam.zoom, -cw / 2 * cam.zoom, 18 * cam.zoom, cw * cam.zoom);
    ctx.restore();
  }
  drawArch(ctx, track, cam, w, h, 0, "★ FINISH ★", "#20222b", true);
}

function drawStand(ctx, stand, cam, w, h) {
  const sx = (stand.x - cam.x) * cam.zoom + w / 2, sy = (stand.y - cam.y) * cam.zoom + h / 2;
  if (sx < -260 || sy < -200 || sx > w + 260 || sy > h + 200) return;
  const z = cam.zoom;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(stand.angle + Math.PI / 2);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.ellipse(6 * z, 30 * z, 150 * z, 34 * z, 0, 0, TAU); ctx.fill();
  for (let tier = 0; tier < 3; tier++) {
    ctx.fillStyle = ["#3a4066", "#454d7d", "#525c94"][tier];
    ctx.fillRect(-148 * z, (-16 - tier * 24) * z, 296 * z, 26 * z);
  }
  stand.crowd.forEach((color, i) => {
    const row = Math.floor(i / 30), col = i % 30;
    const bob = Math.sin(i * 1.7) * 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc((-140 + col * 9.6) * z, (-4 - row * 24 + bob) * z, 3.6 * z, 0, TAU);
    ctx.fill();
  });
  ctx.fillStyle = "#e63b4e";
  ctx.beginPath(); ctx.roundRect(-152 * z, -104 * z, 304 * z, 30 * z, 8 * z); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round(19 * z)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(stand.label, 0, -88 * z);
  ctx.restore();
}

function drawLandmark(ctx, lm, cam, w, h, time) {
  const sx = (lm.x - cam.x) * cam.zoom + w / 2, sy = (lm.y - cam.y) * cam.zoom + h / 2;
  if (sx < -340 || sy < -340 || sx > w + 340 || sy > h + 340) return;
  const z = cam.zoom;
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = "rgba(0,0,0,0.20)";
  ctx.beginPath(); ctx.ellipse(14 * z, 66 * z, 120 * z, 30 * z, 0, 0, TAU); ctx.fill();
  if (lm.kind === "windmill") {
    ctx.fillStyle = "#f4ead2";
    ctx.beginPath(); ctx.moveTo(-34 * z, 66 * z); ctx.lineTo(-20 * z, -64 * z);
    ctx.lineTo(20 * z, -64 * z); ctx.lineTo(34 * z, 66 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d64541";
    ctx.beginPath(); ctx.moveTo(-27 * z, -62 * z); ctx.lineTo(0, -98 * z); ctx.lineTo(27 * z, -62 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7a4a2b"; ctx.fillRect(-11 * z, 26 * z, 22 * z, 40 * z);
    ctx.fillStyle = "#bfe3ff"; ctx.fillRect(-8 * z, -34 * z, 16 * z, 18 * z);
    ctx.save(); ctx.translate(0, -52 * z); ctx.rotate(time * 0.55);
    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-5 * z, -86 * z, 20 * z, 80 * z);
      ctx.strokeStyle = "#c9b896"; ctx.lineWidth = 2 * z; ctx.strokeRect(-5 * z, -86 * z, 20 * z, 80 * z);
    }
    ctx.restore();
    ctx.fillStyle = "#d64541"; ctx.beginPath(); ctx.arc(0, -52 * z, 9 * z, 0, TAU); ctx.fill();
  } else if (lm.kind === "lighthouse") {
    for (let band = 0; band < 5; band++) {
      ctx.fillStyle = band % 2 ? "#ffffff" : "#e63b4e";
      const bw = (30 - band * 3.4) * z;
      ctx.fillRect(-bw / 2, (58 - (band + 1) * 30) * z, bw, 30 * z);
    }
    ctx.fillStyle = "#20222b"; ctx.fillRect(-13 * z, -112 * z, 26 * z, 22 * z);
    ctx.fillStyle = "#ffd94d"; ctx.beginPath(); ctx.arc(0, -101 * z, 8 * z, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.16; ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.moveTo(0, -101 * z);
    ctx.lineTo(Math.cos(time * 0.4) * 300 * z, (-101 + Math.sin(time * 0.4) * 90) * z);
    ctx.lineTo(Math.cos(time * 0.4 + 0.35) * 300 * z, (-101 + Math.sin(time * 0.4 + 0.35) * 90) * z);
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    // little boat
    ctx.fillStyle = "#2e7fa8";
    ctx.beginPath(); ctx.moveTo(86 * z, 58 * z); ctx.lineTo(168 * z, 58 * z);
    ctx.lineTo(150 * z, 80 * z); ctx.lineTo(102 * z, 80 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(126 * z, 56 * z); ctx.lineTo(126 * z, -6 * z); ctx.lineTo(160 * z, 56 * z); ctx.closePath(); ctx.fill();
  } else if (lm.kind === "crystal") {
    for (const [ox, hh, col] of [[-52, 96, "#37e0c8"], [0, 150, "#b04df0"], [54, 82, "#ff5d9e"]]) {
      ctx.fillStyle = col; ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo((ox - 26) * z, 66 * z); ctx.lineTo(ox * z, (66 - hh) * z); ctx.lineTo((ox + 26) * z, 66 * z);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.moveTo(ox * z, (66 - hh) * z); ctx.lineTo((ox + 26) * z, 66 * z);
      ctx.lineTo(ox * z, 66 * z); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
  } else if (lm.kind === "lodge") {
    ctx.fillStyle = "#8a5a3b"; ctx.fillRect(-78 * z, -6 * z, 156 * z, 72 * z);
    ctx.fillStyle = "#6e4630";
    for (let p = 0; p < 4; p++) ctx.fillRect(-78 * z, (8 + p * 17) * z, 156 * z, 4 * z);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-94 * z, -4 * z); ctx.lineTo(0, -70 * z); ctx.lineTo(94 * z, -4 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5a3a1e"; ctx.fillRect(-14 * z, 22 * z, 28 * z, 44 * z);
    ctx.fillStyle = "#ffd94d";
    ctx.fillRect(-58 * z, 14 * z, 24 * z, 22 * z); ctx.fillRect(34 * z, 14 * z, 24 * z, 22 * z);
    ctx.fillStyle = "#a8a8b8"; ctx.fillRect(44 * z, -66 * z, 18 * z, 34 * z);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let s = 0; s < 3; s++) {
      ctx.beginPath();
      ctx.arc((53 + Math.sin(time * 1.4 + s * 2) * 7) * z, (-80 - s * 20 - (time * 9 + s * 13) % 16) * z,
              (9 + s * 4) * z, 0, TAU);
      ctx.fill();
    }
  } else if (lm.kind === "volcano") {
    ctx.fillStyle = "#5a4048";
    ctx.beginPath(); ctx.moveTo(-150 * z, 72 * z); ctx.lineTo(-42 * z, -84 * z);
    ctx.lineTo(42 * z, -84 * z); ctx.lineTo(150 * z, 72 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#6e4c55";
    ctx.beginPath(); ctx.moveTo(0, -84 * z); ctx.lineTo(42 * z, -84 * z);
    ctx.lineTo(150 * z, 72 * z); ctx.lineTo(30 * z, 72 * z); ctx.closePath(); ctx.fill();
    const glow = 0.75 + Math.sin(time * 3.2) * 0.25;
    ctx.fillStyle = `rgba(255,${Math.round(110 + glow * 60)},30,1)`;
    ctx.beginPath(); ctx.ellipse(0, -84 * z, 44 * z, 14 * z, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.ellipse(0, -85 * z, 24 * z, 8 * z, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(255,110,30,0.9)"; ctx.lineWidth = 7 * z; ctx.lineCap = "round";
    for (const dx of [-30, 6, 34]) {
      ctx.beginPath(); ctx.moveTo(dx * z, -78 * z);
      ctx.quadraticCurveTo((dx * 1.7) * z, -10 * z, (dx * 2.5) * z, 70 * z); ctx.stroke();
    }
    ctx.fillStyle = "rgba(70,60,66,0.55)";
    for (let s = 0; s < 4; s++) {
      ctx.beginPath();
      ctx.arc((Math.sin(time * 0.9 + s * 1.8) * 18 + s * 9) * z,
              (-112 - s * 26 - (time * 11 + s * 17) % 22) * z, (15 + s * 7) * z, 0, TAU);
      ctx.fill();
    }
  } else if (lm.kind === "observatory") {
    // Aurora observatory: snow dome, telescope, glowing aurora ribbons overhead.
    for (let band = 0; band < 3; band++) {
      ctx.globalAlpha = 0.20 - band * 0.045;
      ctx.strokeStyle = ["#37e0c8", "#7fd4ff", "#b04df0"][band];
      ctx.lineWidth = (26 - band * 6) * z; ctx.lineCap = "round";
      ctx.beginPath();
      for (let px = -230; px <= 230; px += 23) {
        const py = -190 - band * 34 + Math.sin(px * 0.016 + time * 0.7 + band * 1.4) * 26;
        if (px === -230) ctx.moveTo(px * z, py * z); else ctx.lineTo(px * z, py * z);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#dfeaf5";
    ctx.beginPath(); ctx.arc(0, 62 * z, 86 * z, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2e4a6e"; ctx.fillRect(-86 * z, 58 * z, 172 * z, 14 * z);
    ctx.fillStyle = "#ffd94d";
    for (const wx of [-48, 0, 48]) ctx.fillRect((wx - 11) * z, 22 * z, 22 * z, 24 * z);
    ctx.save(); ctx.translate(26 * z, -34 * z); ctx.rotate(-0.62);
    ctx.fillStyle = "#f4ead2"; ctx.fillRect(-13 * z, -86 * z, 26 * z, 92 * z);
    ctx.fillStyle = "#37e0c8"; ctx.fillRect(-16 * z, -96 * z, 32 * z, 14 * z);
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    for (let sIdx = 0; sIdx < 14; sIdx++) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 2 + sIdx * 1.9));
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc((Math.sin(sIdx * 37.7) * 210) * z, (-120 - (sIdx % 5) * 34) * z, 2.6 * z, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (lm.kind === "shrine") {
    // Sakura shrine: vermilion torii, pagoda roof, stone lanterns, petal drift.
    ctx.fillStyle = "#f7ead9"; ctx.fillRect(-74 * z, -2 * z, 148 * z, 68 * z);
    ctx.fillStyle = "#5a4632";
    for (const px of [-58, -20, 20, 58]) ctx.fillRect((px - 5) * z, -2 * z, 10 * z, 68 * z);
    ctx.fillStyle = "#e63b4e"; ctx.fillRect(-16 * z, 16 * z, 32 * z, 50 * z);
    ctx.fillStyle = "#2b2f42";
    ctx.beginPath(); ctx.moveTo(-102 * z, 0); ctx.quadraticCurveTo(0, -34 * z, 102 * z, 0);
    ctx.lineTo(78 * z, -20 * z); ctx.quadraticCurveTo(0, -46 * z, -78 * z, -20 * z); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-66 * z, -44 * z); ctx.quadraticCurveTo(0, -70 * z, 66 * z, -44 * z);
    ctx.lineTo(46 * z, -60 * z); ctx.quadraticCurveTo(0, -80 * z, -46 * z, -60 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd94d"; ctx.fillRect(-4 * z, -104 * z, 8 * z, 26 * z);
    ctx.beginPath(); ctx.arc(0, -110 * z, 8 * z, 0, TAU); ctx.fill();
    // torii gate in front
    ctx.fillStyle = "#d63a2f";
    ctx.fillRect(-118 * z, 6 * z, 13 * z, 74 * z); ctx.fillRect(105 * z, 6 * z, 13 * z, 74 * z);
    ctx.beginPath(); ctx.moveTo(-142 * z, -8 * z); ctx.quadraticCurveTo(0, -30 * z, 142 * z, -8 * z);
    ctx.lineTo(142 * z, 6 * z); ctx.quadraticCurveTo(0, -14 * z, -142 * z, 6 * z); ctx.closePath(); ctx.fill();
    ctx.fillRect(-118 * z, 26 * z, 236 * z, 10 * z);
    for (let i = 0; i < 26; i++) {
      const px = ((i * 61 + time * 34) % 300) - 150;
      const py = -90 + ((i * 43 + time * 22) % 170);
      ctx.fillStyle = "rgba(255,183,213,0.9)";
      ctx.beginPath(); ctx.ellipse(px * z, py * z, 6 * z, 3.6 * z, i + time, 0, TAU); ctx.fill();
    }
  } else { // pier + beach hut
    ctx.fillStyle = "#b07a45";
    for (let p = 0; p < 7; p++) ctx.fillRect((-120 + p * 34) * z, 30 * z, 30 * z, 16 * z);
    ctx.fillStyle = "#8a5a3b";
    for (let p = 0; p < 4; p++) ctx.fillRect((-108 + p * 68) * z, 44 * z, 9 * z, 30 * z);
    ctx.fillStyle = "#ff7d9c"; ctx.fillRect(-52 * z, -34 * z, 104 * z, 62 * z);
    ctx.fillStyle = "#ffffff";
    for (let sIdx = 0; sIdx < 4; sIdx++) ctx.fillRect((-52 + sIdx * 26) * z, -34 * z, 13 * z, 62 * z);
    ctx.fillStyle = "#2e9be6";
    ctx.beginPath(); ctx.moveTo(-66 * z, -32 * z); ctx.lineTo(0, -82 * z); ctx.lineTo(66 * z, -32 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(92 * z, 66 * z); ctx.lineTo(168 * z, 66 * z);
    ctx.lineTo(150 * z, 88 * z); ctx.lineTo(108 * z, 88 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff7d9c";
    ctx.beginPath(); ctx.moveTo(130 * z, 64 * z); ctx.lineTo(130 * z, 4 * z); ctx.lineTo(162 * z, 64 * z); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawScenery(ctx, scenery, cam, w, h, time) {
  for (const s of scenery.items) {
    const sx = (s.x - cam.x) * cam.zoom + w / 2, sy = (s.y - cam.y) * cam.zoom + h / 2;
    if (sx < -80 || sy < -80 || sx > w + 80 || sy > h + 80) continue;
    const z = cam.zoom * s.size;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(sx + 5 * z, sy + 8 * z, 20 * z, 8 * z, 0, 0, TAU); ctx.fill();
    switch (s.kind) {
      case "tree": case "pine": {
        ctx.fillStyle = "#7a4a2b"; ctx.fillRect(sx - 3 * z, sy - 4 * z, 6 * z, 14 * z);
        const greens = s.kind === "pine" ? ["#2c6e4f", "#35835e", "#41996c"] : ["#3f9142", "#4cab4f", "#63c25e"];
        greens.forEach((g, i) => {
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(sx + (i - 1) * 9 * z, sy - (14 + i * 7) * z, (19 - i * 4) * z, 0, TAU); ctx.fill();
        });
        if (s.kind === "pine") {
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.beginPath(); ctx.arc(sx, sy - 32 * z, 7 * z, 0, TAU); ctx.fill();
        }
        if (s.kind === "tree" && s.hue > 0.5) {
          ctx.fillStyle = "#ffb7d5";
          for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.arc(sx + Math.sin(i * 2.4 + s.hue * 9) * 16 * z, sy - 20 * z + Math.cos(i * 1.7) * 10 * z, 3.6 * z, 0, TAU);
            ctx.fill();
          }
        }
        break;
      }
      case "flower": {
        const cols = ["#ff7d9c", "#ffd94d", "#b04df0", "#ffffff"];
        for (let i = 0; i < 7; i++) {
          const fx = sx + Math.sin(i * 2.7 + s.hue * 8) * 17 * z;
          const fy = sy + Math.cos(i * 2.1 + s.hue * 5) * 11 * z;
          ctx.fillStyle = cols[(i + Math.floor(s.hue * 4)) % 4];
          for (let p = 0; p < 5; p++) {
            ctx.beginPath();
            ctx.arc(fx + Math.cos(p * 1.26) * 3.4 * z, fy + Math.sin(p * 1.26) * 3.4 * z, 3 * z, 0, TAU);
            ctx.fill();
          }
          ctx.fillStyle = "#fff3b0";
          ctx.beginPath(); ctx.arc(fx, fy, 2.4 * z, 0, TAU); ctx.fill();
        }
        break;
      }
      case "bush": {
        ctx.fillStyle = "#357a3d";
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(sx + (i - 1.5) * 10 * z, sy - 6 * z + (i % 2) * 5 * z, 12 * z, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = "#e63b4e";
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(sx + Math.sin(i * 3.1 + s.hue * 7) * 16 * z, sy - 10 * z + Math.cos(i * 2.3) * 7 * z, 2.6 * z, 0, TAU);
          ctx.fill();
        }
        break;
      }
      case "rock": case "basalt": {
        ctx.fillStyle = s.kind === "basalt" ? "#3d3138" : "#9aa0ad";
        ctx.beginPath();
        ctx.moveTo(sx - 20 * z, sy + 9 * z); ctx.lineTo(sx - 12 * z, sy - 14 * z);
        ctx.lineTo(sx + 6 * z, sy - 20 * z); ctx.lineTo(sx + 20 * z, sy - 4 * z);
        ctx.lineTo(sx + 16 * z, sy + 9 * z); ctx.closePath(); ctx.fill();
        ctx.fillStyle = s.kind === "basalt" ? "#55434c" : "#c3c9d4";
        ctx.beginPath();
        ctx.moveTo(sx - 12 * z, sy - 14 * z); ctx.lineTo(sx + 6 * z, sy - 20 * z);
        ctx.lineTo(sx + 8 * z, sy - 2 * z); ctx.lineTo(sx - 6 * z, sy + 2 * z); ctx.closePath(); ctx.fill();
        break;
      }
      case "lavaRock": case "ember": {
        ctx.fillStyle = "#33262b";
        ctx.beginPath(); ctx.ellipse(sx, sy, 19 * z, 12 * z, 0.3, 0, TAU); ctx.fill();
        const glow = 0.6 + Math.sin(time * 2.6 + s.hue * 9) * 0.4;
        ctx.fillStyle = `rgba(255,${Math.round(100 + glow * 70)},30,${0.65 + glow * 0.35})`;
        ctx.beginPath(); ctx.ellipse(sx - 3 * z, sy - 3 * z, 10 * z, 5.5 * z, 0.3, 0, TAU); ctx.fill();
        ctx.fillStyle = "#ffd94d";
        ctx.beginPath(); ctx.ellipse(sx - 3 * z, sy - 3 * z, 4.5 * z, 2.4 * z, 0.3, 0, TAU); ctx.fill();
        break;
      }
      case "sign": {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(s.angle || 0);
        ctx.fillStyle = "#5a4632"; ctx.fillRect(-2.4 * z, -6 * z, 4.8 * z, 18 * z);
        ctx.fillStyle = "#e63b4e";
        ctx.beginPath(); ctx.roundRect(-17 * z, -24 * z, 34 * z, 19 * z, 4 * z); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2 * z; ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.round(15 * z)}px Trebuchet MS, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("»»", 0, -14 * z);
        ctx.restore();
        break;
      }
      case "crate": {
        ctx.fillStyle = s.hue > 0.5 ? "#b07a45" : "#2e7fa8";
        ctx.fillRect(sx - 17 * z, sy - 17 * z, 34 * z, 34 * z);
        ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2.4 * z;
        ctx.strokeRect(sx - 17 * z, sy - 17 * z, 34 * z, 34 * z);
        ctx.beginPath(); ctx.moveTo(sx - 17 * z, sy - 17 * z); ctx.lineTo(sx + 17 * z, sy + 17 * z);
        ctx.moveTo(sx + 17 * z, sy - 17 * z); ctx.lineTo(sx - 17 * z, sy + 17 * z); ctx.stroke();
        if (s.hue > 0.6) {
          ctx.fillStyle = "#c98d52"; ctx.fillRect(sx - 11 * z, sy - 40 * z, 24 * z, 24 * z);
          ctx.strokeRect(sx - 11 * z, sy - 40 * z, 24 * z, 24 * z);
        }
        break;
      }
      case "barrel": {
        ctx.fillStyle = s.hue > 0.5 ? "#2e7fa8" : "#e6511e";
        ctx.beginPath(); ctx.ellipse(sx, sy - 10 * z, 13 * z, 17 * z, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 2.4 * z;
        for (const oy of [-20, -10, 0]) {
          ctx.beginPath(); ctx.ellipse(sx, sy + oy * z, 13 * z, 4.5 * z, 0, 0, TAU); ctx.stroke();
        }
        break;
      }
      case "palm": {
        ctx.strokeStyle = "#8a6a45"; ctx.lineWidth = 6 * z; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(sx, sy + 12 * z);
        ctx.quadraticCurveTo(sx + 6 * z, sy - 16 * z, sx + 14 * z, sy - 34 * z); ctx.stroke();
        ctx.strokeStyle = "#2f9e5f"; ctx.lineWidth = 4.6 * z;
        for (let f = 0; f < 6; f++) {
          const a = f * 1.05 + s.hue * 2;
          ctx.beginPath(); ctx.moveTo(sx + 14 * z, sy - 34 * z);
          ctx.quadraticCurveTo(sx + (14 + Math.cos(a) * 20) * z, sy + (-44 + Math.sin(a) * 8) * z,
                               sx + (14 + Math.cos(a) * 34) * z, sy + (-30 + Math.sin(a) * 16) * z);
          ctx.stroke();
        }
        ctx.fillStyle = "#7a4a2b";
        ctx.beginPath(); ctx.arc(sx + 10 * z, sy - 30 * z, 4.4 * z, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 19 * z, sy - 29 * z, 4.4 * z, 0, TAU); ctx.fill();
        break;
      }
      case "lamp": {
        ctx.fillStyle = "#2b2f42"; ctx.fillRect(sx - 2.6 * z, sy - 40 * z, 5.2 * z, 48 * z);
        const glow = ctx.createRadialGradient(sx, sy - 46 * z, 2, sx, sy - 46 * z, 30 * z);
        glow.addColorStop(0, "rgba(255,217,77,0.75)"); glow.addColorStop(1, "rgba(255,217,77,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(sx, sy - 46 * z, 30 * z, 0, TAU); ctx.fill();
        ctx.fillStyle = "#ffd94d";
        ctx.beginPath(); ctx.arc(sx, sy - 46 * z, 7 * z, 0, TAU); ctx.fill();
        ctx.fillStyle = "#2b2f42";
        ctx.beginPath(); ctx.moveTo(sx - 10 * z, sy - 50 * z); ctx.lineTo(sx, sy - 60 * z);
        ctx.lineTo(sx + 10 * z, sy - 50 * z); ctx.closePath(); ctx.fill();
        break;
      }
      case "cactus": {
        ctx.fillStyle = "#3f9e6e";
        ctx.fillRect(sx - 5 * z, sy - 34 * z, 10 * z, 38 * z);
        ctx.fillRect(sx - 16 * z, sy - 24 * z, 8 * z, 16 * z);
        ctx.fillRect(sx + 8 * z, sy - 28 * z, 8 * z, 18 * z);
        ctx.fillStyle = "#ff8fb2"; ctx.beginPath(); ctx.arc(sx, sy - 37 * z, 4 * z, 0, TAU); ctx.fill();
        break;
      }
      case "mesa": {
        ctx.fillStyle = "#a06a4a";
        ctx.beginPath(); ctx.moveTo(sx - 26 * z, sy + 9 * z); ctx.lineTo(sx - 14 * z, sy - 24 * z);
        ctx.lineTo(sx + 15 * z, sy - 24 * z); ctx.lineTo(sx + 27 * z, sy + 9 * z); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#8a5638"; ctx.fillRect(sx - 20 * z, sy - 10 * z, 42 * z, 5 * z);
        ctx.fillStyle = "#37e0c8"; ctx.fillRect(sx - 14 * z, sy - 27 * z, 29 * z, 3.6 * z);
        break;
      }
      case "neon": {
        ctx.fillStyle = "#2b2f42"; ctx.fillRect(sx - 3.4 * z, sy - 44 * z, 6.8 * z, 52 * z);
        const col = s.hue > 0.5 ? "#37e0c8" : "#ff5d9e";
        ctx.strokeStyle = col; ctx.lineWidth = 4 * z;
        ctx.shadowColor = col; ctx.shadowBlur = 14 * z;
        ctx.beginPath(); ctx.arc(sx, sy - 52 * z, 13 * z, 0, TAU); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(sx, sy - 52 * z, 4 * z, 0, TAU); ctx.fill();
        break;
      }
      case "snowman": {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(sx, sy - 4 * z, 15 * z, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(sx, sy - 26 * z, 10.5 * z, 0, TAU); ctx.fill();
        ctx.fillStyle = "#20222b";
        ctx.beginPath(); ctx.arc(sx - 3.4 * z, sy - 28 * z, 1.7 * z, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 3.4 * z, sy - 28 * z, 1.7 * z, 0, TAU); ctx.fill();
        ctx.fillStyle = "#ff8c42";
        ctx.beginPath(); ctx.moveTo(sx, sy - 25 * z); ctx.lineTo(sx + 11 * z, sy - 23 * z);
        ctx.lineTo(sx, sy - 21 * z); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#e63b4e"; ctx.fillRect(sx - 9 * z, sy - 19 * z, 18 * z, 5 * z);
        break;
      }
      case "umbrella": {
        const col = s.hue > 0.5 ? "#ff7d9c" : "#2e9be6";
        ctx.strokeStyle = "#8a6a45"; ctx.lineWidth = 3.4 * z;
        ctx.beginPath(); ctx.moveTo(sx, sy + 12 * z); ctx.lineTo(sx + 4 * z, sy - 22 * z); ctx.stroke();
        for (let seg = 0; seg < 6; seg++) {
          ctx.fillStyle = seg % 2 ? "#ffffff" : col;
          ctx.beginPath(); ctx.moveTo(sx + 4 * z, sy - 30 * z);
          ctx.arc(sx + 4 * z, sy - 22 * z, 27 * z, Math.PI + seg * Math.PI / 6, Math.PI + (seg + 1) * Math.PI / 6);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = col; ctx.fillRect(sx - 16 * z, sy + 12 * z, 30 * z, 10 * z);
        break;
      }
      case "shell": {
        ctx.fillStyle = s.hue > 0.5 ? "#ffb7d5" : "#fff3e0";
        ctx.beginPath(); ctx.arc(sx, sy, 13 * z, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(200,120,140,0.8)"; ctx.lineWidth = 2 * z;
        for (let rib = -2; rib <= 2; rib++) {
          ctx.beginPath(); ctx.moveTo(sx, sy);
          ctx.lineTo(sx + rib * 6 * z, sy - 12 * z); ctx.stroke();
        }
        ctx.fillStyle = "#ffd94d";
        ctx.beginPath();
        for (let p = 0; p < 5; p++) {
          const a = -Math.PI / 2 + p * TAU / 5;
          const px = sx + 24 * z + Math.cos(a) * 9 * z, py = sy + 4 * z + Math.sin(a) * 9 * z;
          if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          const a2 = a + TAU / 10;
          ctx.lineTo(sx + 24 * z + Math.cos(a2) * 4 * z, sy + 4 * z + Math.sin(a2) * 4 * z);
        }
        ctx.closePath(); ctx.fill();
        break;
      }
      case "iceCrystal": {
        for (const [ox, hh, col] of [[-13, 44, "#7fd4ff"], [2, 62, "#bfe9ff"], [15, 36, "#37e0c8"]]) {
          ctx.fillStyle = col; ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.moveTo((sx + (ox - 10) * z), sy + 10 * z);
          ctx.lineTo(sx + ox * z, sy + (10 - hh) * z);
          ctx.lineTo(sx + (ox + 10) * z, sy + 10 * z);
          ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 0.55; ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(sx + ox * z, sy + (10 - hh) * z);
          ctx.lineTo(sx + (ox + 10) * z, sy + 10 * z);
          ctx.lineTo(sx + ox * z, sy + 10 * z);
          ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        }
        break;
      }
      case "igloo": {
        ctx.fillStyle = "#eef6fd";
        ctx.beginPath(); ctx.arc(sx, sy + 12 * z, 30 * z, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(140,180,220,0.8)"; ctx.lineWidth = 2 * z;
        for (const rr of [22, 14]) {
          ctx.beginPath(); ctx.arc(sx, sy + 12 * z, rr * z, Math.PI, 0); ctx.stroke();
        }
        ctx.fillStyle = "#7fb2d9";
        ctx.beginPath(); ctx.arc(sx + 4 * z, sy + 12 * z, 9 * z, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffd94d";
        ctx.beginPath(); ctx.arc(sx + 4 * z, sy + 6 * z, 3.4 * z, 0, TAU); ctx.fill();
        break;
      }
      case "sakuraTree": {
        ctx.strokeStyle = "#5a3a2b"; ctx.lineWidth = 7 * z; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(sx, sy + 14 * z);
        ctx.quadraticCurveTo(sx + 4 * z, sy - 12 * z, sx - 8 * z, sy - 30 * z); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx, sy - 4 * z);
        ctx.quadraticCurveTo(sx + 14 * z, sy - 18 * z, sx + 24 * z, sy - 26 * z); ctx.stroke();
        const pinks = ["#ffb7d5", "#ff9ec4", "#ffd3e6", "#ff8fb2"];
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = pinks[i % 4];
          ctx.beginPath();
          ctx.arc(sx + Math.sin(i * 2.4 + s.hue * 6) * 22 * z,
                  sy - 34 * z + Math.cos(i * 1.9) * 12 * z, (17 - (i % 3) * 3) * z, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,183,213,0.75)";
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.ellipse(sx + Math.sin(i * 3.1 + time * 0.8 + s.hue * 9) * 30 * z,
                      sy + 10 * z + (i % 3) * 6 * z, 6 * z, 3 * z, i, 0, TAU);
          ctx.fill();
        }
        break;
      }
      case "torii": {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(s.angle || 0); ctx.scale(0.62, 0.62);
        ctx.fillStyle = "#d63a2f";
        ctx.fillRect(-26 * z, -6 * z, 7 * z, 34 * z); ctx.fillRect(19 * z, -6 * z, 7 * z, 34 * z);
        ctx.beginPath(); ctx.moveTo(-38 * z, -22 * z); ctx.quadraticCurveTo(0, -34 * z, 38 * z, -22 * z);
        ctx.lineTo(38 * z, -13 * z); ctx.quadraticCurveTo(0, -24 * z, -38 * z, -13 * z); ctx.closePath(); ctx.fill();
        ctx.fillRect(-26 * z, -2 * z, 52 * z, 6 * z);
        ctx.restore();
        break;
      }
      case "lantern": {
        ctx.fillStyle = "#8a93a6"; ctx.fillRect(sx - 3 * z, sy - 22 * z, 6 * z, 34 * z);
        ctx.fillRect(sx - 12 * z, sy + 10 * z, 24 * z, 6 * z);
        const glow = ctx.createRadialGradient(sx, sy - 34 * z, 2, sx, sy - 34 * z, 34 * z);
        glow.addColorStop(0, "rgba(255,183,120,0.8)"); glow.addColorStop(1, "rgba(255,183,120,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(sx, sy - 34 * z, 34 * z, 0, TAU); ctx.fill();
        ctx.fillStyle = "#fff3d9"; ctx.fillRect(sx - 10 * z, sy - 46 * z, 20 * z, 24 * z);
        ctx.strokeStyle = "#5a4632"; ctx.lineWidth = 2.4 * z; ctx.strokeRect(sx - 10 * z, sy - 46 * z, 20 * z, 24 * z);
        ctx.fillStyle = "#2b2f42";
        ctx.beginPath(); ctx.moveTo(sx - 16 * z, sy - 46 * z); ctx.lineTo(sx, sy - 60 * z);
        ctx.lineTo(sx + 16 * z, sy - 46 * z); ctx.closePath(); ctx.fill();
        break;
      }
      default: {
        ctx.fillStyle = "#3f9142";
        ctx.beginPath(); ctx.arc(sx, sy - 12 * z, 17 * z, 0, TAU); ctx.fill();
      }
    }
  }
}

export function drawKart(ctx, kart, sx, sy, zoom, time, isPlayer) {
  const shrink = kart.thunderTime > 0 ? 0.74 : 1;
  const z = zoom * 1.18 * shrink;
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = "rgba(0,0,0,0.30)";
  ctx.beginPath(); ctx.ellipse(3 * z, 8 * z, 28 * z, 14 * z, kart.angle, 0, TAU); ctx.fill();
  ctx.rotate(kart.angle);
  if (kart.boostTime > 0 || kart.goldenTime > 0) {
    const golden = kart.goldenTime > 0;
    const flame = ((golden ? 46 : 30) + Math.sin(time * 42 + kart.slot) * 10) * z;
    const grad = ctx.createLinearGradient(-20 * z, 0, -20 * z - flame, 0);
    grad.addColorStop(0, "#fff8d6"); grad.addColorStop(0.45, golden ? "#ffb300" : "#ff9f1c");
    grad.addColorStop(1, golden ? "rgba(255,179,0,0)" : "rgba(230,59,78,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-19 * z, -9 * z); ctx.lineTo(-20 * z - flame, 0); ctx.lineTo(-19 * z, 9 * z); ctx.closePath(); ctx.fill();
  }
  // wheels with hubcaps
  for (const [wx, wy] of [[13, -16], [13, 16], [-14, -17], [-14, 17]]) {
    ctx.save(); ctx.translate(wx * z, wy * z);
    if (wx > 0) ctx.rotate(kart.steerVis * 0.45);
    ctx.fillStyle = "#1c1e26";
    ctx.beginPath(); ctx.roundRect(-8 * z, -5 * z, 16 * z, 10 * z, 3.4 * z); ctx.fill();
    ctx.fillStyle = "#c9cedb";
    ctx.beginPath(); ctx.arc(0, 0, 3 * z, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const body = kart.starTime > 0 ? `hsl(${(time * 320 + kart.slot * 40) % 360} 90% 60%)` : kart.racer.color;
  // side pods + front wing
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.roundRect(-8 * z, -19 * z, 20 * z, 7 * z, 3 * z); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-8 * z, 12 * z, 20 * z, 7 * z, 3 * z); ctx.fill();
  ctx.fillStyle = "#23263a";
  ctx.beginPath(); ctx.roundRect(19 * z, -17 * z, 7 * z, 34 * z, 3 * z); ctx.fill();
  // body shell
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(25 * z, 0); ctx.quadraticCurveTo(23 * z, -13 * z, 8 * z, -14.5 * z);
  ctx.lineTo(-16 * z, -14.5 * z); ctx.quadraticCurveTo(-24 * z, -8 * z, -24 * z, 0);
  ctx.quadraticCurveTo(-24 * z, 8 * z, -16 * z, 14.5 * z); ctx.lineTo(8 * z, 14.5 * z);
  ctx.quadraticCurveTo(23 * z, 13 * z, 25 * z, 0); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1.6 * z; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(2 * z, -3.4 * z, 20 * z, 6.8 * z);            // nose stripe
  ctx.fillStyle = "#23263a";
  ctx.beginPath(); ctx.roundRect(-23 * z, -16.5 * z, 6.5 * z, 33 * z, 2.6 * z); ctx.fill(); // rear wing
  ctx.fillStyle = "#8a93a6";                                  // exhausts
  ctx.beginPath(); ctx.arc(-24 * z, -6 * z, 2.8 * z, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(-24 * z, 6 * z, 2.8 * z, 0, TAU); ctx.fill();
  ctx.fillStyle = kart.racer.suit;                            // driver suit + arms
  ctx.beginPath(); ctx.ellipse(-3 * z, 0, 11.5 * z, 10 * z, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(5 * z, -9 * z, 4.2 * z, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(5 * z, 9 * z, 4.2 * z, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#20222b"; ctx.lineWidth = 2.6 * z;       // steering wheel
  ctx.beginPath(); ctx.arc(7 * z, 0, 5.4 * z, 0, TAU); ctx.stroke();
  ctx.fillStyle = body;                                       // helmet
  ctx.beginPath(); ctx.arc(-1 * z, 0, 9.2 * z, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.92)";                   // helmet stripe
  ctx.beginPath(); ctx.ellipse(-2 * z, 0, 8.6 * z, 3 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#20222b";                                  // visor
  ctx.beginPath(); ctx.ellipse(3.8 * z, 0, 4.8 * z, 6.6 * z, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(160,220,255,0.85)";
  ctx.beginPath(); ctx.ellipse(5 * z, -2.4 * z, 2.2 * z, 3 * z, 0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round(11.5 * z)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(kart.slot + 1), -14.5 * z, 0);
  ctx.restore();

  const rz = zoom * 1.18;
  if (kart.petals > 0) {                                      // orbiting Triple Petals
    for (let i = 0; i < kart.petals; i++) {
      const a = time * 3.4 + i * TAU / 3 + kart.slot;
      const px = sx + Math.cos(a) * 42 * rz, py = sy + Math.sin(a) * 42 * rz;
      ctx.fillStyle = "#ff7d9c";
      for (let p = 0; p < 5; p++) {
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(p * 1.26 + a) * 5 * rz, py + Math.sin(p * 1.26 + a) * 5 * rz,
                    5.4 * rz, 3.6 * rz, p * 1.26 + a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath(); ctx.arc(px, py, 3.4 * rz, 0, TAU); ctx.fill();
    }
  }
  if (kart.shieldTime > 0) {
    ctx.strokeStyle = "rgba(55,224,200,0.9)"; ctx.lineWidth = 3 * rz;
    ctx.fillStyle = "rgba(55,224,200,0.14)";
    ctx.beginPath(); ctx.arc(sx, sy, 38 * rz, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2 * rz;
    ctx.beginPath(); ctx.arc(sx, sy, 38 * rz, time * 2, time * 2 + 1.4); ctx.stroke();
  }
  if (kart.goldenTime > 0) {                                  // Golden Mushroom crown
    ctx.font = `${Math.round(24 * rz)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("🍄", sx + Math.sin(time * 6 + kart.slot) * 4, sy - 62 * rz);
    ctx.strokeStyle = "rgba(255,179,0,0.85)"; ctx.lineWidth = 3 * rz;
    ctx.beginPath(); ctx.arc(sx, sy, 40 * rz, time * 3, time * 3 + 4.2); ctx.stroke();
  }
  if (kart.frozenTime > 0) {                                  // Frost Nova ice block
    ctx.fillStyle = "rgba(150,220,255,0.42)";
    ctx.strokeStyle = "rgba(220,245,255,0.95)"; ctx.lineWidth = 3 * rz;
    ctx.beginPath(); ctx.roundRect(sx - 40 * rz, sy - 40 * rz, 80 * rz, 80 * rz, 14 * rz);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2 * rz;
    ctx.beginPath();
    ctx.moveTo(sx - 30 * rz, sy - 28 * rz); ctx.lineTo(sx - 6 * rz, sy - 4 * rz); ctx.lineTo(sx - 22 * rz, sy + 18 * rz);
    ctx.moveTo(sx + 26 * rz, sy - 32 * rz); ctx.lineTo(sx + 8 * rz, sy - 6 * rz); ctx.lineTo(sx + 28 * rz, sy + 22 * rz);
    ctx.stroke();
    ctx.font = `${Math.round(26 * rz)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("❄", sx, sy - 58 * rz);
  }
  if (kart.thunderTime > 0) {                                 // Thunder Drum bolt
    const bx = sx + Math.sin(time * 22 + kart.slot * 3) * 3, by = sy - 58 * rz;
    ctx.fillStyle = "#ffd94d";
    ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 1.8 * rz;
    ctx.beginPath();
    ctx.moveTo(bx + 4 * rz, by - 18 * rz); ctx.lineTo(bx - 8 * rz, by + 4 * rz);
    ctx.lineTo(bx - 1 * rz, by + 4 * rz); ctx.lineTo(bx - 5 * rz, by + 20 * rz);
    ctx.lineTo(bx + 9 * rz, by - 3 * rz); ctx.lineTo(bx + 2 * rz, by - 3 * rz);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (isPlayer) {
    ctx.fillStyle = "#ffd94d";
    ctx.strokeStyle = "rgba(16,19,31,0.6)"; ctx.lineWidth = 2;
    const bob = Math.sin(time * 5) * 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 44 * rz + bob); ctx.lineTo(sx - 10 * rz, sy - 60 * rz + bob);
    ctx.lineTo(sx + 10 * rz, sy - 60 * rz + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.font = `700 ${Math.max(11, Math.round(13.5 * rz))}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(16,19,31,0.75)";
  ctx.strokeText(kart.racer.name, sx, sy - 34 * rz);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(kart.racer.name, sx, sy - 34 * rz);
}

export function drawWorld(ctx, state, w, h) {
  const cam = state.camera, track = state.track, theme = track.def.theme;
  const scenery = state.scenery;
  drawGround(ctx, cam, theme, w, h);
  roadPath(ctx, track, cam, w, h, 1.10, "rgba(0,0,0,0.22)");
  drawKerbs(ctx, track, cam, w, h);
  roadPath(ctx, track, cam, w, h, 1, theme.road);
  roadPath(ctx, track, cam, w, h, 0.58, "rgba(0,0,0,0.13)");   // worn racing line
  edgePath(ctx, track, cam, w, h, -1);
  edgePath(ctx, track, cam, w, h, 1);
  ctx.save();
  ctx.setLineDash([26 * cam.zoom, 30 * cam.zoom]);
  roadPath(ctx, track, cam, w, h, 0.012, theme.line);
  ctx.restore();
  // special surfaces: ice / lava cracks / wet sand patches
  if (["snowcap", "volcano", "coral", "aurora", "sakura"].includes(track.def.id)) {
    const col = track.def.id === "snowcap" || track.def.id === "aurora" ? "rgba(170,220,255,0.45)"
      : track.def.id === "volcano" ? "rgba(255,110,30,0.5)"
      : track.def.id === "sakura" ? "rgba(255,183,213,0.5)" : "rgba(127,216,208,0.4)";
    for (let i = 0; i < track.samples; i += 5) {
      if (Math.sin(i * 0.11) <= 0.86) continue;
      const c = track.center[i];
      const sx = (c[0] - cam.x) * cam.zoom + w / 2, sy = (c[1] - cam.y) * cam.zoom + h / 2;
      if (sx < -120 || sy < -120 || sx > w + 120 || sy > h + 120) continue;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(sx, sy, track.roadHalf * 0.9 * cam.zoom, 17 * cam.zoom,
                  Math.atan2(track.tangents[i][1], track.tangents[i][0]), 0, TAU);
      ctx.fill();
    }
  }
  drawStartLine(ctx, track, cam, w, h);
  // cloud shadows drifting over everything below the karts
  ctx.fillStyle = "rgba(24,34,66,0.10)";
  for (const cl of scenery.clouds) {
    const sx = (cl.x + Math.sin(state.time * 0.05 + cl.y) * 30 - cam.x) * cam.zoom + w / 2;
    const sy = (cl.y - cam.y) * cam.zoom + h / 2;
    if (sx < -420 || sy < -260 || sx > w + 420 || sy > h + 260) continue;
    ctx.beginPath(); ctx.ellipse(sx, sy, cl.rx * cam.zoom, cl.ry * cam.zoom, 0.25, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx + cl.rx * 0.5 * cam.zoom, sy + 14 * cam.zoom,
                                 cl.rx * 0.6 * cam.zoom, cl.ry * 0.8 * cam.zoom, 0.25, 0, TAU); ctx.fill();
  }

  const toScreen = (x, y) => [(x - cam.x) * cam.zoom + w / 2, (y - cam.y) * cam.zoom + h / 2];

  // tire marks left by drifting
  for (const m of state.marks || []) {
    const [sx, sy] = toScreen(m.x, m.y);
    if (sx < -40 || sy < -40 || sx > w + 40 || sy > h + 40) continue;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(m.angle);
    ctx.fillStyle = `rgba(18,18,26,${0.34 * Math.min(1, m.life / 3)})`;
    ctx.fillRect(-9 * cam.zoom, -20 * cam.zoom, 18 * cam.zoom, 6.5 * cam.zoom);
    ctx.fillRect(-9 * cam.zoom, 13.5 * cam.zoom, 18 * cam.zoom, 6.5 * cam.zoom);
    ctx.restore();
  }
  for (const pad of state.pads) {
    const [sx, sy] = toScreen(pad.x, pad.y);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(pad.angle);
    ctx.fillStyle = "rgba(55,224,200,0.30)";
    ctx.fillRect(-34 * cam.zoom, -track.roadHalf * 0.8 * cam.zoom, 68 * cam.zoom, track.roadHalf * 1.6 * cam.zoom);
    ctx.fillStyle = "#37e0c8";
    for (const off of [-18, 2, 22]) {
      ctx.beginPath();
      ctx.moveTo(off * cam.zoom, -30 * cam.zoom); ctx.lineTo((off + 18) * cam.zoom, 0); ctx.lineTo(off * cam.zoom, 30 * cam.zoom);
      ctx.lineTo((off + 7) * cam.zoom, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const hz of state.hazards) {
    const [sx, sy] = toScreen(hz.x, hz.y);
    ctx.fillStyle = "rgba(24,24,40,0.88)";
    ctx.beginPath(); ctx.ellipse(sx, sy, 26 * cam.zoom, 17 * cam.zoom, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(140,170,255,0.5)";
    ctx.beginPath(); ctx.ellipse(sx - 7 * cam.zoom, sy - 5 * cam.zoom, 9 * cam.zoom, 4.5 * cam.zoom, 0.4, 0, TAU); ctx.fill();
  }
  drawLandmark(ctx, scenery.landmark, cam, w, h, state.time);
  for (const stand of scenery.stands) drawStand(ctx, stand, cam, w, h);
  drawScenery(ctx, scenery, cam, w, h, state.time);

  for (const box of state.boxes) {
    if (!box.active) continue;
    const [sx, sy] = toScreen(box.x, box.y);
    const bob = Math.sin(state.time * 3.4 + box.spin) * 4;
    ctx.save(); ctx.translate(sx, sy + bob * cam.zoom); ctx.rotate(box.spin);
    const s = 18 * cam.zoom;
    ctx.fillStyle = "rgba(255,217,77,0.30)";
    ctx.beginPath(); ctx.arc(0, 0, s * 1.6, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffd94d"; ctx.strokeStyle = "#e63b4e"; ctx.lineWidth = 3 * cam.zoom;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, s); ctx.lineTo(-s, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.rotate(-box.spin);
    ctx.fillStyle = "#20222b";
    ctx.font = `900 ${Math.round(22 * cam.zoom)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 1);
    ctx.restore();
  }
  for (const p of state.projectiles) {
    const [sx, sy] = toScreen(p.x, p.y);
    ctx.fillStyle = "rgba(46,155,230,0.35)";
    ctx.beginPath(); ctx.arc(sx, sy, 26 * cam.zoom, 0, TAU); ctx.fill();
    ctx.fillStyle = "#2e9be6";
    ctx.beginPath(); ctx.arc(sx, sy, 14 * cam.zoom, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(16 * cam.zoom)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("☄", sx, sy);
  }
  for (const pt of state.particles) {
    const [sx, sy] = toScreen(pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(sx, sy, pt.size * cam.zoom, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (state.ghostKart && state.ghostKart.active) {            // Time Trial ghost
    const [gx, gy] = toScreen(state.ghostKart.x, state.ghostKart.y);
    if (gx > -90 && gy > -90 && gx < w + 90 && gy < h + 90) {
      ctx.globalAlpha = 0.42;
      drawKart(ctx, state.ghostKart, gx, gy, cam.zoom, state.time, false);
      ctx.globalAlpha = 1;
      ctx.font = "900 13px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(16,19,31,0.75)";
      ctx.strokeText("👻 GHOST", gx, gy - 66 * cam.zoom);
      ctx.fillStyle = "#bfe9ff"; ctx.fillText("👻 GHOST", gx, gy - 66 * cam.zoom);
    }
  }
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) {
    const [sx, sy] = toScreen(kart.x, kart.y);
    if (sx < -90 || sy < -90 || sx > w + 90 || sy > h + 90) continue;
    drawKart(ctx, kart, sx, sy, cam.zoom, state.time, kart === state.karts[0]);
  }
  for (const b of scenery.banners) drawArch(ctx, track, cam, w, h, b.frac, b.label, b.color, false);
  if (track.def.id === "aurora") {                            // night sky ribbons + stars
    ctx.fillStyle = "rgba(10,16,44,0.16)"; ctx.fillRect(0, 0, w, h);
    for (let band = 0; band < 3; band++) {
      ctx.globalAlpha = 0.13 - band * 0.03;
      ctx.strokeStyle = ["#37e0c8", "#7fd4ff", "#b04df0"][band];
      ctx.lineWidth = 54 - band * 13; ctx.lineCap = "round";
      ctx.beginPath();
      for (let px = -60; px <= w + 60; px += 60) {
        const py = 66 + band * 52 + Math.sin(px * 0.006 + state.time * 0.55 + band * 1.5) * 34;
        if (px === -60) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173.3) % w, sy = (i * 97.7) % (h * 0.55);
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(state.time * 1.8 + i * 2.1));
      ctx.beginPath(); ctx.arc(sx, sy, 1.7, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (track.def.id === "sakura") {                            // drifting petal fall
    for (let i = 0; i < 54; i++) {
      const px = ((i * 149 + state.time * 46) % (w + 80)) - 40;
      const py = ((i * 89 + state.time * 30) % (h + 60)) - 30;
      ctx.fillStyle = "rgba(255,183,213,0.8)";
      ctx.beginPath();
      ctx.ellipse(px, py, 6.5, 3.8, i + state.time * 1.4, 0, TAU);
      ctx.fill();
    }
  }
}

export function drawMinimap(ctx, state, x, y, size) {
  const track = state.track;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const c of track.center) {
    minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]);
    minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]);
  }
  const scale = size / Math.max(maxX - minX, maxY - minY);
  const px = (wx) => x + (wx - (minX + maxX) / 2) * scale + size / 2;
  const py = (wy) => y + (wy - (minY + maxY) / 2) * scale + size / 2;
  ctx.fillStyle = "rgba(16,19,31,0.55)";
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, size + 16, size + 16, 14); ctx.fill();
  ctx.beginPath();
  track.center.forEach((c, i) => { if (i === 0) ctx.moveTo(px(c[0]), py(c[1])); else ctx.lineTo(px(c[0]), py(c[1])); });
  ctx.closePath();
  ctx.lineJoin = "round"; ctx.lineWidth = 9; ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = "#4c4f57"; ctx.stroke();
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath(); ctx.arc(px(track.center[0][0]), py(track.center[0][1]), 4, 0, TAU); ctx.fill();
  if (state.ghostKart && state.ghostKart.active) {
    ctx.fillStyle = "rgba(191,233,255,0.85)";
    ctx.beginPath(); ctx.arc(px(state.ghostKart.x), py(state.ghostKart.y), 5, 0, TAU); ctx.fill();
  }
  for (const kart of state.karts) {
    ctx.fillStyle = kart.racer.color;
    ctx.strokeStyle = kart === state.karts[0] ? "#ffd94d" : "#ffffff";
    ctx.lineWidth = kart === state.karts[0] ? 3 : 1.6;
    ctx.beginPath(); ctx.arc(px(kart.x), py(kart.y), kart === state.karts[0] ? 6 : 4.6, 0, TAU);
    ctx.fill(); ctx.stroke();
  }
}
