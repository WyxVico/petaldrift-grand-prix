// render.js — canvas art: themed tracks, karts, items, particles, minimap.

const TAU = Math.PI * 2;

function seededRand(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Deterministic scenery placed beside the road for each theme.
export function buildScenery(track) {
  const rng = seededRand(track.def.id.length * 7919 + 13);
  const items = [];
  for (let i = 0; i < track.samples; i += 14) {
    for (const side of [-1, 1]) {
      if (rng() < 0.42) continue;
      const lat = side * (track.roadHalf + 46 + rng() * 190);
      const c = track.center[i], n = track.normals[i];
      items.push({ x: c[0] + n[0] * lat, y: c[1] + n[1] * lat,
                   kind: track.def.theme.decor, size: 0.75 + rng() * 0.8, hue: rng() });
    }
  }
  return items;
}

function drawGround(ctx, cam, theme, w, h) {
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, w, h);
  const cell = 92;
  const x0 = Math.floor((cam.x - w / 2 / cam.zoom) / cell) * cell;
  const y0 = Math.floor((cam.y - h / 2 / cam.zoom) / cell) * cell;
  ctx.fillStyle = theme.groundAlt;
  for (let x = x0; x < cam.x + w / 2 / cam.zoom + cell; x += cell) {
    for (let y = y0; y < cam.y + h / 2 / cam.zoom + cell; y += cell) {
      if (((x / cell) + (y / cell)) % 2 === 0) {
        const sx = (x - cam.x) * cam.zoom + w / 2, sy = (y - cam.y) * cam.zoom + h / 2;
        ctx.fillRect(sx, sy, cell * cam.zoom + 1, cell * cam.zoom + 1);
      }
    }
  }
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
  // finish arch with banner
  for (const side of [-1, 1]) {
    const x = c[0] + n[0] * side * (track.roadHalf + 26), y = c[1] + n[1] * side * (track.roadHalf + 26);
    const sx = (x - cam.x) * cam.zoom + w / 2, sy = (y - cam.y) * cam.zoom + h / 2;
    ctx.fillStyle = "#2b2f42";
    ctx.fillRect(sx - 7 * cam.zoom, sy - 54 * cam.zoom, 14 * cam.zoom, 62 * cam.zoom);
    ctx.fillStyle = track.def.theme.accent;
    ctx.beginPath(); ctx.arc(sx, sy - 58 * cam.zoom, 11 * cam.zoom, 0, TAU); ctx.fill();
  }
  const bx = (c[0] - cam.x) * cam.zoom + w / 2, by = (c[1] - cam.y) * cam.zoom + h / 2;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(t[1], t[0]) + Math.PI / 2);
  ctx.fillStyle = "#20222b";
  ctx.fillRect(-track.roadHalf * cam.zoom, -66 * cam.zoom, track.roadHalf * 2 * cam.zoom, 26 * cam.zoom);
  ctx.fillStyle = "#ffd94d";
  ctx.font = `900 ${Math.round(19 * cam.zoom)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("★ FINISH ★", 0, -52 * cam.zoom);
  ctx.restore();
}

function drawScenery(ctx, scenery, cam, w, h) {
  for (const s of scenery) {
    const sx = (s.x - cam.x) * cam.zoom + w / 2, sy = (s.y - cam.y) * cam.zoom + h / 2;
    if (sx < -70 || sy < -70 || sx > w + 70 || sy > h + 70) continue;
    const z = cam.zoom * s.size;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(sx + 5 * z, sy + 8 * z, 20 * z, 8 * z, 0, 0, TAU); ctx.fill();
    if (s.kind === "tree" || s.kind === "pine") {
      ctx.fillStyle = "#7a4a2b"; ctx.fillRect(sx - 3 * z, sy - 4 * z, 6 * z, 14 * z);
      const greens = s.kind === "pine" ? ["#2c6e4f", "#35835e", "#41996c"] : ["#3f9142", "#4cab4f", "#63c25e"];
      greens.forEach((g, i) => {
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sx + (i - 1) * 9 * z, sy - (14 + i * 7) * z, (19 - i * 4) * z, 0, TAU); ctx.fill();
      });
      if (s.kind === "tree" && s.hue > 0.55) {
        ctx.fillStyle = "#ffb7d5";
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(sx + Math.sin(i * 2.4 + s.hue * 9) * 16 * z, sy - 20 * z + Math.cos(i * 1.7) * 10 * z, 3.4 * z, 0, TAU); ctx.fill(); }
      }
    } else if (s.kind === "crate") {
      ctx.fillStyle = s.hue > 0.5 ? "#b07a45" : "#2e7fa8";
      ctx.fillRect(sx - 17 * z, sy - 17 * z, 34 * z, 34 * z);
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 2.4 * z;
      ctx.strokeRect(sx - 17 * z, sy - 17 * z, 34 * z, 34 * z);
      ctx.beginPath(); ctx.moveTo(sx - 17 * z, sy - 17 * z); ctx.lineTo(sx + 17 * z, sy + 17 * z);
      ctx.moveTo(sx + 17 * z, sy - 17 * z); ctx.lineTo(sx - 17 * z, sy + 17 * z); ctx.stroke();
    } else { // cactus / mesa rock
      if (s.hue > 0.45) {
        ctx.fillStyle = "#3f9e6e";
        ctx.fillRect(sx - 5 * z, sy - 34 * z, 10 * z, 38 * z);
        ctx.fillRect(sx - 16 * z, sy - 24 * z, 8 * z, 16 * z);
        ctx.fillRect(sx + 8 * z, sy - 28 * z, 8 * z, 18 * z);
        ctx.fillStyle = "#ff8fb2"; ctx.beginPath(); ctx.arc(sx, sy - 37 * z, 4 * z, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = "#a06a4a";
        ctx.beginPath(); ctx.moveTo(sx - 24 * z, sy + 8 * z); ctx.lineTo(sx - 12 * z, sy - 22 * z);
        ctx.lineTo(sx + 14 * z, sy - 22 * z); ctx.lineTo(sx + 25 * z, sy + 8 * z); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#37e0c8"; ctx.fillRect(sx - 12 * z, sy - 25 * z, 26 * z, 3.4 * z);
      }
    }
  }
}

export function drawKart(ctx, kart, sx, sy, zoom, time, isPlayer) {
  const z = zoom;
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(3 * z, 7 * z, 25 * z, 13 * z, kart.angle, 0, TAU); ctx.fill();
  ctx.rotate(kart.angle);
  if (kart.boostTime > 0) {
    const flame = (26 + Math.sin(time * 42 + kart.slot) * 9) * z;
    const grad = ctx.createLinearGradient(-20 * z, 0, -20 * z - flame, 0);
    grad.addColorStop(0, "#fff3b0"); grad.addColorStop(0.45, "#ff9f1c"); grad.addColorStop(1, "rgba(230,59,78,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-19 * z, -8 * z); ctx.lineTo(-20 * z - flame, 0); ctx.lineTo(-19 * z, 8 * z); ctx.closePath(); ctx.fill();
  }
  // wheels
  ctx.fillStyle = "#1c1e26";
  for (const [wx, wy] of [[13, -15], [13, 15], [-14, -16], [-14, 16]]) {
    ctx.save(); ctx.translate(wx * z, wy * z);
    if (wx > 0) ctx.rotate(kart.steerVis * 0.45);
    ctx.fillRect(-7 * z, -4.6 * z, 14 * z, 9.2 * z);
    ctx.fillStyle = "#c9cedb"; ctx.fillRect(-2 * z, -2 * z, 4 * z, 4 * z);
    ctx.fillStyle = "#1c1e26"; ctx.restore();
  }
  // body
  const body = kart.starTime > 0 ? `hsl(${(time * 320 + kart.slot * 40) % 360} 90% 60%)` : kart.racer.color;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(24 * z, 0); ctx.quadraticCurveTo(22 * z, -13 * z, 8 * z, -14 * z);
  ctx.lineTo(-16 * z, -14 * z); ctx.quadraticCurveTo(-23 * z, -8 * z, -23 * z, 0);
  ctx.quadraticCurveTo(-23 * z, 8 * z, -16 * z, 14 * z); ctx.lineTo(8 * z, 14 * z);
  ctx.quadraticCurveTo(22 * z, 13 * z, 24 * z, 0); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillRect(2 * z, -3.4 * z, 19 * z, 6.8 * z);           // nose stripe
  ctx.fillStyle = "#23263a";
  ctx.fillRect(-21 * z, -15 * z, 6 * z, 30 * z);              // rear wing
  ctx.fillStyle = kart.racer.suit;
  ctx.beginPath(); ctx.ellipse(-3 * z, 0, 11 * z, 9.5 * z, 0, 0, TAU); ctx.fill(); // seat/suit
  ctx.fillStyle = body;                                        // helmet
  ctx.beginPath(); ctx.arc(-1 * z, 0, 8.6 * z, 0, TAU); ctx.fill();
  ctx.fillStyle = "#20222b";
  ctx.beginPath(); ctx.ellipse(3.4 * z, 0, 4.6 * z, 6.4 * z, 0, 0, TAU); ctx.fill(); // visor
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round(11 * z)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(kart.slot + 1), -14 * z, 0);
  ctx.restore();
  if (kart.shieldTime > 0) {
    ctx.strokeStyle = "rgba(55,224,200,0.9)"; ctx.lineWidth = 3 * z;
    ctx.fillStyle = "rgba(55,224,200,0.14)";
    ctx.beginPath(); ctx.arc(sx, sy, 34 * z, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (isPlayer) {
    ctx.fillStyle = "#ffd94d";
    const bob = Math.sin(time * 5) * 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 40 * z + bob); ctx.lineTo(sx - 9 * z, sy - 54 * z + bob); ctx.lineTo(sx + 9 * z, sy - 54 * z + bob);
    ctx.closePath(); ctx.fill();
  }
  ctx.font = `700 ${Math.max(11, Math.round(13 * z))}px Trebuchet MS, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(16,19,31,0.75)";
  ctx.strokeText(kart.racer.name, sx, sy - 30 * z);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(kart.racer.name, sx, sy - 30 * z);
}

export function drawWorld(ctx, state, w, h) {
  const cam = state.camera, track = state.track, theme = track.def.theme;
  drawGround(ctx, cam, theme, w, h);
  roadPath(ctx, track, cam, w, h, 1.09, "rgba(0,0,0,0.20)");
  drawKerbs(ctx, track, cam, w, h);
  roadPath(ctx, track, cam, w, h, 1, theme.road);
  // dashed center line
  ctx.save();
  ctx.setLineDash([26 * cam.zoom, 30 * cam.zoom]);
  roadPath(ctx, track, cam, w, h, 0.012, theme.line);
  ctx.restore();
  drawStartLine(ctx, track, cam, w, h);
  drawScenery(ctx, state.scenery, cam, w, h);

  const toScreen = (x, y) => [(x - cam.x) * cam.zoom + w / 2, (y - cam.y) * cam.zoom + h / 2];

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
  for (const box of state.boxes) {
    if (!box.active) continue;
    const [sx, sy] = toScreen(box.x, box.y);
    const bob = Math.sin(state.time * 3.4 + box.spin) * 4;
    ctx.save(); ctx.translate(sx, sy + bob * cam.zoom); ctx.rotate(box.spin);
    const s = 17 * cam.zoom;
    ctx.fillStyle = "rgba(255,217,77,0.30)";
    ctx.beginPath(); ctx.arc(0, 0, s * 1.55, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffd94d"; ctx.strokeStyle = "#e63b4e"; ctx.lineWidth = 3 * cam.zoom;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, s); ctx.lineTo(-s, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.rotate(-box.spin);
    ctx.fillStyle = "#20222b";
    ctx.font = `900 ${Math.round(21 * cam.zoom)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 1);
    ctx.restore();
  }
  for (const p of state.projectiles) {
    const [sx, sy] = toScreen(p.x, p.y);
    ctx.fillStyle = "rgba(46,155,230,0.35)";
    ctx.beginPath(); ctx.arc(sx, sy, 24 * cam.zoom, 0, TAU); ctx.fill();
    ctx.fillStyle = "#2e9be6";
    ctx.beginPath(); ctx.arc(sx, sy, 13 * cam.zoom, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(15 * cam.zoom)}px Trebuchet MS, sans-serif`;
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
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) {
    const [sx, sy] = toScreen(kart.x, kart.y);
    if (sx < -80 || sy < -80 || sx > w + 80 || sy > h + 80) continue;
    drawKart(ctx, kart, sx, sy, cam.zoom, state.time, kart === state.karts[0]);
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
  for (const kart of state.karts) {
    ctx.fillStyle = kart.racer.color;
    ctx.strokeStyle = kart === state.karts[0] ? "#ffd94d" : "#ffffff";
    ctx.lineWidth = kart === state.karts[0] ? 3 : 1.6;
    ctx.beginPath(); ctx.arc(px(kart.x), py(kart.y), kart === state.karts[0] ? 6 : 4.6, 0, TAU);
    ctx.fill(); ctx.stroke();
  }
}
