const need = (ok, message) => {
  if (!ok) throw new RangeError(message);
};

const round = (value, digits = 3) => Number(value.toFixed(digits));

const WITHIN = 0.02;
const CRITICAL_TURNS = 5.834;
const FADE = Math.log(1 / WITHIN);

export function springOf({ settle, bounce = 0 }) {
  need(settle > 0, "settle must be seconds above 0");
  need(bounce >= 0 && bounce < 1, "bounce is the overshoot as a share of the move, from 0 up to 1");
  const log = bounce > 0 ? -Math.log(bounce) : Infinity;
  const ratio = bounce > 0 ? log / Math.hypot(Math.PI, log) : 1;
  const envelope = ratio < 1 ? -Math.log(WITHIN * Math.sqrt(1 - ratio * ratio)) / ratio : Infinity;
  const turns = ratio > 0.95 ? Math.min(envelope, CRITICAL_TURNS) : envelope;
  const rate = turns / settle;
  return { stiffness: round(rate * rate, 2), damping: round(2 * ratio * rate, 2) };
}

export function followOf({ settle }) {
  need(settle > 0, "settle must be seconds above 0");
  return { seconds: round(settle / FADE) };
}

export function settleOf({ settle }) {
  need(settle > 0, "settle must be seconds above 0");
  return { seconds: round(settle / CRITICAL_TURNS) };
}

export function explodeOf({ count, total, bounce = 0.003, stagger = 0.035 }) {
  need(Number.isInteger(count) && count > 0, "count is the number of assemblies");
  const settle = total - stagger * (count - 1);
  need(settle > 0, `total must be longer than the stagger alone, ${round(stagger * (count - 1))} s`);
  return { stagger, ...springOf({ settle, bounce }), substeps: 4 };
}

export function dropOf({ height, fall, bounce = 0, rest = 0.5 }) {
  need(height > 0 && fall > 0, "height and fall (seconds to land) must be above 0");
  need(bounce >= 0 && bounce < 1, "bounce is the speed kept at each landing, from 0 up to 1");
  const gravity = (2 * height) / (fall * fall);
  const bounces = [];
  for (let at = fall, air = 2 * fall * bounce, rise = height * bounce * bounce; rise >= rest; at += air, air *= bounce, rise *= bounce * bounce) bounces.push({ at: round(at), height: round(rise, 2) });
  const last = bounces.length ? bounces[bounces.length - 1].at + 2 * fall * bounce ** bounces.length : fall;
  return { gravity: round(gravity, 1), restitution: bounce, bounces, seconds: round(last) };
}

export function burstOf({ rise = 0.08, life }) {
  need(rise > 0 && life > rise, "life must be longer than rise, both in seconds");
  return { rise, fall: round((life - rise) / FADE) };
}

export function sparksOf({ reach, life, drop = 0 }) {
  need(reach > 0 && life > 0 && drop >= 0, "reach and life must be above 0");
  return { speed: round(reach / life, 1), gravity: round((2 * drop) / (life * life), 1), life, ...burstOf({ rise: Math.min(0.04, life / 4), life }) };
}

export const TUNERS = { spring: springOf, follow: followOf, settle: settleOf, explode: explodeOf, drop: dropOf, burst: burstOf, sparks: sparksOf };
