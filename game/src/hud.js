// hud.js — race HUD, title / track-select / results screens.

import { ITEMS } from "./items.js";
import { POINTS, CC_CLASSES } from "./racers.js";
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

function text(ctx, str, x, y, size, color = "#fff", align = "left", weight = 800, stroke = true) {
  ctx.font = `${weight} ${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  if (stroke) {
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(16,19,31,0.55)";
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawHud(ctx, state, w, h) {
  const player = state.karts[0];
  const cc = CC_CLASSES[state.ccIndex || 1];
  // position + lap + best lap (top-left)
  const tt = state.mode === "timetrial";
  panel(ctx, 18, 16, 264, 118);
  if (tt) {
    text(ctx, "⏱ TT", 42, 50, 38, "#37e0c8", "left", 900);
    text(ctx, "TIME TRIAL", 152, 58, 17, "#cfd6ea", "left", 900);
  } else {
    text(ctx, `${player.place}`, 42, 50, 52, "#ffd94d", "left", 900);
    text(ctx, `/ ${state.karts.length}`, 96, 58, 24, "#cfd6ea");
  }
  if (player.placeTimer > 0 && player.placeDelta !== 0) {
    const up = player.placeDelta > 0;
    text(ctx, `${up ? "▲" : "▼"} ${Math.abs(player.placeDelta)}`, 168, 52, 24,
         up ? "#37c978" : "#ff5d73", "left", 900);
  }
  text(ctx, `LAP ${Math.min(player.lap, state.track.def.laps)}/${state.track.def.laps}`, 42, 96, 25, "#ffffff", "left", 900);
  text(ctx, state.track.def.name, 146, 90, 16.5, "#aeb8d4");
  text(ctx, tt ? `LAP ${fmtTime(Math.max(0, state.raceTime - state.lapStart))}`
               : `BEST ${fmtTime(state.bestLap)}`, 146, 112, 15, "#37e0c8", "left", 700);
  // race clock + engine class (top-center)
  panel(ctx, w / 2 - 138, 16, 276, 52);
  text(ctx, fmtTime(state.raceTime), w / 2 - 34, 43, 30, "#ffffff", "center", 900);
  ctx.fillStyle = "#e63b4e";
  ctx.beginPath(); ctx.roundRect(w / 2 + 44, 27, 82, 30, 15); ctx.fill();
  text(ctx, `${cc.cc}cc`, w / 2 + 85, 43, 19, "#ffffff", "center", 900);
  // item slot with roulette ring (top-right)
  panel(ctx, w - 158, 16, 140, 132);
  text(ctx, "ITEM  [Space]", w - 88, 34, 14, "#aeb8d4", "center");
  const ids = Object.keys(ITEMS);
  const ringCx = w - 88, ringCy = 82;
  ids.forEach((id, i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / ids.length;
    const rx = ringCx + Math.cos(a) * 37, ry = ringCy + Math.sin(a) * 37;
    const rolling = player.itemRoll > 0 &&
      ids[Math.floor(state.time * 14) % ids.length] === id;
    const held = player.item === id;
    ctx.fillStyle = rolling || held ? ITEMS[id].color : "rgba(255,255,255,0.38)";
    ctx.beginPath(); ctx.arc(rx, ry, rolling || held ? 8 : 6, 0, Math.PI * 2); ctx.fill();
  });
  if (player.itemRoll > 0) {
    const id = ids[Math.floor(state.time * 14) % ids.length];
    text(ctx, ITEMS[id].icon, ringCx, ringCy + 2, 40, ITEMS[id].color, "center", 900);
  } else if (player.item) {
    text(ctx, ITEMS[player.item].icon, ringCx, ringCy + 2, 42, ITEMS[player.item].color, "center", 900);
    text(ctx, ITEMS[player.item].name, ringCx, 134, 14.5, "#ffffff", "center");
  } else if (player.goldenTime > 0) {
    text(ctx, "🍄", ringCx, ringCy + 2, 42, "#ffb300", "center", 900);
    text(ctx, `Golden ${player.goldenTime.toFixed(1)}s`, ringCx, 134, 14.5, "#ffd94d", "center");
  } else if (player.petals > 0) {
    text(ctx, "✿", ringCx, ringCy + 2, 40, "#ff7d9c", "center", 900);
    text(ctx, `Petals ×${player.petals}`, ringCx, 134, 14.5, "#ffffff", "center");
  } else {
    text(ctx, "—", ringCx, ringCy + 2, 34, "#5a6280", "center", 900);
  }
  // speedometer (bottom-right)
  const kmh = Math.round(Math.abs(player.speed) * 0.36);
  panel(ctx, w - 196, h - 104, 178, 86);
  text(ctx, `${kmh}`, w - 104, h - 68, 42, player.boostTime > 0 || player.goldenTime > 0 ? "#37e0c8" : "#ffffff", "right", 900);
  text(ctx, "km/h", w - 88, h - 58, 17, "#aeb8d4");
  text(ctx, "DRIFT", w - 182, h - 36, 11, "#aeb8d4", "left", 700);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath(); ctx.roundRect(w - 140, h - 40, 108, 9, 5); ctx.fill();
  if (player.driftCharge > 0.05) {
    ctx.fillStyle = player.driftCharge > 1.15 ? "#ff9f1c" : "#37e0c8";
    ctx.beginPath();
    ctx.roundRect(w - 140, h - 40, 108 * Math.min(1, player.driftCharge / 1.6), 9, 5);
    ctx.fill();
  }
  // live standings with gaps + position arrows (left); TT shows lap splits
  const order = [...state.karts].sort((a, b) => a.place - b.place);
  const leader = order[0];
  if (tt) {
    panel(ctx, 18, 146, 256, 216, 0.55);
    text(ctx, "⏱ LAP TIMES", 34, 168, 15, "#37e0c8", "left", 900);
    for (let i = 0; i < state.track.def.laps; i++) {
      const y = 200 + i * 32, t = (state.lapTimes || [])[i];
      text(ctx, `LAP ${i + 1}`, 34, y, 17, "#aeb8d4", "left", 800);
      text(ctx, t ? fmtTime(t) : (player.lap === i + 1 ? fmtTime(Math.max(0, state.raceTime - state.lapStart)) : "--:--.-"),
           258, y, 18, t && t === state.bestLap ? "#ffd94d" : "#ffffff", "right", 900);
    }
    text(ctx, "BEST LAP", 34, 302, 15, "#aeb8d4", "left", 800);
    text(ctx, fmtTime(state.bestLap), 258, 302, 18, "#37e0c8", "right", 900);
    text(ctx, state.ghostKart && state.ghostKart.active
      ? `👻 ghost of your best lap` : "Beat a lap to spawn your ghost",
      34, 336, 14.5, "#bfe9ff", "left", 700);
  } else {
  panel(ctx, 18, 146, 256, 34 + order.length * 21, 0.5);
  text(ctx, "STANDINGS", 34, 163, 13, "#aeb8d4", "left", 900);
  text(ctx, "GAP", 258, 163, 13, "#aeb8d4", "right", 900);
  order.forEach((kart, i) => {
    const y = 185 + i * 21;
    if (kart === player) {
      ctx.fillStyle = "rgba(255,217,77,0.16)";
      ctx.beginPath(); ctx.roundRect(24, y - 11, 244, 22, 7); ctx.fill();
    }
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath(); ctx.arc(40, y, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}`, 56, y, 16.5, kart === player ? "#ffd94d" : "#e8ecf8");
    if (kart.placeTimer > 0 && kart.placeDelta !== 0) {
      const up = kart.placeDelta > 0;
      text(ctx, up ? "▲" : "▼", 168, y, 14, up ? "#37c978" : "#ff5d73", "center", 900);
    }
    if (kart.finished) text(ctx, "🏁", 258, y, 15, "#fff", "right");
    else if (i === 0) text(ctx, "LEADER", 258, y, 12.5, "#ffd94d", "right", 900);
    else {
      const gapSec = Math.max(0, (leader.totalProgress - kart.totalProgress) * state.track.length / 470);
      text(ctx, `+${gapSec.toFixed(1)}s`, 258, y, 14.5, "#cfd6ea", "right", 700);
    }
  });
  }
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
  text(ctx, "PETALDRIFT", w / 2, 158, 96, "#ffffff", "center", 900);
  text(ctx, "GRAND PRIX", w / 2, 238, 64, "#ffd94d", "center", 900);
  text(ctx, "8 tracks · 16 racers · 10 items · 50/100/150cc · cup + time trial", w / 2, 296, 25, "#eaf2ff", "center", 700);
  const demo = state.karts.slice(0, 8);
  demo.forEach((kart, i) => {
    const x = w / 2 - 490 + i * 140, y = h - 118 + Math.sin(state.time * 6 + i * 1.7) * 4;
    drawKart(ctx, { ...kart, angle: -0.12 + Math.sin(state.time * 2 + i) * 0.05, boostTime: i === 0 ? 1 : 0, shieldTime: 0, steerVis: 0.3 },
             x, y, 1.65, state.time, i === 0);
  });
  const pulse = 1 + Math.sin(state.time * 4) * 0.03;
  ctx.save(); ctx.translate(w / 2 - 228, 382); ctx.scale(pulse, pulse);
  ctx.fillStyle = "#e63b4e"; ctx.beginPath(); ctx.roundRect(-210, -36, 420, 72, 36); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, "🏆 CUP  (Enter)", 0, 2, 31, "#ffffff", "center", 900);
  ctx.restore();
  ctx.save(); ctx.translate(w / 2 + 228, 382);
  ctx.fillStyle = "#1e7a6e"; ctx.beginPath(); ctx.roundRect(-210, -36, 420, 72, 36); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, "⏱ TIME TRIAL  (T)", 0, 2, 31, "#ffffff", "center", 900);
  ctx.restore();
  text(ctx, "↑/W drive · ←→/AD steer · ↓/S brake · Shift drift · Space item · click works too", w / 2, 452, 19, "#22304f", "center", 700, false);
  if (state.bestCup) text(ctx, `Best cup points: ${state.bestCup}`, w / 2, 488, 18, "#22304f", "center", 700, false);
}

// Shared select-screen geometry so mouse hit-testing matches the drawing.
export const SELECT = {
  cardX: [24, 332, 640, 948], cardY: [206, 398], cardW: 308, cardH: 180,
  modeY: 100, modeW: 252, modeH: 40, modeGap: 18,
  ccY: 152, ccW: 168, ccH: 40, ccGap: 18,
};
export function selectHit(x, y, w) {
  const modeTotal = SELECT.modeW * 2 + SELECT.modeGap;
  const modeX0 = w / 2 - modeTotal / 2;
  if (y >= SELECT.modeY && y <= SELECT.modeY + SELECT.modeH) {
    for (let i = 0; i < 2; i++) {
      const px = modeX0 + i * (SELECT.modeW + SELECT.modeGap);
      if (x >= px && x <= px + SELECT.modeW) return { type: "mode", index: i };
    }
  }
  const ccTotal = SELECT.ccW * 3 + SELECT.ccGap * 2;
  const ccX0 = w / 2 - ccTotal / 2;
  if (y >= SELECT.ccY && y <= SELECT.ccY + SELECT.ccH) {
    for (let i = 0; i < 3; i++) {
      const px = ccX0 + i * (SELECT.ccW + SELECT.ccGap);
      if (x >= px && x <= px + SELECT.ccW) return { type: "cc", index: i };
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = SELECT.cardX[col], cy = SELECT.cardY[row];
      if (x >= cx && x <= cx + SELECT.cardW && y >= cy && y <= cy + SELECT.cardH) {
        return { type: "track", index: row * 4 + col };
      }
    }
  }
  return null;
}

function wrapText(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.font = `600 ${size}px Trebuchet MS, sans-serif`;
  const words = str.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, "left", 600));
  return Math.min(2, lines.length);
}

export function drawTrackSelect(ctx, state, w, h, tracks) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#232a4a"); bg.addColorStop(1, "#141830");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const tt = state.mode === "timetrial";
  text(ctx, tt ? "⏱ TIME TRIAL — BEAT YOUR GHOST"
       : state.cupMode ? `CUP RACE ${state.cupRace + 1} OF ${tracks.length}` : "CHOOSE YOUR TRACK",
       w / 2, 46, 42, "#ffd94d", "center", 900);
  text(ctx, tt ? "Solo 3 laps · ghost of your best lap · Tab mode · ←→ track · ↑↓ cc · Enter go"
               : "← → pick track · ↑ ↓ engine class · Tab mode · Enter race · 3 laps · 16 racers · 10 items",
       w / 2, 82, 19, "#aeb8d4", "center", 600);
  // mode pills
  const modeTotal = SELECT.modeW * 2 + SELECT.modeGap;
  const modeX0 = w / 2 - modeTotal / 2;
  [["cup", "🏆 CUP CHAMPIONSHIP"], ["timetrial", "⏱ TIME TRIAL"]].forEach(([id, label], i) => {
    const x = modeX0 + i * (SELECT.modeW + SELECT.modeGap), y = SELECT.modeY;
    const sel = (state.mode || "cup") === id;
    ctx.fillStyle = sel ? (id === "cup" ? "#e63b4e" : "#1e7a6e") : "#2c3560";
    ctx.beginPath(); ctx.roundRect(x, y, SELECT.modeW, SELECT.modeH, 20); ctx.fill();
    ctx.strokeStyle = sel ? "#ffd94d" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = sel ? 3.4 : 1.8; ctx.stroke();
    text(ctx, label, x + SELECT.modeW / 2, y + SELECT.modeH / 2 + 1, 18, "#ffffff", "center", 900);
  });
  // engine class pills
  const ccTotal = SELECT.ccW * 3 + SELECT.ccGap * 2;
  const ccX0 = w / 2 - ccTotal / 2;
  CC_CLASSES.forEach((cc, i) => {
    const x = ccX0 + i * (SELECT.ccW + SELECT.ccGap), y = SELECT.ccY;
    const sel = i === (state.ccIndex || 1);
    ctx.fillStyle = sel ? "#e63b4e" : "#2c3560";
    ctx.beginPath(); ctx.roundRect(x, y, SELECT.ccW, SELECT.ccH, 20); ctx.fill();
    ctx.strokeStyle = sel ? "#ffd94d" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = sel ? 3.4 : 1.8; ctx.stroke();
    text(ctx, `${cc.cc}cc · ${cc.blurb}`, x + SELECT.ccW / 2, y + SELECT.ccH / 2 + 1,
         19, "#ffffff", "center", 900);
  });
  tracks.forEach((def, i) => {
    const x = SELECT.cardX[i % 4], y = SELECT.cardY[Math.floor(i / 4)];
    const cw = SELECT.cardW, ch = SELECT.cardH;
    const sel = i === state.selectedTrack;
    ctx.fillStyle = sel ? "#2e3870" : "#232a4a";
    ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 18); ctx.fill();
    ctx.strokeStyle = sel ? "#ffd94d" : "rgba(255,255,255,0.18)";
    ctx.lineWidth = sel ? 5 : 2; ctx.stroke();
    // mini track outline
    const pts = def.points;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const p of pts) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    }
    const sc = 104 / Math.max(maxX - minX, maxY - minY);
    ctx.fillStyle = def.theme.ground;
    ctx.beginPath(); ctx.roundRect(x + 12, y + 14, 118, ch - 28, 13); ctx.fill();
    ctx.beginPath();
    pts.forEach((p, j) => {
      const px = x + 71 + (p[0] - (minX + maxX) / 2) * sc;
      const py = y + ch / 2 + (p[1] - (minY + maxY) / 2) * sc;
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.lineJoin = "round";
    ctx.lineWidth = 15; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    ctx.lineWidth = 10.5; ctx.strokeStyle = def.theme.road; ctx.stroke();
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath();
    ctx.arc(x + 71 + (pts[0][0] - (minX + maxX) / 2) * sc,
            y + ch / 2 + (pts[0][1] - (minY + maxY) / 2) * sc, 4.6, 0, Math.PI * 2);
    ctx.fill();
    const tx = x + 142;
    let titleSize = 23;
    ctx.font = `900 ${titleSize}px Trebuchet MS, sans-serif`;
    while (ctx.measureText(`${i + 1}. ${def.name}`).width > cw - 154 && titleSize > 15) {
      titleSize -= 1;
      ctx.font = `900 ${titleSize}px Trebuchet MS, sans-serif`;
    }
    text(ctx, `${i + 1}. ${def.name}`, tx, y + 32, titleSize, "#ffffff", "left", 900);
    wrapText(ctx, def.sub, tx, y + 60, cw - 156, 14.5, "#aeb8d4", 19);
    text(ctx, `${def.laps} laps · ${def.itemRows.length * 3} item boxes`,
         tx, y + 104, 15.5, "#e8ecf8", "left", 700);
    const tag = [def.shortcut ? "shortcut!" : null,
                 def.id === "snowcap" || def.id === "aurora" ? "ice patches!"
                 : def.id === "volcano" ? "lava cracks!"
                 : def.id === "sakura" ? "petal carpets!"
                 : def.id === "coral" ? "wet sand!" : null].filter(Boolean).join(" · ")
                || "clean racing line";
    let tagSize = 15.5;
    ctx.font = `700 ${tagSize}px Trebuchet MS, sans-serif`;
    while (ctx.measureText(tag).width > cw - 156 && tagSize > 11) {
      tagSize -= 0.5;
      ctx.font = `700 ${tagSize}px Trebuchet MS, sans-serif`;
    }
    text(ctx, tag, tx, y + 126, tagSize, def.theme.accent, "left", 700);
    if (sel) {
      ctx.fillStyle = "#ffd94d";
      ctx.beginPath(); ctx.roundRect(tx, y + ch - 38, 168, 28, 14); ctx.fill();
      text(ctx, "▶ ENTER TO RACE", tx + 84, y + ch - 23, 15, "#20222b", "center", 900, false);
    }
  });
  if (tt) {
    panel(ctx, 24, 592, w - 48, 96, 0.55);
    text(ctx, "⏱ HOW TIME TRIAL WORKS", 48, 618, 16, "#37e0c8", "left", 900);
    text(ctx, "Race 3 laps alone against the clock. Finish a lap and a translucent ghost of your best lap",
         48, 646, 17, "#e8ecf8", "left", 600);
    text(ctx, "appears to chase. You start with a Golden Mushroom; boost pads still work. Personal bests save per track.",
         48, 670, 17, "#e8ecf8", "left", 600);
  } else if (state.cupMode && state.cupPoints.some((p) => p > 0)) {
    const order = state.karts.map((k, i) => ({ name: k.racer.name, pts: state.cupPoints[i], color: k.racer.color }))
      .sort((a, b) => b.pts - a.pts);
    panel(ctx, 24, 592, w - 48, 104, 0.55);
    text(ctx, "CUP STANDINGS", 48, 614, 15, "#ffd94d", "left", 900);
    // two rows of eight, compact chips
    order.forEach((e, i) => {
      const col = i % 8, row = Math.floor(i / 8);
      const x = 48 + col * 148, y = 642 + row * 30;
      ctx.fillStyle = e.color;
      ctx.beginPath(); ctx.arc(x + 8, y, 8, 0, Math.PI * 2); ctx.fill();
      text(ctx, `${i + 1}. ${e.name} ${e.pts}`, x + 24, y, 16.5,
           e.name === "You" ? "#ffd94d" : "#e8ecf8", "left", 700);
    });
  }
  text(ctx, tt ? "Chase your ghost — every tenth counts"
               : "Win the cup: points for every place, champion after all 8 tracks",
       w / 2, h - 34, 17, "#8a93b8", "center", 600);
}

export function drawResults(ctx, state, w, h) {
  ctx.fillStyle = "rgba(16,19,31,0.74)"; ctx.fillRect(0, 0, w, h);
  const order = [...state.karts].sort((a, b) => a.place - b.place);
  const player = state.karts[0];
  if (state.mode === "timetrial") {
    text(ctx, "⏱ TIME TRIAL COMPLETE", w / 2, 96, 52, "#37e0c8", "center", 900);
    text(ctx, `${state.track.def.name} · ${CC_CLASSES[state.ccIndex || 1].cc}cc`, w / 2, 148, 23, "#cfd6ea", "center", 700);
    drawKart(ctx, { ...player, angle: -Math.PI / 2, boostTime: 1, goldenTime: 2, shieldTime: 0, steerVis: 0.3, petals: 0, thunderTime: 0, frozenTime: 0 },
             w / 2, 248, 2.1, state.time, true);
    panel(ctx, w / 2 - 330, 322, 660, 252, 0.82);
    const rows = (state.lapTimes || []).map((t, i) => [`LAP ${i + 1}`, fmtTime(t), t === state.bestLap]);
    rows.push(["BEST LAP", fmtTime(state.bestLap), true]);
    rows.push(["TOTAL 3 LAPS", fmtTime(player.finishTime || state.raceTime), false]);
    if (state.ttBest) rows.push(["PERSONAL BEST", fmtTime(state.ttBest), false]);
    rows.forEach(([label, value, hot], i) => {
      const y = 362 + i * 40;
      text(ctx, label, w / 2 - 280, y, 22, hot ? "#ffd94d" : "#aeb8d4", "left", 900);
      text(ctx, value, w / 2 + 280, y, 26, hot ? "#ffd94d" : "#ffffff", "right", 900);
    });
    if (state.ttNewBest) text(ctx, "★ NEW PERSONAL BEST! ★", w / 2, 606, 30, "#ffd94d", "center", 900);
    text(ctx, "Enter — pick another track · Esc — title", w / 2, h - 64, 23, "#ffffff", "center", 900);
    return;
  }
  text(ctx, player.place === 1 ? "🏆 YOU WIN!" : `FINISHED ${player.place}${["st", "nd", "rd"][player.place - 1] || "th"}`,
       w / 2, 76, 54, "#ffd94d", "center", 900);
  text(ctx, `${state.track.def.name} · ${CC_CLASSES[state.ccIndex || 1].cc}cc · ${fmtTime(player.finishTime || state.raceTime)} · best lap ${fmtTime(state.bestLap)}`,
       w / 2, 122, 21, "#cfd6ea", "center", 700);
  const podium = [order[1], order[0], order[2]].filter(Boolean);
  const heights = [80, 120, 58], xs = [w / 2 - 190, w / 2, w / 2 + 190];
  podium.forEach((kart, i) => {
    const baseY = 404, ph = heights[i];
    ctx.fillStyle = ["#c0c6d4", "#ffd94d", "#e09a5a"][i];
    ctx.beginPath(); ctx.roundRect(xs[i] - 78, baseY - ph, 156, ph, 10); ctx.fill();
    text(ctx, ["2", "1", "3"][i], xs[i], baseY - ph / 2, 42, "#20222b", "center", 900);
    drawKart(ctx, { ...kart, angle: -Math.PI / 2, boostTime: 0, shieldTime: 0, steerVis: 0, petals: 0, thunderTime: 0 },
             xs[i], baseY - ph - 46, 1.5, state.time, kart === player);
  });
  panel(ctx, w / 2 - 400, 420, 800, 244, 0.8);
  order.forEach((kart, i) => {
    const col = Math.floor(i / 8), row = i % 8;
    const x = w / 2 - 368 + col * 400, y = 446 + row * 28;
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath(); ctx.arc(x + 10, y, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}`, x + 30, y, 19, kart === player ? "#ffd94d" : "#e8ecf8");
    text(ctx, kart.finished ? fmtTime(kart.finishTime) : "DNF", x + 252, y, 17.5, "#aeb8d4", "right");
    text(ctx, `+${POINTS[i]} pts`, x + 356, y, 17.5, "#37e0c8", "right", 900);
  });
  text(ctx, state.cupRace < 7 ? "Enter — next cup race" : "Enter — cup results & title",
       w / 2, h - 52, 23, "#ffffff", "center", 900);
}

export function drawCupFinal(ctx, state, w, h) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#2b3a6e"); bg.addColorStop(1, "#141830");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const order = state.karts.map((k, i) => ({ kart: k, pts: state.cupPoints[i] }))
    .sort((a, b) => b.pts - a.pts);
  const champ = order[0];
  text(ctx, "🏆 PETALDRIFT CUP CHAMPION", w / 2, 92, 46, "#ffd94d", "center", 900);
  drawKart(ctx, { ...champ.kart, angle: -Math.PI / 2, boostTime: 1, shieldTime: 0, steerVis: 0.4, petals: 3, thunderTime: 0 },
           w / 2, 226, 2.4, state.time, champ.kart === state.karts[0]);
  text(ctx, champ.kart.racer.name, w / 2, 318, 42, "#ffffff", "center", 900);
  panel(ctx, w / 2 - 400, 348, 800, 244, 0.72);
  order.forEach(({ kart, pts }, i) => {
    const col = Math.floor(i / 8), row = i % 8;
    const x = w / 2 - 368 + col * 400, y = 374 + row * 28;
    ctx.fillStyle = kart.racer.color;
    ctx.beginPath(); ctx.arc(x + 10, y, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}`, x + 30, y, 19, kart === state.karts[0] ? "#ffd94d" : "#e8ecf8");
    text(ctx, `${pts} pts`, x + 356, y, 18, "#37e0c8", "right", 900);
  });
  text(ctx, "Enter — back to title", w / 2, h - 64, 23, "#ffffff", "center", 900);
}
