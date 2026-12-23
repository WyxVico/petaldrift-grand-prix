// ai.js — rival drivers: racing lines, rubber-banding, item timing.

import { useItem } from "./items.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Each rival aims at a point ahead on the centerline, offset to its own line,
// brakes for curvature, and uses items with a human-ish delay.
export function aiInput(state, kart, dt) {
  const track = state.track;
  kart.aiWobble += dt;
  const lookAhead = 26 + Math.abs(kart.speed) * 0.055;
  const idx = Math.floor(kart.trackIndex + lookAhead) % track.samples;
  const c = track.center[idx], n = track.normals[idx];
  const lineOffset = clamp(kart.aiOffset + Math.sin(kart.aiWobble * 0.35) * 18,
                           -track.roadHalf * 0.62, track.roadHalf * 0.62);
  const tx = c[0] + n[0] * lineOffset, ty = c[1] + n[1] * lineOffset;
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleDiff(want, kart.angle);
  const steer = clamp(diff * 2.1, -1, 1);

  // curvature ahead decides braking; skill decides how brave they are
  const far = track.tangents[Math.floor(kart.trackIndex + 90) % track.samples];
  const here = track.tangents[kart.trackIndex];
  const curve = Math.abs(angleDiff(Math.atan2(far[1], far[0]), Math.atan2(here[1], here[0])));
  const brave = 0.82 + kart.racer.skill * 0.3;
  const cornerSpeed = 470 * (state.ccScale || 1) * clamp(1.25 - curve * brave, 0.42, 1);

  // gentle rubber-banding keeps the pack honest without feeling scripted
  const player = state.karts[0];
  const gap = (player.totalProgress - kart.totalProgress) * track.length;
  const rubber = clamp(1 + gap / 9000, 0.94, 1.07);

  const input = { steer, throttle: true, brake: false, drift: false };
  if (kart.speed > cornerSpeed * rubber && Math.abs(diff) > 0.35) { input.throttle = false; input.brake = kart.speed > cornerSpeed * 1.18; }
  if (Math.abs(diff) > 0.55 && kart.speed > 300 && kart.racer.aggression > 0.45) input.drift = true;
  kart.aiSpeedScale = kart.racer.skill * rubber * (state.aiScale || 1);

  if (kart.item && state.phase === "race") {
    kart.aiItemTimer = (kart.aiItemTimer || 0) - dt;
    if (kart.aiItemTimer <= 0) {
      const use = (kart.item !== "comet" || kart.place > 1) && (kart.item !== "thunder" || kart.place > 2)
        && (kart.item !== "frost" || kart.place > 1);
      if (use && state.rng() < 0.75) { useItem(state, kart); state.events.push({ type: "aiitem", kart }); }
      kart.aiItemTimer = 1.2 + state.rng() * 2.4;
    }
  }
  return input;
}

// Spread rivals across the road so the pack looks alive, not a conga line.
export function assignAiLines(karts, rng) {
  for (const kart of karts) kart.aiOffset = (rng() * 2 - 1) * 46;
}
