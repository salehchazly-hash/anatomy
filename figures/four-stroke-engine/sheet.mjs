const named = (...prefixes) => prefixes.map((prefix) => `[data-name^="${prefix}"]`).join(", ");

// Every number here comes from engine.mjs (E, pressure) or the figure's caption.
export default {
  page: "four-stroke-engine-light.html",
  out: "four-stroke-engine",
  reduced: true,
  views: { rest: {} },

  name: "Four-stroke engine",
  title: "Four-stroke engine: how a car engine turns fuel into motion",
  number: "AN-101",
  tagline: "Single cylinder, cut in half",
  question: "How does a car engine work?",
  lead: "Two turns of the crankshaft make one cycle of four strokes. Intake: the piston falls and draws in air and fuel. Compression: both valves shut and the charge is squeezed. Power: the plug fires and the burning gas drives the piston down. Exhaust: the piston rises and pushes the burnt gas out.",
  quote: "Suck, squeeze, bang, blow",
  numbers: [
    ["500", "cc", "swept volume"],
    ["86 × 86", "mm", "bore × stroke"],
    ["10 : 1", "", "compression ratio"],
    ["43", "bar", "peak pressure"],
    ["2", "turns", "of the crank per cycle"],
  ],
  spec: [
    ["Cylinders", "1, four-stroke"],
    ["Bore × stroke", "86 × 86 mm"],
    ["Rod length", "143 mm"],
    ["Compression", "10 : 1"],
    ["Spark", "12° before top dead centre"],
    ["Cam drive", "Belt, 2 : 1"],
  ],
  why: {
    title: "Why do the cams turn at half speed?",
    text: "Each valve must open once per cycle, and a cycle takes two crank turns. The crank pulley is half the size of the cam pulleys, so the cams turn once while the crank turns twice.",
  },

  parts: [
    { id: "piston", name: "Piston", say: "Takes the push of the burning gas; three rings seal it in the bore.", select: named("piston") },
    { id: "rod", name: "Connecting rod", say: "Links the piston to the crank and turns up-and-down into rotation.", select: named("rod") },
    { id: "crank", name: "Crankshaft", say: "Turns twice per cycle; its counterweight balances the rod.", select: named("crank") },
    { id: "intake-valve", name: "Intake valve", say: "Opens on the down stroke to let air and fuel in.", select: named("valve.intake") },
    { id: "exhaust-valve", name: "Exhaust valve", say: "Opens on the last up stroke to let burnt gas out.", select: named("valve.exhaust") },
    { id: "cams", name: "Camshafts", say: "Each lobe pushes its valve open once per turn.", select: named("cam.") },
    { id: "belt", name: "Timing belt", say: "Drives the cams from the crank at half speed.", select: '[data-part="belt"]', at: [253, 66] },
    { id: "plug", name: "Spark plug and coil", say: "Fires 12° before the piston reaches the top.", select: named("plug", "coil") },
    { id: "intake", name: "Air box, throttle and injector", say: "Meters the air and sprays fuel into the intake port.", select: named("intake") },
    { id: "exhaust", name: "Exhaust and converter", say: "Carries the burnt gas away through the catalytic converter.", select: named("exhaust") },
    { id: "case", name: "Crankcase and oil pan", say: "Holds the crank and the oil that lubricates it.", select: named("sump"), at: [402, 356] },
  ],

  main: { view: "rest" },
};
