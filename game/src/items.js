// items.js — ten comeback items, item boxes, projectiles and hazards.

export const ITEMS = {
  pepper: { name: "Rocket Pepper", icon: "🌶", color: "#e63b4e", blurb: "Triple boost" },
  comet:  { name: "Comet Shell",   icon: "☄", color: "#2e9be6", blurb: "Homes to the kart ahead" },
  slick:  { name: "Oil Slick",     icon: "●", color: "#33334d", blurb: "Drop behind you" },
  bubble: { name: "Bubble Shield", icon: "◯", color: "#37e0c8", blurb: "Blocks one hit" },
  star:   { name: "Petal Star",    icon: "★", color: "#ffd94d", blurb: "Fast & untouchable" },
  magnet: { name: "Magnet Ring",   icon: "◎", color: "#b04df0", blurb: "Pulls you toward 1st" },
  petals: { name: "Triple Petals", icon: "✿", color: "#ff7d9c", blurb: "Three orbiting guards" },
  thunder:{ name: "Thunder Drum",  icon: "⚡", color: "#ffd94d", blurb: "Shrinks every rival" },
  frost:  { name: "Frost Nova",    icon: "❄", color: "#7fd4ff", blurb: "Freezes the karts ahead" },
  golden: { name: "Golden Mushroom", icon: "🍄", color: "#ffb300", blurb: "6s of pulsing boost" },
};

// Weighted by race position: leaders get defence, trailers get comebacks.
export function rollItem(place, fieldSize, rng) {
  const t = fieldSize <= 1 ? 0 : (place - 1) / (fieldSize - 1);
  const table = [
    ["slick", 3.2 - 2.4 * t], ["bubble", 2.6 - 1.2 * t], ["pepper", 1.6 + 2.6 * t],
    ["comet", 1.2 + 2.2 * t], ["petals", 0.9 + 1.5 * t],
    ["star", 0.25 + 2.4 * t * t], ["magnet", 0.1 + 1.8 * t * t],
    ["thunder", 0.03 + 1.15 * t * t * t],
    ["frost", 0.08 + 2.1 * t], ["golden", 0.08 + 1.7 * t * t],
  ];
  let sum = 0; for (const [, w] of table) sum += w;
  let r = rng() * sum;
  for (const [id, w] of table) { r -= w; if (r <= 0) return id; }
  return "pepper";
}

export function makeItemBoxes(track) {
  const boxes = [];
  for (const frac of track.def.itemRows) {
    for (const lat of [-0.55, 0, 0.55]) {
      const i = Math.floor(frac * track.samples) % track.samples;
      const c = track.center[i], n = track.normals[i];
      boxes.push({ x: c[0] + n[0] * lat * track.roadHalf, y: c[1] + n[1] * lat * track.roadHalf,
                   active: true, respawn: 0, spin: Math.random() * 6 });
    }
  }
  return boxes;
}

export function makeBoostPads(track) {
  return track.def.boostPads.map((frac) => {
    const i = Math.floor(frac * track.samples) % track.samples;
    return { x: track.center[i][0], y: track.center[i][1],
             angle: Math.atan2(track.tangents[i][1], track.tangents[i][0]) };
  });
}

export function useItem(state, kart) {
  const id = kart.item; if (!id) return null;
  kart.item = null;
  if (id === "pepper") { kart.boostTime = Math.max(kart.boostTime, 1.5); kart.boostPower = 1.4; }
  if (id === "bubble") kart.shieldTime = 9;
  if (id === "star") { kart.starTime = 6; kart.boostTime = Math.max(kart.boostTime, 6); kart.boostPower = 1.22; }
  if (id === "magnet") { kart.boostTime = Math.max(kart.boostTime, 2.6); kart.boostPower = 1.5; }
  if (id === "slick") {
    state.hazards.push({ x: kart.x - Math.cos(kart.angle) * 34, y: kart.y - Math.sin(kart.angle) * 34,
                         owner: kart, life: 22, born: state.time });
  }
  if (id === "petals") kart.petals = 3;
  if (id === "golden") { kart.goldenTime = 6; kart.boostTime = Math.max(kart.boostTime, 0.4); kart.boostPower = 1.36; }
  if (id === "frost") {
    // Freeze the four nearest rivals ahead of you in an ice block.
    const ahead = state.karts.filter((k) => k !== kart && !k.finished && k.totalProgress > kart.totalProgress)
      .sort((a, b) => a.totalProgress - b.totalProgress).slice(0, 4);
    for (const other of ahead) {
      if (other.starTime > 0) continue;
      if (other.shieldTime > 0) { other.shieldTime = 0; state.events.push({ type: "shieldpop", kart: other }); continue; }
      other.frozenTime = 2.3; other.speed *= 0.35; other.drift = 0; other.driftCharge = 0;
      state.events.push({ type: "frozen", kart: other });
    }
    state.events.push({ type: "frostnova", kart });
  }
  if (id === "thunder") {
    for (const other of state.karts) {
      if (other === kart || other.finished) continue;
      if (other.shieldTime > 0) { other.shieldTime = 0; state.events.push({ type: "shieldpop", kart: other }); continue; }
      if (other.starTime > 0) continue;
      other.thunderTime = 4.5; other.speed *= 0.55;
      state.events.push({ type: "thundered", kart: other });
    }
  }
  if (id === "comet") {
    const ahead = state.karts.filter((k) => k !== kart && !k.finished && k.totalProgress > kart.totalProgress)
      .sort((a, b) => a.totalProgress - b.totalProgress)[0] || null;
    state.projectiles.push({ x: kart.x + Math.cos(kart.angle) * 30, y: kart.y + Math.sin(kart.angle) * 30,
      angle: kart.angle, speed: 640, target: ahead, owner: kart, life: 7 });
  }
  return id;
}

export function stepItems(state, dt, events) {
  for (const box of state.boxes) {
    box.spin += dt * 2.4;
    if (!box.active) { box.respawn -= dt; if (box.respawn <= 0) box.active = true; continue; }
    for (const kart of state.karts) {
      if (kart.finished || kart.item || kart.itemRoll > 0) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 34) {
        box.active = false; box.respawn = 4;
        kart.itemRoll = 0.9;
        kart.pendingItem = rollItem(kart.place, state.karts.length, state.rng);
        events.push({ type: "box", kart });
        break;
      }
    }
  }
  for (const kart of state.karts) {
    if (kart.itemRoll > 0) {
      kart.itemRoll -= dt;
      if (kart.itemRoll <= 0) { kart.item = kart.pendingItem; kart.pendingItem = null; events.push({ type: "item", kart }); }
    }
  }
  for (const pad of state.pads) {
    for (const kart of state.karts) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 52 && kart.boostTime < 0.4) {
        kart.boostTime = 0.9; kart.boostPower = 1.38; events.push({ type: "pad", kart });
      }
    }
  }
  for (const kart of state.karts) {
    if (kart.petals <= 0 || kart.petalCool > 0 || kart.finished) continue;
    for (const other of state.karts) {
      if (other === kart || other.finished || other.spinTime > 0) continue;
      if (Math.hypot(other.x - kart.x, other.y - kart.y) < 54) {
        const before = other.spinTime;
        hitKart(other, events);
        if (other.spinTime > before || other.shieldTime === 0) { kart.petals--; kart.petalCool = 0.8; }
        break;
      }
    }
  }
  state.projectiles = state.projectiles.filter((p) => {
    p.life -= dt;
    if (p.target && !p.target.finished) {
      const want = Math.atan2(p.target.y - p.y, p.target.x - p.x);
      let diff = want - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
    }
    p.x += Math.cos(p.angle) * p.speed * dt;
    p.y += Math.sin(p.angle) * p.speed * dt;
    for (const kart of state.karts) {
      if (kart === p.owner || kart.finished) continue;
      if (Math.hypot(kart.x - p.x, kart.y - p.y) < 30) {
        hitKart(kart, events);
        return false;
      }
    }
    return p.life > 0;
  });
  state.hazards = state.hazards.filter((h) => {
    h.life -= dt;
    for (const kart of state.karts) {
      if (kart.finished || (kart === h.owner && state.time - h.born < 1.2)) continue;
      if (Math.hypot(kart.x - h.x, kart.y - h.y) < 28) { hitKart(kart, events); return false; }
    }
    return h.life > 0;
  });
}

export function hitKart(kart, events) {
  if (kart.starTime > 0) return;
  if (kart.shieldTime > 0) { kart.shieldTime = 0; events.push({ type: "shieldpop", kart }); return; }
  if (kart.spinTime > 0) return;
  kart.spinTime = 1.25; kart.speed *= 0.25; kart.drift = 0; kart.driftCharge = 0;
  events.push({ type: "spin", kart });
}
