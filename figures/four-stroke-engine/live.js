
const DATA = __DATA__;
const k = { iso, pathOf, solidSvg, lineSvg, dotsSvg, fadedSvg, cylinder, sideArc, ring };
const ENGINE = makeEngine(k, G, DATA.P);
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const part = (name) => svg.querySelector(`[data-part="${name}"]`);
const mech = part("mech"), front = part("front"), belt = part("belt"), gasEl = part("gas"), spark = part("spark");
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const SPEED = 60; // crank degrees per second on the idle tour: one cycle in 12 s
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (d) => ((d % 720) + 720) % 720;

let deg = DATA.REST, target = deg, touring = !still.matches, visible = false, frame = 0, last = 0, idle = 0, shown = -1;

function glowOf(d) {
  // flame light follows the burn and dies away as the gas expands and leaves
  const burn = burnOf(d);
  if (burn <= 0) return 0;
  const cool = clamp(1 - (d - 386) / 130, 0, 1);
  return d < 386 ? burn : cool * cool;
}
function draw() {
  const d = mod(deg);
  const key = Math.round(d * 4) / 4;
  if (key === shown) return;
  shown = key;
  const f = ENGINE.frame(key);
  mech.innerHTML = f.svg;
  front.setAttribute("d", f.front);
  belt.innerHTML = f.belt;
  gasEl.setAttribute("d", f.gas);
  gasEl.style.opacity = (0.75 * glowOf(key)).toFixed(3);
  const s = key - E.SPARK;
  spark.style.opacity = s > -2 && s < 10 ? (Math.exp(-Math.max(0, s) / 3) * clamp((s + 2) / 2, 0, 1)).toFixed(3) : "0";
  const text = `${strokeOf(key)} · ${Math.round(key)}° · ${volume(key).toFixed(0)} cc · ${pressure(key).toFixed(pressure(key) < 10 ? 1 : 0)} bar`;
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(Math.round(key)));
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
  last = now;
  if (touring) {
    deg += SPEED * dt;
    target = deg;
  } else {
    deg = still.matches ? target : deg + (target - deg) * (1 - Math.exp(-dt / 0.25));
    if (Math.abs(target - deg) < 0.05) deg = target;
  }
  draw();
  frame = visible && (touring || deg !== target) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => {
  touring = false;
  target = next;
  clearTimeout(idle);
  idle = setTimeout(() => { touring = !still.matches; run(); }, 4000);
  run();
};
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
stage.addEventListener("pointermove", (event) => {
  const box = svg.getBoundingClientRect();
  const share = clamp((event.clientX - box.left) / box.width, 0, 1);
  // scrub one whole cycle across the figure, continuing from the current turn
  const want = share * 720;
  const base = deg - mod(deg);
  let next = base + want;
  if (next - deg > 360) next -= 720;
  if (deg - next > 360) next += 720;
  steer(next);
});
stage.addEventListener("keydown", (event) => {
  const step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 180, PageDown: -180 }[event.key];
  if (event.key === "Home") { event.preventDefault(); steer(deg - mod(deg)); return; }
  if (step === undefined) return;
  event.preventDefault();
  steer(target + step);
});
draw();
