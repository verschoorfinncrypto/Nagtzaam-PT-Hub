// Groepsrooster: 12 blokken van 4 weken, elk met training A, B en C (circuit).
// Opbouw per training: warming-up → 4 bovenlichaam → 4 onderlichaam → buik → stretchen.
// Wordt één keer ingeladen door scripts/seed.mjs zolang er nog geen rooster is; daarna past de trainer het aan in de hub.
// Alle namen moeten bestaan in scripts/exercise-library.mjs.

const P = {
  // Bovenlichaam
  vpull: ["Lat pulldown", "Close grip pulldown", "Single arm pulldown", "Straight arm pulldown", "Assisted pull-up"],
  hpull: ["Seated cable row", "One-arm dumbbell row", "Chest-supported row", "Inverted row", "Machine row", "Low row met elastiek"],
  push: ["Dumbbell bench press", "Seated dumbbell press", "Push-up", "Incline dumbbell press", "Half-kneeling dumbbell press", "Landmine press", "Cable chest press staand", "Arnold press"],
  // "Kabel in verschillende richtingen" + reverse fly
  cable: ["Rear delt fly", "Face pull", "Cable fly", "Triceps pushdown", "Cable curl", "Cable lateral raise", "Reverse pec deck", "Cable woodchop"],
  // Onderlichaam
  squat: ["Goblet squat", "Sumo squat", "Box squat", "Leg press", "Goblet squat", "Sumo squat"],
  hinge: ["Romanian deadlift", "Hip thrust", "Trap bar deadlift", "Kettlebell deadlift", "Single leg Romanian deadlift", "Glute bridge", "Kettlebell swing"],
  uni: ["Lunge", "Split squat", "Step-up", "Reverse lunge", "Bulgarian split squat", "Walking lunge", "Lateral lunge"],
  extra: ["Leg extension", "Leg curl", "Calf raise", "Box jump", "Medicine ball slam", "Seated calf raise", "Leg curl", "Leg extension", "Box jump"],
  // Buik
  core: ["Plank", "Dead bug", "Side plank", "Pallof press", "Bird dog", "Reverse crunch", "Mountain climber", "Hollow hold", "McGill curl-up", "Russian twist", "Cable crunch", "Ab wheel rollout"],
  // Warming-up
  cardio: ["Roeien (ergometer)", "Fietsen (hometrainer)", "Crosstrainer", "Touwtje springen", "Jumping jacks"],
  dynamic: ["World's greatest stretch", "Cat-camel", "Lateral band walk", "Band pull-apart", "90/90 hip switch", "Kettlebell halo", "Monster walk", "Bear crawl"],
  // Stretchen
  stretchLow: ["Hip flexor stretch half-kneeling", "Hamstring stretch liggend", "Pigeon stretch", "Quadriceps stretch staand", "Figure 4 stretch", "Kuitstretch tegen muur", "Adductor rockback"],
  stretchUp: ["Pec stretch in deuropening", "Child's pose", "Cross-body shoulder stretch", "Open book", "Thread the needle"],
};

// Fasen per 3 blokken: basis → opbouw → kracht → kracht & explosief.
const PHASES = [
  { name: "Basis & techniek", sets: 3, main: "12-15", acc: "15", uniReps: "10 per been", power: "6", core: "30 s", rest: "30 s" },
  { name: "Opbouw", sets: 3, main: "10-12", acc: "12-15", uniReps: "10 per been", power: "8", core: "40 s", rest: "30-45 s" },
  { name: "Kracht", sets: 4, main: "8-10", acc: "12", uniReps: "8 per been", power: "6", core: "45 s", rest: "45 s" },
  { name: "Kracht & explosief", sets: 4, main: "6-8", acc: "10-12", uniReps: "8 per been", power: "5", core: "45-60 s", rest: "45-60 s" },
];

const POWER = new Set(["Box jump", "Medicine ball slam", "Kettlebell swing"]);
const CALF = new Set(["Calf raise", "Seated calf raise"]);
const TIMED = new Set(["Plank", "Side plank", "Hollow hold", "Mountain climber"]);
const SIDED = new Set(["Side plank", "Pallof press", "Bird dog", "Single arm pulldown", "One-arm dumbbell row", "Half-kneeling dumbbell press", "Landmine press", "Cable woodchop", "Single leg Romanian deadlift"]);

const CARDIO_TIME = { "Touwtje springen": "3 min", "Jumping jacks": "2 min" };
const DYN_SIDED = new Set(["World's greatest stretch", "90/90 hip switch", "Lateral band walk", "Monster walk"]);

const pick = (pool, w, step, off) => pool[(w * step + off) % pool.length];

function workout(block, vi) {
  const w = (block - 1) * 3 + vi; // 0..35
  const ph = PHASES[Math.floor((block - 1) / 3)];
  const items = [];
  const add = (name, section, sets, reps, notes) => {
    if (items.some((i) => i.name === name)) return false;
    items.push({ name, section, sets, reps, notes: notes ?? null, rest: section === "main" ? ph.rest : null });
    return true;
  };
  const addFirst = (pool, w0, step, off, section, sets, reps, notes) => {
    for (let k = 0; k < pool.length; k++) if (add(pick(pool, w0 + k, step, off), section, sets, reps, notes)) return;
  };

  // Warming-up
  const cardio = pick(P.cardio, w, 1, 0);
  add(cardio, "warmup", 1, CARDIO_TIME[cardio] ?? "5 min");
  for (let k = 0; k < P.dynamic.length; k++) {
    const n = pick(P.dynamic, w + k, 3, 1);
    if (add(n, "warmup", 1, DYN_SIDED.has(n) ? "6 per kant" : n === "Bear crawl" ? "2 × 10 m" : "10")) break;
  }

  // 4 × bovenlichaam
  const reps = (name, base) => (SIDED.has(name) ? `${base} per kant` : base);
  for (const [pool, step, off, accessory] of [[P.vpull, 2, 0, false], [P.hpull, 1, 2, false], [P.push, 3, 0, false], [P.cable, 5, 1, true]]) {
    for (let k = 0; k < pool.length; k++) {
      const n = pick(pool, w + k, step, off);
      if (add(n, "main", ph.sets, reps(n, accessory ? ph.acc : ph.main))) break;
    }
  }
  // 4 × onderlichaam
  for (const [pool, step, off] of [[P.squat, 1, 0], [P.hinge, 2, 1], [P.uni, 3, 0], [P.extra, 4, 2]]) {
    for (let k = 0; k < pool.length; k++) {
      const n = pick(pool, w + k, step, off);
      let r = ph.main, note;
      if (pool === P.uni) r = ph.uniReps;
      if (POWER.has(n)) { r = n === "Kettlebell swing" ? "12-15" : ph.power; note = "Explosief, rustig landen / gecontroleerd terug"; }
      if (CALF.has(n)) r = "15-20";
      if (n === "Leg extension" || n === "Leg curl" || n === "Glute bridge") r = ph.acc;
      if (n === "Trap bar deadlift") note = "Met hexbar";
      if (n === "Sumo squat") note = "Kettlebell of dumbbell";
      if (SIDED.has(n) && !r.includes("per")) r = `${r} per kant`;
      if (add(n, "main", ph.sets, r, note)) break;
    }
  }
  // Buik (2 oefeningen, na de 8 stations)
  for (const off of [0, 5]) {
    for (let k = 0; k < P.core.length; k++) {
      const n = pick(P.core, w + k, 7, off);
      if (n === "Ab wheel rollout" && block < 7) continue;
      const r = TIMED.has(n) ? (n === "Side plank" ? `${ph.core} per kant` : ph.core) : SIDED.has(n) ? "10 per kant" : "12";
      if (add(n, "main", ph.sets, r, "Buik")) break;
    }
  }
  // Stretchen
  addFirst(P.stretchLow, w, 2, 0, "cooldown", 1, "30 s per kant");
  addFirst(P.stretchLow, w, 2, 3, "cooldown", 1, "30 s per kant");
  addFirst(P.stretchUp, w, 1, 0, "cooldown", 1, "30 s");

  const variant = "ABC"[vi];
  return {
    block,
    variant,
    name: `Blok ${block} · Training ${variant}`,
    notes:
      `${ph.name}. Circuit: warming-up, dan 4 stations bovenlichaam, 4 stations onderlichaam en buik. ` +
      `Iedereen start op een station; na de sets × reps doorwisselen naar het volgende station. Daarna samen stretchen.`,
    items,
  };
}

export const ROTATION = Array.from({ length: 12 }, (_, b) => [0, 1, 2].map((v) => workout(b + 1, v))).flat();
export const ROTATION_START = "2026-12-14";
