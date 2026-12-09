import assert from "node:assert/strict";
import test from "node:test";
import { burstOf, dropOf, explodeOf, followOf, settleOf, sparksOf, springOf } from "../kit/tune.mjs";
import { burst, settle } from "../kit/gl-shared.mjs";

function run({ stiffness, damping }) {
  let at = 0, rate = 0, peak = 0, settled = 0;
  for (let time = 0; time < 10; time += 1 / 240) {
    rate += ((1 - at) * stiffness - rate * damping) / 240;
    at += rate / 240;
    peak = Math.max(peak, at);
    if (Math.abs(1 - at) > 0.02) settled = time;
  }
  return { overshoot: peak - 1, settled };
}

test("a generated spring settles on time with the overshoot asked for", () => {
  for (const want of [{ settle: 0.3, bounce: 0 }, { settle: 0.5, bounce: 0.05 }, { settle: 1, bounce: 0.25 }, { settle: 0.56, bounce: 0.003 }]) {
    const got = run(springOf(want));
    assert.ok(Math.abs(got.overshoot - want.bounce) < 0.01, `overshoot ${got.overshoot} for ${JSON.stringify(want)}`);
    assert.ok(got.settled <= want.settle * 1.05 && got.settled > want.settle * 0.6, `settled at ${got.settled} for ${JSON.stringify(want)}`);
  }
});

test("follow and settle arrive within 2% at the time asked for", () => {
  const { seconds } = followOf({ settle: 0.8 });
  assert.ok(Math.abs(Math.exp(-0.8 / seconds) - 0.02) < 0.002);
  const state = { x: 0, v: 0 };
  const time = settleOf({ settle: 0.6 }).seconds;
  for (let t = 0; t < 0.6; t += 1 / 60) settle(state, 1, 1 / 60, time);
  assert.ok(Math.abs(1 - state.x) < 0.03, `settle reached ${state.x}`);
});

test("an explode fits its total and keeps the page's spring shape", () => {
  const spring = explodeOf({ count: 12, total: 1 });
  assert.deepEqual(Object.keys(spring), ["stagger", "stiffness", "damping", "substeps"]);
  assert.ok(run(spring).settled <= (1 - 0.035 * 11) * 1.05);
  assert.throws(() => explodeOf({ count: 40, total: 1 }), RangeError);
});

test("a drop lands when asked and its bounces die out", () => {
  const drop = dropOf({ height: 40, fall: 0.4, bounce: 0.5 });
  assert.equal(drop.gravity, 500);
  assert.deepEqual(drop.bounces.map((b) => b.height), [10, 2.5, 0.63]);
  assert.equal(drop.bounces[0].at, 0.4);
  assert.equal(drop.seconds, 1.1);
  assert.deepEqual(dropOf({ height: 40, fall: 0.4 }).bounces, []);
});

test("a burst has faded to 2% at the end of its life", () => {
  const { rise, fall } = burstOf({ life: 0.6 });
  assert.ok(Math.abs(burst(0.6, rise, fall) - 0.02) < 0.002);
  const sparks = sparksOf({ reach: 30, life: 0.5, drop: 12 });
  assert.equal(sparks.speed, 60);
  assert.equal(sparks.gravity, 96);
});
