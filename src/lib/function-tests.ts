// Functietesten zonder apparatuur (alleen een stoel, een stopwatch en een meetlint of afgemeten gang),
// uit de OARSI-set voor heup- en knieartrose (Dobson e.a. 2013). Gedeeld door server en client.

export type TestKey = "chairStand" | "tugSec" | "walk40Sec" | "walk6minM";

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
