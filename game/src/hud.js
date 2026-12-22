// hud.js — race HUD, title / track-select / results screens.

import { ITEMS } from "./items.js";
import { drawMinimap, drawKart } from "./render.js";

export function fmtTime(sec) {
  if (!isFinite(sec)) return "--:--.-";
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(16,19,31,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 1.6; ctx.stroke();
}

function text(ctx, str, x, y, size, color = "#fff", align = "left", weight = 800) {
  ctx.font = `${weight} ${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(16,19,31,0.55)";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawHud(ctx, state, w, h) {
  const player = state.karts[0];
  // position + lap (top-left)
  panel(ctx, 18, 16, 252, 104);
  text(ctx, `${player.place}`, 44, 52, 52, "#ffd94d", "left", 900);
  text(ctx, `/ ${state.karts.length}`, 92, 60, 24, "#cfd6ea");
  text(ctx, `LAP ${Math.min(player.lap, state.track.def.laps)}/${state.track.def.laps}`, 44, 98, 25, "#ffffff", "left", 900);
  text(ctx, state.track.def.name, 150, 98, 17, "#aeb8d4");
  // race clock (top-center)
  panel(ctx, w / 2 - 104, 16, 208, 52);
  text(ctx, fmtTime(state.raceTime), w / 2, 43, 30, "#ffffff", "center", 900);
  // item slot (top-right)
  panel(ctx, w - 150, 16, 132, 104);
  text(ctx, "ITEM  [Space]", w - 84, 36, 14, "#aeb8d4", "center");
  if (player.itemRoll > 0) {
    const ids = Object.keys(ITEMS);
    const id = ids[Math.floor(state.time * 14) % ids.length];
    text(ctx, ITEMS[id].icon, w - 84, 76, 42, ITEMS[id].color, "center", 900);
  } else if (player.item) {
    text(ctx, ITEMS[player.item].icon, w - 84, 70, 44, ITEMS[player.item].color, "center", 900);
    text(ctx, ITEMS[player.item].name, w - 84, 104, 14.5, "#ffffff", "center");
  } else {
    text(ctx, "—", w - 84, 76, 36, "#5a6280", "center", 900);
  }
  // speedometer (bottom-right)
  const kmh = Math.round(Math.abs(player.speed) * 0.36);
  panel(ctx, w - 196, h - 96, 178, 78);
  text(ctx, `${kmh}`, w - 150, h - 60, 44, player.boostTime > 0 ? "#37e0c8" : "#ffffff", "right", 900);
  text(ctx, "km/h", w - 92, h - 50, 18, "#aeb8d4");
  if (player.driftCharge > 0.1) {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath(); ctx.roundRect(w - 182, h - 30, 150, 9, 5); ctx.fill();
    ctx.fillStyle = player.driftCharge > 1.15 ? "#ff9f1c" : "#37e0c8";
    ctx.beginPath(); ctx.roundRect(w - 182, h - 30, 150 * Math.min(1, player.driftCharge / 1.6), 9, 5); ctx.fill();
  }
  // live standings (left)
  panel(ctx, 18, 134, 196, 26 + state.karts.length * 27, 0.5);
  const order = [...state.karts].sort((a, b) => a.place - b.place);
  order.forEach((kart, i) => {
    const y = 152 + i * 27;
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath(); ctx.arc(40, y, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}`, 56, y, 16.5, kart === player ? "#ffd94d" : "#e8ecf8");
    if (kart.finished) text(ctx, "🏁", 196, y, 15, "#fff", "right");
  });
  drawMinimap(ctx, state, 26, h - 196, 168);
  if (player.wrongWay && state.phase === "race") {
    text(ctx, "⚠ WRONG WAY!", w / 2, 120, 40, "#ff5d73", "center", 900);
  }
  if (state.banner && state.time < state.bannerUntil) {
    const scale = Math.min(1.3, 1 + Math.max(0, state.bannerUntil - state.time - 0.85) * 1.4);
    text(ctx, state.banner, w / 2, h * 0.30, Math.round(58 * scale), "#ffd94d", "center", 900);
  }
  text(ctx, "↑ drive · ←→ steer · Shift drift · Space item · P pause · M mute", w / 2, h - 16, 15, "rgba(255,255,255,0.85)", "center", 600);
}

export function drawTitle(ctx, state, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#2b3a6e"); g.addColorStop(0.55, "#7fb2e5"); g.addColorStop(1, "#79b657");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // sun + hills + petals
  ctx.fillStyle = "#ffd94d"; ctx.beginPath(); ctx.arc(w - 190, 130, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (const [cx, cy, s] of [[220, 110, 1], [520, 76, 0.8], [900, 150, 1.1]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 8 * s, 54 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#5da24a";
  ctx.beginPath(); ctx.ellipse(180, h + 60, 520, 210, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6cab4e";
  ctx.beginPath(); ctx.ellipse(w - 140, h + 80, 560, 230, 0, Math.PI, Math.PI * 2); ctx.fill();
  // road ribbon
  ctx.strokeStyle = "#4c4f57"; ctx.lineWidth = 118; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-40, h - 92);
  ctx.bezierCurveTo(w * 0.3, h - 210, w * 0.62, h - 10, w + 40, h - 150); ctx.stroke();
  ctx.strokeStyle = "#f5f2e8"; ctx.lineWidth = 5; ctx.setLineDash([30, 26]);
  ctx.beginPath(); ctx.moveTo(-40, h - 92);
  ctx.bezierCurveTo(w * 0.3, h - 210, w * 0.62, h - 10, w + 40, h - 150); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 46; i++) {
    const px = (i * 173 + Math.sin(state.time * 0.7 + i) * 26) % w;
    const py = (i * 97 + state.time * 26) % h;
    ctx.fillStyle = "rgba(255,183,213,0.85)";
    ctx.beginPath(); ctx.ellipse(px, py, 6, 3.6, i, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, "PETALDRIFT", w / 2, 168, 96, "#ffffff", "center", 900);
  text(ctx, "GRAND PRIX", w / 2, 248, 64, "#ffd94d", "center", 900);
  text(ctx, "4 tracks · 8 racers · 6 items · drift boosts · cup championship", w / 2, 306, 24, "#eaf2ff", "center", 700);
  // hero karts
  const demo = state.karts.slice(0, 4);
  demo.forEach((kart, i) => {
    const x = w / 2 - 270 + i * 180, y = h - 118 + Math.sin(state.time * 6 + i * 1.7) * 4;
    drawKart(ctx, { ...kart, angle: -0.12 + Math.sin(state.time * 2 + i) * 0.05, boostTime: i === 0 ? 1 : 0, shieldTime: 0, steerVis: 0.3 },
             x, y, 1.9, state.time, i === 0);
  });
  const pulse = 1 + Math.sin(state.time * 4) * 0.03;
  ctx.save(); ctx.translate(w / 2, 392); ctx.scale(pulse, pulse);
  ctx.fillStyle = "#e63b4e"; ctx.beginPath(); ctx.roundRect(-210, -36, 420, 72, 36); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, "▶  START CUP  (Enter)", 0, 2, 31, "#ffffff", "center", 900);
  ctx.restore();
  text(ctx, "↑/W drive · ←→/AD steer · ↓/S brake · Shift drift · Space item · click works too", w / 2, 462, 19, "#22304f", "center", 700);
  if (state.bestCup) text(ctx, `Best cup points: ${state.bestCup}`, w / 2, 498, 18, "#22304f", "center", 700);
}

export function drawTrackSelect(ctx, state, w, h, tracks) {
  ctx.fillStyle = "#1b2138"; ctx.fillRect(0, 0, w, h);
  text(ctx, state.cupMode ? `CUP RACE ${state.cupRace + 1} OF 4` : "CHOOSE YOUR TRACK", w / 2, 74, 46, "#ffd94d", "center", 900);
  text(ctx, "← → pick · Enter race · 3 laps · 8 racers · items on", w / 2, 118, 20, "#aeb8d4", "center", 600);
  tracks.forEach((def, i) => {
    const x = 70 + i * 300, y = 168, cw = 272, ch = 430;
    const sel = i === state.selectedTrack;
    ctx.fillStyle = sel ? "#2c3560" : "#232a4a";
    ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 20); ctx.fill();
    ctx.strokeStyle = sel ? "#ffd94d" : "rgba(255,255,255,0.18)";
    ctx.lineWidth = sel ? 5 : 2; ctx.stroke();
    // mini track outline
    const pts = def.points;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const p of pts) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    const sc = 200 / Math.max(maxX - minX, maxY - minY);
    ctx.fillStyle = def.theme.ground;
    ctx.beginPath(); ctx.roundRect(x + 16, y + 16, cw - 32, 236, 14); ctx.fill();
    ctx.beginPath();
    pts.forEach((p, j) => {
      const px = x + cw / 2 + (p[0] - (minX + maxX) / 2) * sc;
      const py = y + 134 + (p[1] - (minY + maxY) / 2) * sc;
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.lineJoin = "round";
    ctx.lineWidth = 17; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    ctx.lineWidth = 12; ctx.strokeStyle = def.theme.road; ctx.stroke();
    text(ctx, def.name, x + cw / 2, y + 292, 27, "#ffffff", "center", 900);
    text(ctx, def.sub, x + cw / 2, y + 326, 15.5, "#aeb8d4", "center", 600);
    text(ctx, `${def.laps} laps · ${def.itemRows.length * 3} item boxes${def.shortcut ? " · shortcut!" : ""}`,
         x + cw / 2, y + 360, 16, def.theme.accent, "center", 700);
    if (sel) text(ctx, "▶ ENTER TO RACE", x + cw / 2, y + 400, 18, "#ffd94d", "center", 900);
  });
  if (state.cupMode && state.cupPoints.some((p) => p > 0)) {
    const order = state.karts.map((k, i) => [k.racer.name, state.cupPoints[i], k.racer.color])
      .sort((a, b) => b[1] - a[1]);
    text(ctx, "Cup standings:  " + order.map(([n, p]) => `${n} ${p}`).join("   ·   "), w / 2, h - 62, 19, "#e8ecf8", "center", 700);
  }
}

const POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export function drawResults(ctx, state, w, h) {
  ctx.fillStyle = "rgba(16,19,31,0.72)"; ctx.fillRect(0, 0, w, h);
  const order = [...state.karts].sort((a, b) => a.place - b.place);
  const player = state.karts[0];
  text(ctx, player.place === 1 ? "🏆 YOU WIN!" : `FINISHED ${player.place}${["st","nd","rd"][player.place - 1] || "th"}`,
       w / 2, 92, 58, "#ffd94d", "center", 900);
  text(ctx, `${state.track.def.name} · ${fmtTime(player.finishTime || state.raceTime)} · best lap ${fmtTime(state.bestLap)}`,
       w / 2, 142, 22, "#cfd6ea", "center", 700);
  // podium
  const podium = [order[1], order[0], order[2]].filter(Boolean);
  const heights = [86, 128, 64], xs = [w / 2 - 190, w / 2, w / 2 + 190];
  podium.forEach((kart, i) => {
    const baseY = 430, ph = heights[i];
    ctx.fillStyle = ["#c0c6d4", "#ffd94d", "#e09a5a"][i];
    ctx.beginPath(); ctx.roundRect(xs[i] - 78, baseY - ph, 156, ph, 10); ctx.fill();
    text(ctx, ["2", "1", "3"][i], xs[i], baseY - ph / 2, 44, "#20222b", "center", 900);
    drawKart(ctx, { ...kart, angle: -Math.PI / 2, boostTime: 0, shieldTime: 0, steerVis: 0 },
             xs[i], baseY - ph - 44, 1.55, state.time, kart === player);
  });
  panel(ctx, w / 2 - 330, 452, 660, 252, 0.78);
  order.forEach((kart, i) => {
    const y = 484 + i * 27;
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath(); ctx.arc(w / 2 - 286, y, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}`, w / 2 - 264, y, 19, kart === player ? "#ffd94d" : "#e8ecf8");
    text(ctx, kart.finished ? fmtTime(kart.finishTime) : "DNF", w / 2 + 120, y, 18, "#aeb8d4", "right");
    text(ctx, `+${POINTS[i]} pts`, w / 2 + 286, y, 18, "#37e0c8", "right", 900);
  });
  text(ctx, state.cupRace < 3 ? "Enter — next cup race" : "Enter — cup results & title",
       w / 2, h - 44, 23, "#ffffff", "center", 900);
}

export function drawCupFinal(ctx, state, w, h) {
  ctx.fillStyle = "#1b2138"; ctx.fillRect(0, 0, w, h);
  const order = state.karts.map((k, i) => ({ kart: k, pts: state.cupPoints[i] }))
    .sort((a, b) => b.pts - a.pts);
  const champ = order[0];
  text(ctx, "🏆 PETALDRIFT CUP CHAMPION", w / 2, 110, 46, "#ffd94d", "center", 900);
  drawKart(ctx, { ...champ.kart, angle: -Math.PI / 2, boostTime: 1, shieldTime: 0, steerVis: 0.4 },
           w / 2, 262, 2.6, state.time, champ.kart === state.karts[0]);
  text(ctx, champ.kart.racer.name, w / 2, 356, 44, "#ffffff", "center", 900);
  panel(ctx, w / 2 - 300, 398, 600, 252, 0.7);
  order.forEach(({ kart, pts }, i) => {
    const y = 430 + i * 27;
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath(); ctx.arc(w / 2 - 256, y, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}`, w / 2 - 234, y, 19, kart === state.karts[0] ? "#ffd94d" : "#e8ecf8");
    text(ctx, `${pts} pts`, w / 2 + 256, y, 19, "#37e0c8", "right", 900);
  });
  text(ctx, "Enter — back to title", w / 2, h - 52, 23, "#ffffff", "center", 900);
}
