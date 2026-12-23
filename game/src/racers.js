// racers.js — the sixteen original racers, kart physics, drift and boost feel.

export const RACERS = [
  { name: "You",    color: "#e63b4e", suit: "#ffd94d", skill: 1.00, aggression: 0.5 },
  { name: "Pippa",  color: "#2e9be6", suit: "#ffffff", skill: 0.985, aggression: 0.6 },
  { name: "Bruno",  color: "#f08c1e", suit: "#3b2d20", skill: 0.975, aggression: 0.9 },
  { name: "Mina",   color: "#37c978", suit: "#10331f", skill: 0.99, aggression: 0.4 },
  { name: "Kiko",   color: "#b04df0", suit: "#ffe9ff", skill: 0.965, aggression: 0.7 },
  { name: "Oscar",  color: "#f2c418", suit: "#333333", skill: 0.955, aggression: 0.5 },
  { name: "Luna",   color: "#37e0c8", suit: "#123a36", skill: 0.97, aggression: 0.3 },
  { name: "Rocco",  color: "#8a93a6", suit: "#e63b4e", skill: 0.945, aggression: 0.8 },
  { name: "Sable",  color: "#23263a", suit: "#37e0c8", skill: 0.98,  aggression: 0.85 },
  { name: "Fern",   color: "#7ac74f", suit: "#fff3b0", skill: 0.96,  aggression: 0.35 },
  { name: "Vesper", color: "#ff5d9e", suit: "#2b2f42", skill: 0.972, aggression: 0.65 },
  { name: "Dune",   color: "#d9a05b", suit: "#5a3a1e", skill: 0.938, aggression: 0.55 },
  { name: "Yuki",   color: "#eaf6ff", suit: "#2e7fa8", skill: 0.988, aggression: 0.45 },
  { name: "Atlas",  color: "#1e7a6e", suit: "#ffd94d", skill: 0.968, aggression: 0.95 },
  { name: "Ivy",    color: "#c2185b", suit: "#eaffea", skill: 0.958, aggression: 0.75 },
  { name: "Nova",   color: "#5e35b1", suit: "#37e0c8", skill: 0.978, aggression: 0.6 },
];

// Cup points for places 1..16.
export const POINTS = [30, 25, 21, 18, 15, 13, 11, 9, 7, 6, 5, 4, 3, 2, 1, 1];

// Engine classes: top speed and AI strength scale with cc.
export const CC_CLASSES = [
  { cc: 50,  speed: 0.82, ai: 0.90, blurb: "Gentle" },
  { cc: 100, speed: 1.00, ai: 1.00, blurb: "Classic" },
  { cc: 150, speed: 1.14, ai: 1.06, blurb: "Turbo" },
];

export function makeKart(racer, slot) {
  return {
    racer, slot, x: 0, y: 0, angle: 0, vx: 0, vy: 0, speed: 0,
    steerVis: 0, drift: 0, driftCharge: 0, boostTime: 0, boostPower: 0,
    spinTime: 0, shieldTime: 0, starTime: 0, slowTime: 0, thunderTime: 0, frozenTime: 0, goldenTime: 0,
    petals: 0, petalCool: 0, speedScale: 1, placeDelta: 0, placeTimer: 0, markTimer: 0,
    lap: 1, progress: 0, totalProgress: 0, trackIndex: 0, lateral: 0,
    item: null, itemRoll: 0, finished: false, finishTime: 0, place: slot + 1,
    offroad: false, wheelSpin: 0, aiOffset: 0, aiWobble: Math.random() * 10,
    lastCheckpoint: 0, wrongWay: false, bumpCool: 0,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Arcade kart physics: velocity aligned partly to heading, drift widens the
// slip angle and charges a mini-turbo, offroad and ice change the grip.
export function stepKart(kart, input, dt, surface) {
  const base = 470 * (kart.speedScale || 1);
  const maxSpeed = (kart.starTime > 0 ? base * 1.19 : base) * (surface.offroad ? 0.52 : 1)
    * (kart.slowTime > 0 ? 0.55 : 1) * (kart.thunderTime > 0 ? 0.62 : 1)
    * (surface.lava ? 0.78 : 1) * (surface.sand ? 0.82 : 1);
  const accel = 340 * (kart.speedScale || 1);
  if (kart.frozenTime > 0) {
    // Frost Nova ice block: no steering, no throttle, slides to a stop.
    kart.frozenTime = Math.max(0, kart.frozenTime - dt);
    kart.speed *= Math.pow(0.05, dt);
    kart.drift = 0; kart.driftCharge = 0;
  } else if (kart.spinTime > 0) {
    kart.spinTime -= dt;
    kart.angle += dt * 11;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
  } else {
    const steer = clamp(input.steer, -1, 1);
    kart.steerVis += (steer - kart.steerVis) * Math.min(1, dt * 10);
    const speedFrac = clamp(Math.abs(kart.speed) / base, 0, 1);
    const turnRate = (1.55 + 1.15 * (1 - speedFrac)) * (input.drift && kart.speed > 240 ? 1.45 : 1);
    kart.angle += steer * turnRate * dt * (kart.speed < -5 ? -1 : 1) * clamp(Math.abs(kart.speed) / 90, 0, 1);

    if (input.drift && kart.speed > 240 && Math.abs(steer) > 0.25) {
      kart.drift = steer;
      kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
    } else {
      if (kart.drift !== 0 && kart.driftCharge > 0.55) {
        kart.boostTime = Math.max(kart.boostTime, kart.driftCharge > 1.15 ? 1.15 : 0.6);
        kart.boostPower = kart.driftCharge > 1.15 ? 1.35 : 1.15;
      }
      kart.drift = 0; kart.driftCharge = 0;
    }

    let target = 0;
    if (input.throttle) target = maxSpeed;
    if (input.brake) target = kart.speed > 30 ? 0 : -150;
    if (kart.boostTime > 0) { kart.boostTime -= dt; target = Math.max(target, base * kart.boostPower); }
    // Golden Mushroom: six seconds of pulsing boost that keeps re-firing.
    if (kart.goldenTime > 0) {
      kart.goldenTime = Math.max(0, kart.goldenTime - dt);
      const pulse = 1.30 + Math.sin(kart.goldenTime * 7) * 0.09;
      target = Math.max(target, base * pulse);
      kart.boostTime = Math.max(kart.boostTime, 0.12); kart.boostPower = pulse;
    }
    const rate = target > kart.speed ? accel : 520;
    kart.speed += clamp(target - kart.speed, -rate * dt, rate * dt);
  }
  kart.shieldTime = Math.max(0, kart.shieldTime - dt);
  kart.starTime = Math.max(0, kart.starTime - dt);
  kart.slowTime = Math.max(0, kart.slowTime - dt);
  kart.thunderTime = Math.max(0, kart.thunderTime - dt);
  kart.petalCool = Math.max(0, kart.petalCool - dt);
  kart.placeTimer = Math.max(0, kart.placeTimer - dt);
  kart.bumpCool = Math.max(0, kart.bumpCool - dt);

  const grip = surface.ice ? 2.2 : kart.drift !== 0 ? 4.2 : 8.5;
  const hx = Math.cos(kart.angle), hy = Math.sin(kart.angle);
  const wantVx = hx * kart.speed, wantVy = hy * kart.speed;
  const blend = 1 - Math.exp(-grip * dt);
  kart.vx += (wantVx - kart.vx) * blend;
  kart.vy += (wantVy - kart.vy) * blend;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.wheelSpin += kart.speed * dt * 0.09;
  kart.offroad = surface.offroad;
}

export function kartRadius() { return 22; }

// Soft kart-to-kart bumps: exchange a little momentum, never a hard stop.
export function collideKarts(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy, min = kartRadius() * 2;
  if (d2 > min * min || d2 < 0.01) return;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (min - d) / 2;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  if (a.starTime > 0 && b.spinTime <= 0 && b.shieldTime <= 0) { b.spinTime = 1.1; b.speed *= 0.3; }
  if (b.starTime > 0 && a.spinTime <= 0 && a.shieldTime <= 0) { a.spinTime = 1.1; a.speed *= 0.3; }
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel < 0) {
    a.vx += nx * rel * 0.45; a.vy += ny * rel * 0.45;
    b.vx -= nx * rel * 0.45; b.vy -= ny * rel * 0.45;
  }
}
