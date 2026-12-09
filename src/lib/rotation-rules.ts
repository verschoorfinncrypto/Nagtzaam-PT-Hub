/** Regels van het groepsrooster (zonder database, ook bruikbaar in client components). */

/**
 * 24 schema's, elke training een ander schema:
 * week 1 maandag = schema 1, week 1 dinsdag–woensdag = schema 2, week 1 donderdag–zaterdag = schema 3,
 * week 2 maandag = schema 4, … week 8 donderdag–zaterdag = schema 24. Week 9 is weer week 1.
 * In de database: block = week (1–8), variant = A (maandag), B (dinsdag–woensdag), C (donderdag–zaterdag).
 */
export const WEEKS = 8;
export const VARIANTS = ["A", "B", "C"] as const;
export type Variant = (typeof VARIANTS)[number];

export const DAY_LABEL: Record<Variant, string> = { A: "Maandag", B: "Dinsdag–woensdag", C: "Donderdag–zaterdag" };
/** Variant per weekdag (0 = zondag). Vrijdag en zondag: geen groepstraining. */
export const VARIANT_BY_WEEKDAY: (Variant | null)[] = [null, "A", "B", "B", "C", null, "C"];
export const WEEKDAY = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];

export function schemaNumber(week: number, variant: Variant) {
  return (week - 1) * VARIANTS.length + VARIANTS.indexOf(variant) + 1;
}
export function slotName(week: number, variant: Variant) {
  return `Week ${week} · ${DAY_LABEL[variant]}`;
}

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function diffDays(a: string, b: string) {
  return Math.round((new Date(a + "T12:00:00Z").getTime() - new Date(b + "T12:00:00Z").getTime()) / 86_400_000);
}
function weekday(iso: string) {
  return new Date(iso + "T12:00:00Z").getUTCDay();
}

/** Week en schema op een datum. Voor de start telt de startdatum. variant is null op vrijdag en zondag. */
export function rotationFor(date: string, start: string) {
  const day = date < start ? start : date;
  const index = Math.floor(diffDays(day, start) / 7);
  const week = (index % WEEKS) + 1;
  const weekStart = addDays(start, index * 7);
  const variant = VARIANT_BY_WEEKDAY[weekday(day)];
  return {
    date: day,
    week,
    variant,
    weekStart,
    weekEnd: addDays(weekStart, 6),
    cycle: Math.floor(index / WEEKS) + 1,
    started: date >= start,
  };
}

/** Eerstvolgende dag (vandaag meegeteld) met groepstraining. */
export function nextTraining(date: string, start: string) {
  let d = date < start ? start : date;
  for (let i = 0; i < 7; i++) {
    const r = rotationFor(d, start);
    if (r.variant) return { ...r, variant: r.variant, isToday: d === date };
    d = addDays(d, 1);
  }
  throw new Error("Geen trainingsdag gevonden");
}

/** Data van de 8 weken in de ronde waarin `date` valt. */
export function cycleWeeks(start: string, date: string) {
  const { cycle } = rotationFor(date, start);
  const from0 = addDays(start, (cycle - 1) * WEEKS * 7);
  return Array.from({ length: WEEKS }, (_, i) => {
    const from = addDays(from0, i * 7);
    return { week: i + 1, from, to: addDays(from, 6) };
  });
}

/** Week en variant uit de URL (/rooster/[week]/[variant]). */
export function parseSlot(params: { block: string; variant: string }) {
  const block = Number(params.block);
  const variant = params.variant.toUpperCase() as Variant;
  if (!Number.isInteger(block) || block < 1 || block > WEEKS || !VARIANTS.includes(variant)) return null;
  return { block, variant };
}
