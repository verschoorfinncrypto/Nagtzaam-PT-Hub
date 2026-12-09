// Groepsrooster: 12 blokken van 4 weken, elk met training A, B en C (circuit, groepen van max 9).
// Opbouw per training: warming-up (samen, zonder apparaten) → 4 stations bovenlichaam → 4 stations onderlichaam → buik → stretchen.
// Alleen materiaal dat er is: cable row, lat pulldown, kabelstation, dumbbells, elastieken, yogabal, medicijnbal, box, bankjes,
// bench press/squat station, halters, hexbars, leg extension, hamstring curl, matjes, aquabags/lunge zakken, steps, schijven.
// Elk apparaat zit maar in één station per training. Alle namen moeten bestaan in scripts/exercise-library.mjs.

// Versie van de inhoud: bij een hogere versie vervangt de seed het rooster (zie scripts/seed.mjs).
export const ROTATION_VERSION = "2";

const P = {
  // Bovenlichaam (elk station een eigen apparaat)
  vpull: ["Lat pulldown", "Close grip pulldown"], // lat pulldown machine
  hpull: ["Seated cable row", "One-arm dumbbell row", "Seated cable row", "Chest-supported row", "Barbell row"], // cable row / dumbbells / halter
  push: ["Dumbbell bench press", "Seated dumbbell press", "Push-up", "Bench press", "Incline dumbbell press", "Half-kneeling dumbbell press"],
  cable: ["Face pull", "Rear delt fly", "Triceps pushdown", "Cable curl", "Cable fly", "Rear delt fly", "Cable lateral raise", "Biceps curl"], // kabelstation + reverse fly
  // Onderlichaam
  squat: ["Goblet squat", "Sumo squat", "Back squat", "Aquabag squat", "Box squat", "Goblet squat"],
  hinge: ["Romanian deadlift", "Hip thrust", "Trap bar deadlift", "Glute bridge", "Single leg Romanian deadlift", "Swiss ball hamstring curl"],
  uni: ["Lunge", "Split squat", "Step-up", "Reverse lunge", "Bulgarian split squat", "Aquabag reverse lunge", "Lateral lunge", "Walking lunge"],
  extra: ["Leg extension", "Leg curl", "Calf raise", "Box jump", "Medicine ball slam", "Leg curl", "Leg extension", "Calf raise", "Box jump"],
  // Buik (op de mat, met bal of aquabag)
  core: ["Plank", "Dead bug", "Side plank", "Bird dog", "Russian twist", "Reverse crunch", "Mountain climber", "Stir the pot", "McGill curl-up", "Aquabag halo", "Hollow hold"],
  // Warming-up: samen, zonder apparaten
  pulse: ["Jumping jacks", "Mountain climber", "Bear crawl", "Jumping jacks", "Squat jump"],
  dynamic: ["World's greatest stretch", "Lateral band walk", "Band pull-apart", "Cat-camel", "90/90 hip switch", "Monster walk", "Hip hinge met stok"],
  // Stretchen
  stretchLow: ["Hip flexor stretch half-kneeling", "Hamstring stretch liggend", "Pigeon stretch", "Quadriceps stretch staand", "Figure 4 stretch", "Kuitstretch tegen muur", "Adductor rockback"],
  stretchUp: ["Child's pose", "Pec stretch in deuropening", "Cross-body shoulder stretch", "Open book", "Thread the needle"],
};

// Welk apparaat een oefening bezet; twee stations mogen niet hetzelfde apparaat gebruiken.
const STATION = {
  "Bench press": "rek", "Back squat": "rek",
  "Lat pulldown": "lat", "Close grip pulldown": "lat",
  "Seated cable row": "row",
  "Face pull": "kabel", "Triceps pushdown": "kabel", "Cable curl": "kabel", "Cable fly": "kabel", "Cable lateral raise": "kabel",
  "Leg extension": "legmachine", "Leg curl": "legcurl",
  "Trap bar deadlift": "hexbar", "Barbell row": "halter", "Romanian deadlift": "halter2",
  "Box jump": "box", "Box squat": "box", "Step-up": "step",
};

// Fasen per 3 blokken: basis → opbouw → kracht → kracht & explosief.
const PHASES = [
  { name: "Basis & techniek", sets: 3, main: "12-15", acc: "15", uniReps: "10 per been", power: "6", core: "30 s" },
  { name: "Opbouw", sets: 3, main: "10-12", acc: "12-15", uniReps: "10 per been", power: "8", core: "40 s" },
  { name: "Kracht", sets: 4, main: "8-10", acc: "12", uniReps: "8 per been", power: "6", core: "45 s" },
  { name: "Kracht & explosief", sets: 4, main: "6-8", acc: "10-12", uniReps: "8 per been", power: "5", core: "45 s" },
];

const POWER = new Set(["Box jump", "Medicine ball slam", "Squat jump"]);
const TIMED = new Set(["Plank", "Side plank", "Hollow hold", "Mountain climber", "Stir the pot"]);
const SIDED = new Set(["Side plank", "Bird dog", "One-arm dumbbell row", "Half-kneeling dumbbell press", "Single leg Romanian deadlift"]);
const ACC = new Set(["Leg extension", "Leg curl", "Glute bridge", "Swiss ball hamstring curl", "Face pull", "Rear delt fly", "Triceps pushdown", "Cable curl", "Cable fly", "Cable lateral raise", "Biceps curl"]);
const NOTES = {
  "Sumo squat": "Met dumbbell",
  "Goblet squat": "Met dumbbell",
  "Trap bar deadlift": "Met hexbar",
  "Romanian deadlift": "Met halter of dumbbells",
  "Hip thrust": "Rug tegen bankje, halter of dumbbell op de heup",
  "Aquabag squat": "Aquabag of lunge zak",
  "Aquabag reverse lunge": "Aquabag of lunge zak",
  "Swiss ball hamstring curl": "Op de yogabal",
  "Russian twist": "Met medicijnbal",
  "Stir the pot": "Onderarmen op de yogabal",
  "Medicine ball slam": "Explosief",
  "Box jump": "Explosief, zacht landen, eraf stappen",
  "Calf raise": "Op een step, eventueel met dumbbell",
  "Rear delt fly": "Met dumbbells (reverse fly)",
  "Bulgarian split squat": "Achterste voet op een bankje",
};

const pick = (pool, w, step, off) => pool[(w * step + off) % pool.length];

function workout(block, vi) {
  const w = (block - 1) * 3 + vi; // 0..35
  const ph = PHASES[Math.floor((block - 1) / 3)];
  const items = [];
  const used = new Set();
  const add = (name, section, sets, reps, notes) => {
    if (items.some((i) => i.name === name)) return false;
    const st = STATION[name];
    if (st && used.has(st)) return false;
    if (st) used.add(st);
    items.push({ name, section, sets, reps, notes: notes ?? NOTES[name] ?? null, rest: null });
    return true;
  };
  const first = (pool, step, off, make) => {
    for (let k = 0; k < pool.length; k++) {
      const n = pick(pool, w + k, step, off);
      const [section, sets, reps] = make(n);
      if (add(n, section, sets, reps)) return;
    }
  };

  // Warming-up: samen, 2 oefeningen
  first(P.pulse, 1, 0, (n) => ["warmup", 1, n === "Bear crawl" ? "2 × 10 m" : n === "Squat jump" ? "10" : "45 s"]);
  first(P.dynamic, 3, 1, (n) => ["warmup", 1, ["World's greatest stretch", "90/90 hip switch", "Lateral band walk", "Monster walk"].includes(n) ? "6 per kant" : "10"]);

  const reps = (n) => (SIDED.has(n) ? `${ACC.has(n) ? ph.acc : ph.main} per kant` : ACC.has(n) ? ph.acc : ph.main);
  // 4 stations bovenlichaam
  first(P.vpull, 1, 0, (n) => ["main", ph.sets, reps(n)]);
  first(P.hpull, 1, 2, (n) => ["main", ph.sets, reps(n)]);
  first(P.push, 1, 0, (n) => ["main", ph.sets, n === "Push-up" ? "max (goede techniek)" : reps(n)]);
  first(P.cable, 5, 1, (n) => ["main", ph.sets, reps(n)]);
  // 4 stations onderlichaam
  first(P.squat, 1, 0, (n) => ["main", ph.sets, reps(n)]);
  first(P.hinge, 5, 1, (n) => ["main", ph.sets, reps(n)]);
  first(P.uni, 3, 0, (n) => ["main", ph.sets, /lunge|split|step-up/i.test(n) ? ph.uniReps : reps(n)]);
  first(P.extra, 4, 2, (n) => ["main", ph.sets, POWER.has(n) ? ph.power : n === "Calf raise" ? "15-20" : reps(n)]);
  // Buik: 2 oefeningen
  for (const off of [0, 5]) {
    first(P.core, 7, off, (n) => ["main", ph.sets, TIMED.has(n) ? (n === "Side plank" ? `${ph.core} per kant` : ph.core) : SIDED.has(n) ? "10 per kant" : n === "Russian twist" ? "20" : "12"]);
    items[items.length - 1].notes = [NOTES[items[items.length - 1].name], "Buik"].filter(Boolean).join(" · ");
  }
  // Stretchen
  first(P.stretchLow, 2, 0, () => ["cooldown", 1, "30 s per kant"]);
  first(P.stretchLow, 2, 3, () => ["cooldown", 1, "30 s per kant"]);
  first(P.stretchUp, 1, 0, (n) => ["cooldown", 1, n === "Child's pose" ? "45 s" : "30 s per kant"]);

  const variant = "ABC"[vi];
  return {
    block,
    variant,
    name: `Blok ${block} · Training ${variant}`,
    notes:
      `${ph.name}. Circuit voor max 9 personen: samen warming-up, dan verdeelt de groep zich over de 8 stations ` +
      `(4 boven, 4 onder) plus buik. Na de sets × reps doorwisselen naar het volgende station. Daarna samen stretchen.`,
    items,
  };
}

export const ROTATION = Array.from({ length: 12 }, (_, b) => [0, 1, 2].map((v) => workout(b + 1, v))).flat();
export const ROTATION_START = "2026-12-14";
