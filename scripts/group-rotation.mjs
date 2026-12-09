// Groepsrooster: 24 schema's, elke training een ander schema (circuit, groepen van max 9).
// Week 1 maandag = schema 1, week 1 dinsdag–woensdag = schema 2, week 1 donderdag–zaterdag = schema 3, week 2 maandag = schema 4, …
// week 8 donderdag–zaterdag = schema 24; daarna begint het weer bij week 1.
// Opbouw per training: warming-up (samen, zonder apparaten) → 4 stations bovenlichaam → 4 stations onderlichaam → buik → stretchen.
// Alleen materiaal dat er is: cable row, lat pulldown, kabelstation, dumbbells, elastieken, yogabal, medicijnbal, box, bankjes,
// bench press/squat station, halters, hexbars, leg extension, hamstring curl, matjes, aquabags/lunge zakken, steps, schijven.
// Elk apparaat zit maar in één station per training. Alle namen moeten bestaan in scripts/exercise-library.mjs.

// Versie van de inhoud: bij een hogere versie vervangt de seed het rooster (zie scripts/seed.mjs).
export const ROTATION_VERSION = "4";

const P = {
  // Bovenlichaam (elk station een eigen apparaat)
  // Tweede bovenlichaam-compound: meestal een verticale trek, soms een tweede duw (zo zit de lat pulldown niet in elke training)
  vpull: ["Lat pulldown", "Seated dumbbell press", "Close grip pulldown", "Push-up", "Single arm pulldown", "Lat pulldown", "Half-kneeling dumbbell press"],
  hpull: ["Seated cable row", "One-arm dumbbell row", "Chest-supported row", "Barbell row", "Seated cable row"], // cable row / dumbbells / halter
  push: ["Dumbbell bench press", "Bench press", "Incline dumbbell press", "Seated dumbbell press", "Floor press", "Push-up"],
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
  "Lat pulldown": "lat", "Close grip pulldown": "lat", "Single arm pulldown": "kabel",
  "Seated cable row": "row",
  "Face pull": "kabel", "Triceps pushdown": "kabel", "Cable curl": "kabel", "Cable fly": "kabel", "Cable lateral raise": "kabel",
  "Leg extension": "legmachine", "Leg curl": "legcurl",
  "Trap bar deadlift": "hexbar", "Barbell row": "halter", "Romanian deadlift": "halter2",
  "Box jump": "box", "Box squat": "box", "Step-up": "step",
};

// Fasen per 2 weken: basis → opbouw → kracht → kracht & explosief.
const PHASES = [
  { name: "Basis & techniek", sets: 3, main: "12-15", acc: "15", uniReps: "10 per been", power: "6", core: "30 s" },
  { name: "Opbouw", sets: 3, main: "10-12", acc: "12-15", uniReps: "10 per been", power: "8", core: "40 s" },
  { name: "Kracht", sets: 4, main: "8-10", acc: "12", uniReps: "8 per been", power: "6", core: "45 s" },
  { name: "Kracht & explosief", sets: 4, main: "6-8", acc: "10-12", uniReps: "8 per been", power: "5", core: "45 s" },
];

const POWER = new Set(["Box jump", "Medicine ball slam", "Squat jump"]);
const TIMED = new Set(["Plank", "Side plank", "Hollow hold", "Mountain climber", "Stir the pot"]);
const SIDED = new Set(["Side plank", "Bird dog", "One-arm dumbbell row", "Half-kneeling dumbbell press", "Single leg Romanian deadlift", "Single arm pulldown"]);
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
  "Floor press": "Met dumbbells op de mat",
  "Single arm pulldown": "Kabelstation, per arm",
};

const pick = (pool, w, step, off) => pool[(w * step + off) % pool.length];

const DAY = { A: "Maandag", B: "Dinsdag–woensdag", C: "Donderdag–zaterdag" };

function workout(week, vi) {
  const block = week;
  const w = (week - 1) * 3 + vi; // 0..23
  const ph = PHASES[Math.floor((week - 1) / 2)];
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
  const pushReps = (n) => (n === "Push-up" ? "max (goede techniek)" : reps(n));
  const m0 = items.length;
  // Compounds (3 boven, 2 onder): squat, hinge, duw, roei, verticale trek of tweede duw
  first(P.squat, 1, 0, (n) => ["main", ph.sets, reps(n)]);
  first(P.hinge, 5, 1, (n) => ["main", ph.sets, reps(n)]);
  first(P.push, 1, 0, (n) => ["main", ph.sets, pushReps(n)]);
  first(P.hpull, 3, 2, (n) => ["main", ph.sets, reps(n)]);
  first(P.vpull, 3, 0, (n) => ["main", ph.sets, pushReps(n)]);
  const compounds = items.splice(m0);
  // Daarna eenbenig en de kleinere oefeningen: kabel/armen, leg extension/curl, kuit of sprong
  first(P.uni, 3, 0, (n) => ["main", ph.sets, /lunge|split|step-up/i.test(n) ? ph.uniReps : reps(n)]);
  first(P.cable, 5, 1, (n) => ["main", ph.sets, reps(n)]);
  first(P.extra, 4, 2, (n) => ["main", ph.sets, POWER.has(n) ? ph.power : n === "Calf raise" ? "15-20" : reps(n)]);
  const rest = items.splice(m0);
  // Compounds eerst, elke training een andere als eerste; explosief (box jump / slam) direct erna, uitgerust.
  const LIGHT = new Set(["Glute bridge", "Swiss ball hamstring curl", "Push-up"]);
  const heavy = compounds.filter((i) => !LIGHT.has(i.name));
  const r = (w * 2) % heavy.length;
  items.push(...heavy.slice(r), ...heavy.slice(0, r), ...compounds.filter((i) => LIGHT.has(i.name)), ...rest.filter((i) => POWER.has(i.name)), ...rest.filter((i) => !POWER.has(i.name)));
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
    name: `Week ${week} · ${DAY[variant]}`,
    day: DAY[variant],
    notes:
      `${ph.name}. Circuit voor max 9 personen: samen warming-up, dan verdeelt de groep zich over de 8 stations ` +
      `(4 boven, 4 onder) plus buik. Na de sets × reps doorwisselen naar het volgende station. Daarna samen stretchen.`,
    items,
  };
}

export const ROTATION = Array.from({ length: 8 }, (_, b) => [0, 1, 2].map((v) => workout(b + 1, v))).flat();
export const ROTATION_START = "2026-12-14";
