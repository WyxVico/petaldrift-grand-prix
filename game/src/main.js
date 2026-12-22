// main.js — Petaldrift Grand Prix: game states, race loop, input, camera.
// 6 tracks · 12 racers · 8 items · 50/100/150cc · drift mini-turbos · cup championship.

import { TRACKS, buildTrack, pointAt, nearestIndex, lateralOffset } from "./tracks.js";
import { RACERS, POINTS, CC_CLASSES, makeKart, stepKart, collideKarts } from "./racers.js";
import { makeItemBoxes, makeBoostPads, stepItems, useItem } from "./items.js";
import { aiInput, assignAiLines } from "./ai.js";
import { buildScenery, drawWorld } from "./render.js";
import { drawHud, drawTitle, drawTrackSelect, drawResults, drawCupFinal, selectHit } from "./hud.js";
import { initAudio, engineSound, sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

let seed = Number(params.get("seed") || 20261223);
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

const state = {
  phase: "title", time: 0, raceTime: 0, countdown: 0, countShown: 4,
  track: null, karts: RACERS.map((r, i) => makeKart(r, i)),
  boxes: [], pads: [], hazards: [], projectiles: [], particles: [], marks: [],
  scenery: { items: [], stands: [], banners: [], clouds: [], landmark: { kind: "windmill", x: 0, y: 0 } },
  ccIndex: 1, ccScale: 1, aiScale: 1,
  camera: { x: 0, y: 0, zoom: 0.92 }, selectedTrack: 0,
  cupMode: true, cupRace: 0, cupPoints: RACERS.map(() => 0),
  banner: "", bannerUntil: 0, bestLap: Infinity, lapStart: 0, events: [],
  paused: false, rng, bestCup: Number(localStorage.getItem("petaldrift-best-cup") || 0),
};
const keys = {};
let touchSteer = 0;

function banner(msg, dur = 1.6) { state.banner = msg; state.bannerUntil = state.time + dur; }

function setupRace(trackIdx) {
  const def = TRACKS[trackIdx];
  state.track = buildTrack(def);
  state.scenery = buildScenery(state.track);
  state.boxes = makeItemBoxes(state.track);
  state.pads = makeBoostPads(state.track);
  state.hazards = []; state.projectiles = []; state.particles = []; state.events = []; state.marks = [];
  const cc = CC_CLASSES[state.ccIndex];
  state.ccScale = cc.speed; state.aiScale = cc.ai;
  state.raceTime = 0; state.bestLap = Infinity; state.lapStart = 0;
  state.karts = RACERS.map((r, i) => makeKart(r, i));
  assignAiLines(state.karts, rng);
  // starting grid: two columns behind the finish line, player in P7 of 12
  const gridOrder = [1, 2, 3, 4, 5, 6, 0, 7, 8, 9, 10, 11];
  gridOrder.forEach((kartIdx, slot) => {
    const kart = state.karts[kartIdx];
    const row = Math.floor(slot / 2), col = slot % 2;
    const back = 70 + row * 74;
    const frac = 1 - back / state.track.length;
    const p = pointAt(state.track, frac, (col === 0 ? -1 : 1) * state.track.roadHalf * 0.42);
    kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
    kart.trackIndex = p.index; kart.place = slot + 1;
    kart.speedScale = state.ccScale;
    kart.progress = frac; kart.totalProgress = frac - 1;
    kart.lap = 1;
  });
  const player = state.karts[0];
  state.camera.x = player.x; state.camera.y = player.y; state.camera.zoom = 0.92;
  state.phase = "countdown";
  state.countdown = 3.4; state.countShown = 4;
}

function playerInput() {
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0) + touchSteer,
    throttle: !!(keys.ArrowUp || keys.KeyW),
    brake: !!(keys.ArrowDown || keys.KeyS),
    drift: !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyX),
  };
}

function surfaceFor(kart) {
  const near = nearestIndex(state.track, kart.x, kart.y, kart.trackIndex);
  kart.trackIndex = near.index;
  kart.lateral = lateralOffset(state.track, kart.x, kart.y, near.index);
  const offroad = Math.abs(kart.lateral) > state.track.roadHalf;
  const patch = !offroad && Math.sin(near.index * 0.11) > 0.72;
  return { offroad,
           ice: state.track.def.id === "snowcap" && patch,
           lava: state.track.def.id === "volcano" && patch,
           sand: state.track.def.id === "coral" && patch };
}

function updateProgress(kart) {
  const frac = kart.trackIndex / state.track.samples;
  let delta = frac - kart.progress;
  if (delta < -0.5) delta += 1;
  if (delta > 0.5) delta -= 1;
  kart.totalProgress += delta;
  kart.progress = frac;
  kart.wrongWay = delta < -0.0004 && Math.abs(kart.speed) > 60;
  const lapNow = Math.floor(kart.totalProgress) + 1;
  if (lapNow > kart.lap && state.phase === "race") {
    kart.lap = lapNow;
    if (kart === state.karts[0]) {
      const lapTime = state.raceTime - state.lapStart;
      if (state.lapStart > 0) state.bestLap = Math.min(state.bestLap, lapTime);
      state.lapStart = state.raceTime;
      if (kart.lap === state.track.def.laps) { banner("FINAL LAP!"); sfx.lap(); }
      else if (kart.lap <= state.track.def.laps) { banner(`LAP ${kart.lap}`); sfx.lap(); }
    }
  }
  if (!kart.finished && kart.totalProgress >= state.track.def.laps && state.phase === "race") {
    kart.finished = true;
    kart.finishTime = state.raceTime;
    if (kart === state.karts[0]) { banner("FINISH! 🏁", 2.4); sfx.finish(); confetti(kart); }
  }
}

function updatePlaces() {
  const order = [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
  order.forEach((kart, i) => {
    const next = i + 1;
    if (state.phase === "race" && kart.place !== next) {
      kart.placeDelta = kart.place - next;
      kart.placeTimer = 2.6;
    }
    kart.place = next;
  });
}

function confetti(kart) {
  const colors = ["#ffd94d", "#e63b4e", "#37e0c8", "#b04df0", "#2e9be6"];
  for (let i = 0; i < 90; i++) {
    state.particles.push({ x: kart.x, y: kart.y,
      vx: (rng() - 0.5) * 520, vy: (rng() - 0.9) * 520,
      life: 1.4 + rng(), maxLife: 2.2, size: 4 + rng() * 5,
      color: colors[i % colors.length], gravity: 380 });
  }
}

function spawnParticles(kart, kind) {
  const n = kind === "drift" ? 3 : kind === "wake" ? 2 : 5;
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: kart.x - Math.cos(kart.angle) * 18 + (rng() - 0.5) * 22,
      y: kart.y - Math.sin(kart.angle) * 18 + (rng() - 0.5) * 22,
      vx: -kart.vx * 0.25 + (rng() - 0.5) * 90, vy: -kart.vy * 0.25 + (rng() - 0.5) * 90,
      life: 0.45 + rng() * 0.4, maxLife: 0.85,
      size: kind === "drift" ? 6.5 : 7,
      color: kind === "drift" ? (kart.driftCharge > 1.15 ? "#ff9f1c" : "#ffd94d")
           : kind === "wake" ? "#bfe9ff"
           : kind === "offroad" ? "#a9805a" : "#ffffff",
      gravity: 0,
    });
  }
}

function stepRace(dt) {
  if (state.phase === "countdown") {
    state.countdown -= dt;
    const shown = Math.ceil(state.countdown);
    if (shown !== state.countShown && shown >= 1 && shown <= 3) {
      state.countShown = shown; banner(String(shown), 0.9); sfx.count();
    }
    if (state.countdown <= 0) {
      state.phase = "race"; banner("GO! 🏁", 1.1); sfx.go();
      state.lapStart = 0;
    }
    // revving on the grid
    for (const kart of state.karts) kart.wheelSpin += dt * 2;
    return;
  }
  if (state.phase !== "race") return;
  state.raceTime += dt;
  state.events = [];
  for (const kart of state.karts) {
    const surface = surfaceFor(kart);
    let input;
    if (kart === state.karts[0] && !kart.finished) input = playerInput();
    else input = aiInput(state, kart, dt);
    if (kart.finished) input = { ...input, throttle: kart.speed > 160 ? false : input.throttle };
    const beforeBoost = kart.boostTime;
    stepKart(kart, input, dt, surface);
    if (kart.aiSpeedScale && kart !== state.karts[0] && kart.boostTime <= 0) {
      kart.speed = Math.min(kart.speed, 470 * state.ccScale * kart.aiSpeedScale * (surface.offroad ? 0.55 : 1));
    }
    if (kart === state.karts[0] && beforeBoost <= 0 && kart.boostTime > 0) sfx.boost();
    if (kart.drift !== 0 && Math.abs(kart.speed) > 260) {
      spawnParticles(kart, "drift");
      kart.markTimer -= dt;
      if (kart.markTimer <= 0) {
        kart.markTimer = 0.045;
        state.marks.push({ x: kart.x, y: kart.y, angle: kart.angle, life: 7 });
        if (state.marks.length > 520) state.marks.splice(0, state.marks.length - 520);
      }
    }
    if (kart.boostTime > 0 && Math.abs(kart.speed) > 300 && rng() < 0.75) spawnParticles(kart, "wake");
    if (surface.offroad && Math.abs(kart.speed) > 140) spawnParticles(kart, "offroad");
    if (kart.starTime > 0 && rng() < 0.6) spawnParticles(kart, "star");
    updateProgress(kart);
  }
  for (let i = 0; i < state.karts.length; i++)
    for (let j = i + 1; j < state.karts.length; j++)
      collideKarts(state.karts[i], state.karts[j]);
  stepItems(state, dt, state.events);
  for (const ev of state.events) {
    if (ev.kart !== state.karts[0]) continue;
    if (ev.type === "box") sfx.box();
    if (ev.type === "item") sfx.item();
    if (ev.type === "spin") { sfx.spin(); banner("SPUN OUT!", 1.1); }
    if (ev.type === "shieldpop") sfx.shield();
    if (ev.type === "pad") sfx.boost();
    if (ev.type === "thundered") { sfx.thunder(); banner("SHRUNK! ⚡", 1.2); }
  }
  updatePlaces();
  state.marks = state.marks.filter((m) => { m.life -= dt; return m.life > 0; });
  state.particles = state.particles.filter((p) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.gravity) p.vy += p.gravity * dt;
    return p.life > 0;
  });
  const player = state.karts[0];
  if (player.finished && state.raceTime - player.finishTime > 2.6) {
    for (const kart of state.karts) state.cupPoints[kart.slot] += POINTS[kart.place - 1];
    state.phase = "results";
    engineSound(0, false);
  }
}

function updateCamera(dt) {
  const player = state.karts[0];
  const lookX = player.x + Math.cos(player.angle) * 90 + player.vx * 0.16;
  const lookY = player.y + Math.sin(player.angle) * 90 + player.vy * 0.16;
  const k = 1 - Math.exp(-4.2 * dt);
  state.camera.x += (lookX - state.camera.x) * k;
  state.camera.y += (lookY - state.camera.y) * k;
  const targetZoom = player.boostTime > 0 ? 0.84 : 0.92;
  state.camera.zoom += (targetZoom - state.camera.zoom) * k;
}

function advance() {
  initAudio(); sfx.click();
  if (state.phase === "title") { state.phase = "select"; state.cupMode = true; state.cupRace = 0;
    state.cupPoints = RACERS.map(() => 0); state.selectedTrack = 0; }
  else if (state.phase === "select") setupRace(state.selectedTrack);
  else if (state.phase === "results") {
    if (state.cupRace < TRACKS.length - 1) { state.cupRace++; state.selectedTrack = state.cupRace; state.phase = "select"; }
    else {
      const mine = state.cupPoints[0];
      if (mine > state.bestCup) { state.bestCup = mine; localStorage.setItem("petaldrift-best-cup", String(mine)); }
      state.phase = "cupfinal";
    }
  }
  else if (state.phase === "cupfinal") state.phase = "title";
}

addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  initAudio();
  if (e.code === "Enter" && ["title", "select", "results", "cupfinal"].includes(state.phase)) advance();
  if (state.phase === "select") {
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.selectedTrack = (state.selectedTrack + TRACKS.length - 1) % TRACKS.length;
    if (e.code === "ArrowRight" || e.code === "KeyD") state.selectedTrack = (state.selectedTrack + 1) % TRACKS.length;
    if (e.code === "ArrowUp" || e.code === "KeyW") state.ccIndex = (state.ccIndex + CC_CLASSES.length - 1) % CC_CLASSES.length;
    if (e.code === "ArrowDown" || e.code === "KeyS") state.ccIndex = (state.ccIndex + 1) % CC_CLASSES.length;
  }
  if (e.code === "Space" && state.phase === "race") {
    const used = useItem(state, state.karts[0]);
    if (used === "pepper" || used === "magnet" || used === "star") sfx.boost();
    if (used === "bubble") sfx.shield();
    if (used === "thunder") { sfx.thunder(); banner("⚡ THUNDER DRUM!", 1.3); }
    if (used === "petals") sfx.petal();
  }
  if (e.code === "KeyP" && (state.phase === "race" || state.phase === "countdown")) state.paused = !state.paused;
  if (e.code === "KeyM") setMuted(!isMuted());
  if (e.code === "Escape" && state.phase === "race") state.phase = "title";
});
addEventListener("keyup", (e) => { keys[e.code] = false; });
canvas.addEventListener("pointerdown", (e) => {
  initAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W;
  const y = (e.clientY - rect.top) / rect.height * H;
  if (["title", "results", "cupfinal"].includes(state.phase)) advance();
  else if (state.phase === "select") {
    const hit = selectHit(x, y, W);
    if (hit && hit.type === "cc") state.ccIndex = hit.index;
    else if (hit && hit.type === "track") {
      if (hit.index === state.selectedTrack) advance(); else state.selectedTrack = hit.index;
    }
  } else if (state.phase === "race") {
    if (x < W * 0.33) touchSteer = -1;
    else if (x > W * 0.67) touchSteer = 1;
    else { const used = useItem(state, state.karts[0]); if (used) sfx.boost(); }
    keys.ArrowUp = true;
  }
});
addEventListener("pointerup", () => { touchSteer = 0; keys.ArrowUp = false; });

// ---- screenshot staging: deterministic posed scenes for the dossier ----
function stageShot(kind) {
  if (kind === "title") { state.phase = "title"; state.time = 2.2; return; }
  if (kind === "select") {
    state.phase = "select"; state.selectedTrack = 4; state.cupRace = 2; state.ccIndex = 2;
    state.cupPoints = [41, 36, 30, 33, 25, 20, 22, 15, 28, 17, 12, 9];
    state.time = 1; return;
  }
  state.ccIndex = 2; // 150cc badge in race shots
  setupRace(kind === "race" ? 4 : kind === "finish" ? 5 : kind === "harbor" ? 1 : kind === "canyon" ? 2 : 0);
  state.phase = "race";
  const player = state.karts[0];
  if (kind === "grid") {
    state.phase = "countdown"; state.countdown = 2.4; banner("2", 9);
    state.camera.x = player.x + 150; state.camera.y = player.y - 30; state.camera.zoom = 0.80;
    player.item = "pepper";
    state.karts[1].item = "bubble"; state.karts[8].petals = 3;
  } else if (kind === "race" || kind === "harbor" || kind === "canyon") {
    // 12-kart pack mid-corner on Volcano Ridge: drift sparks, petals, thunder
    const frac = 0.335;
    const places = [3, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    state.karts.forEach((kart, i) => {
      const p = pointAt(state.track, frac + (6 - places[i]) * 0.0125, Math.sin(i * 2.3) * state.track.roadHalf * 0.54);
      kart.x = p.x; kart.y = p.y; kart.angle = p.angle + (i === 0 ? 0.34 : 0.06 * Math.sin(i * 1.7));
      kart.trackIndex = p.index; kart.progress = frac;
      kart.totalProgress = 1 + frac + (12 - places[i]) * 0.028;
      kart.lap = 2; kart.speed = 505; kart.place = places[i];
      kart.steerVis = 0.7;
    });
    player.drift = 1; player.driftCharge = 1.3; player.boostTime = 1; player.item = "thunder";
    player.petals = 3; player.placeDelta = 2; player.placeTimer = 9;
    state.karts[1].shieldTime = 5; state.karts[1].placeDelta = -1; state.karts[1].placeTimer = 9;
    state.karts[3].thunderTime = 4; state.karts[5].item = "star";
    state.karts[8].boostTime = 1;
    state.raceTime = 74.6; state.bestLap = 48.7; banner("LAP 2", 9);
    state.hazards.push({ x: player.x - 150, y: player.y + 86, owner: state.karts[2], life: 9, born: -9 });
    state.projectiles.push({ x: player.x + 260, y: player.y - 110, angle: player.angle, speed: 0, target: null, owner: player, life: 9 });
    for (let i = 0; i < 64; i++) spawnParticles(player, "drift");
    for (let i = 0; i < 16; i++) spawnParticles(player, "wake");
    for (let i = 0; i < 22; i++) {
      state.marks.push({ x: player.x - Math.cos(player.angle) * i * 17,
                         y: player.y - Math.sin(player.angle) * i * 17 + Math.sin(i * 0.5) * 26,
                         angle: player.angle + Math.sin(i * 0.5) * 0.3, life: 7 - i * 0.18 });
    }
    state.camera.x = player.x + 40; state.camera.y = player.y - 95; state.camera.zoom = 0.86;
  } else if (kind === "finish") {
    const p = pointAt(state.track, 0.013, 0);
    player.x = p.x; player.y = p.y; player.angle = p.angle; player.boostTime = 1;
    player.lap = 3; player.place = 1; player.item = "star"; player.starTime = 4; player.speed = 560;
    player.placeDelta = 1; player.placeTimer = 9;
    state.karts.forEach((kart, i) => {
      if (i === 0) return;
      const q = pointAt(state.track, 0.990 - i * 0.0088, Math.sin(i * 1.9) * state.track.roadHalf * 0.58);
      kart.x = q.x; kart.y = q.y; kart.angle = q.angle; kart.lap = 3; kart.place = i + 1;
      kart.totalProgress = 2.990 - i * 0.0088;
      kart.speed = 470;
    });
    player.totalProgress = 3.004;
    state.karts[2].petals = 2; state.karts[4].shieldTime = 5;
    state.raceTime = 158.3; state.bestLap = 49.8; banner("FINISH! 🏁", 9);
    confetti(player);
    state.particles.forEach((pt) => { pt.x += (rng() - 0.5) * 420; pt.y -= rng() * 260; });
    for (let i = 0; i < 18; i++) spawnParticles(player, "wake");
    state.camera.x = player.x - 40; state.camera.y = player.y - 55; state.camera.zoom = 0.82;
  } else if (kind === "results") {
    state.phase = "results"; state.cupRace = 0; state.bestLap = 51.2;
    state.karts.forEach((kart, i) => {
      kart.place = i + 1;
      kart.finished = true; kart.finishTime = 158.3 + i * 2.7;
    });
    state.raceTime = 158.3;
  }
  state.time = 3.7;
}

let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT && !state.paused) {
    state.time += dt;
    if (state.phase === "countdown" || state.phase === "race") {
      stepRace(dt);
      updateCamera(dt);
      const player = state.karts[0];
      engineSound(Math.abs(player.speed) / 560, state.phase === "race");
    }
  }
  ctx.clearRect(0, 0, W, H);
  if (state.phase === "title") drawTitle(ctx, state, W, H);
  else if (state.phase === "select") drawTrackSelect(ctx, state, W, H, TRACKS);
  else if (state.phase === "cupfinal") drawCupFinal(ctx, state, W, H);
  else {
    drawWorld(ctx, state, W, H);
    drawHud(ctx, state, W, H);
    if (state.phase === "results") drawResults(ctx, state, W, H);
    if (state.paused) {
      ctx.fillStyle = "rgba(16,19,31,0.6)"; ctx.fillRect(0, 0, W, H);
      ctx.font = "900 54px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#ffd94d"; ctx.fillText("PAUSED — P to resume", W / 2, H / 2);
    }
  }
  requestAnimationFrame(frame);
}

if (SHOT) stageShot(SHOT);
requestAnimationFrame(frame);
