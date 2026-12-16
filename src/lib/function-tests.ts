// Functietesten: vier testen uit de OARSI-set voor heup- en knieartrose (Dobson e.a. 2013), met alleen een stoel,
// stopwatch en afgemeten gang, plus handknijpkracht met een dynamometer. Gedeeld door server en client.

export type TestKey = "chairStand" | "tugSec" | "walk40Sec" | "walk6minM" | "gripLeftKg" | "gripRightKg";

export type TestDef = {
  key: TestKey;
  label: string;
  short: string;
  unit: string;
  /** Invoer: geheel getal of één decimaal. */
  step: "1" | "0.1";
  min: number;
  max: number;
  higherIsBetter: boolean;
  what: string;
  how: string;
};

const GRIP_HOW =
  "Zittend, rug tegen de leuning, bovenarm langs het lichaam, elleboog in 90 graden, pols recht. Zet de handgreep in de tweede stand. 3 pogingen per hand, om en om, met even rust ertussen. Moedig aan en noteer de beste poging.";

export const TESTS: TestDef[] = [
  {
    key: "chairStand",
    label: "30 seconden stoeltest",
    short: "Stoeltest",
    unit: "keer",
    step: "1",
    min: 0,
    max: 60,
    higherIsBetter: true,
    what: "Beenkracht en opstaan.",
    how: "Stoel zonder armleuningen tegen de muur. Armen gekruist voor de borst. Tel hoe vaak de cliënt in 30 seconden helemaal gaat staan en weer zit. Eerst 1 à 2 keer oefenen.",
  },
  {
    key: "tugSec",
    label: "Timed Up and Go",
    short: "TUG",
    unit: "s",
    step: "0.1",
    min: 2,
    max: 120,
    higherIsBetter: false,
    what: "Opstaan, lopen, keren en gaan zitten.",
    how: "Start zittend met de rug tegen de leuning. Op 'start': opstaan, zo snel als veilig kan 3 meter lopen, omdraaien, teruglopen en gaan zitten. Tijd tot de rug weer de leuning raakt.",
  },
  {
    key: "walk40Sec",
    label: "40 meter snelle looptest",
    short: "40 m looptest",
    unit: "s",
    step: "0.1",
    min: 10,
    max: 300,
    higherIsBetter: false,
    what: "Loopsnelheid over korte afstand.",
    how: "Markeer 10 meter. De cliënt loopt zo snel als veilig kan (niet rennen) 4 × 10 meter heen en terug. Tijd voor de hele 40 meter, keren inbegrepen. De hub rekent de snelheid uit.",
  },
  {
    key: "walk6minM",
    label: "6 minuten wandeltest",
    short: "6 min wandeltest",
    unit: "m",
    step: "1",
    min: 10,
    max: 1000,
    higherIsBetter: true,
    what: "Uithoudingsvermogen bij wandelen.",
    how: "Zo ver mogelijk wandelen in 6 minuten, heen en weer over een vaste afstand (bijv. 20 meter). Stilstaan mag, de tijd loopt door. Noteer de totale afstand.",
  },
  {
    key: "gripLeftKg",
    label: "Handknijpkracht links",
    short: "Knijpkracht L",
    unit: "kg",
    step: "0.1",
    min: 1,
    max: 100,
    higherIsBetter: true,
    what: "Algemene kracht, gemeten aan de linkerhand.",
    how: GRIP_HOW,
  },
  {
    key: "gripRightKg",
    label: "Handknijpkracht rechts",
    short: "Knijpkracht R",
    unit: "kg",
    step: "0.1",
    min: 1,
    max: 100,
    higherIsBetter: true,
    what: "Algemene kracht, gemeten aan de rechterhand.",
    how: GRIP_HOW,
  },
];

export function testDef(key: TestKey) {
  return TESTS.find((t) => t.key === key)!;
}

/** Snelheid in m/s uit de tijd voor 40 meter. */
export function speed40(sec: number) {
  return Math.round((40 / sec) * 100) / 100;
}

export function formatTest(key: TestKey, v: number) {
  const d = testDef(key);
  const n = d.step === "1" ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
  return `${n} ${d.unit}`;
}

/** Hoe gaat het vergeleken met de start? (Patient Global Impression of Change, 7 punten.) */
export const CHANGE_OPTIONS: { value: number; label: string }[] = [
  { value: 3, label: "Heel veel beter" },
  { value: 2, label: "Veel beter" },
  { value: 1, label: "Een beetje beter" },
  { value: 0, label: "Geen verschil" },
  { value: -1, label: "Een beetje slechter" },
  { value: -2, label: "Veel slechter" },
  { value: -3, label: "Heel veel slechter" },
];

export function changeLabel(v: number | null) {
  return v == null ? null : CHANGE_OPTIONS.find((o) => o.value === v)?.label ?? null;
}

/** Na zoveel dagen is een hertest aan de beurt. */
export const RETEST_DAYS = 56;

/* ---------- Krachttesten (personal en duo trajecten) ---------- */

export type StrengthKind = "rm" | "reps" | "dyn";

export const STRENGTH_KINDS: { kind: StrengthKind; label: string; short: string; suggestions: string[]; how: string }[] = [
  {
    kind: "rm",
    label: "3RM of 5RM",
    short: "RM-test",
    suggestions: ["Back squat", "Front squat", "Trap bar deadlift", "Deadlift", "Bench press", "Overhead press", "Bent-over row", "Hip thrust"],
    how: "Warming-up met oplopende sets. Zoek het zwaarste gewicht dat 3 of 5 keer lukt met goede techniek. Hooguit 3 à 4 pogingen, met 3 tot 5 minuten rust. De hub schat de 1RM met de formule van Epley.",
  },
  {
    kind: "reps",
    label: "Herhalingen tot falen",
    short: "Herhalingen",
    suggestions: ["Push-ups", "Pull-ups", "Chin-ups", "Inverted row", "Dips"],
    how: "Zoveel mogelijk volledige herhalingen met goede techniek, zonder pauze. Spreek vooraf af wat telt, bijvoorbeeld borst tot een vuist van de grond bij push-ups en kin boven de stang bij pull-ups.",
  },
  {
    kind: "dyn",
    label: "Kracht per spiergroep (dynamometer)",
    short: "Dynamometer",
    suggestions: ["Quadriceps", "Hamstrings", "Heupabductoren", "Heupadductoren"],
    how: "Steeds dezelfde houding en dezelfde plek van het apparaat. Per kant 3 pogingen van 3 à 5 seconden maximaal duwen of trekken, met even rust. Noteer per kant de beste poging, in dezelfde eenheid als de vorige keer.",
  },
];

export function strengthKind(kind: string) {
  return STRENGTH_KINDS.find((k) => k.kind === kind);
}

/** Geschatte 1RM (Epley): gewicht × (1 + herhalingen / 30), afgerond op 0,5 kg. */
export function epley1RM(weightKg: number, reps: number) {
  return Math.round(weightKg * (1 + reps / 30) * 2) / 2;
}

/** Verschil tussen links en rechts in procenten van de sterkste kant. */
export function asymmetryPct(left: number, right: number) {
  const max = Math.max(left, right);
  return max > 0 ? Math.round((Math.abs(left - right) / max) * 100) : 0;
}

/** Vanaf dit verschil tussen links en rechts tonen we een waarschuwing. */
export const ASYMMETRY_ALERT_PCT = 10;

export function nl(v: number, decimals = 1) {
  const r = Math.round(v * 10 ** decimals) / 10 ** decimals;
  return String(r).replace(".", ",");
}
