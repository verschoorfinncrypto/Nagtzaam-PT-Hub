/** Regels van het groepsrooster (zonder database, ook bruikbaar in client components). */

export const BLOCKS = 12;
export const WEEKS_PER_BLOCK = 4;
export const VARIANTS = ["A", "B", "C"] as const;
export type Variant = (typeof VARIANTS)[number];

/**
 * Variant per weekdag (0 = zondag). Zo doet wie 2–3x per week traint nooit twee keer dezelfde training:
 * ma-wo-vr = A-B-C, di-do-za = A-C-B, ma-do en di-vr = A-C, ma-wo = A-B. Alleen ma+di, do+vr en wo+za delen een variant.
 */
export const VARIANT_BY_WEEKDAY: Variant[] = ["A", "A", "A", "B", "C", "C", "B"];
export const DAYS_OF_VARIANT: Record<Variant, string> = { A: "ma, di (en zo)", B: "wo, za", C: "do, vr" };

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function diffDays(a: string, b: string) {
  return Math.round((new Date(a + "T12:00:00Z").getTime() - new Date(b + "T12:00:00Z").getTime()) / 86_400_000);
}

/** Welk blok en welke variant gelden op een datum. Voor de start geldt blok 1; na blok 12 begint het rooster opnieuw. */
export function rotationFor(date: string, start: string) {
  const days = Math.max(0, diffDays(date, start));
  const index = Math.floor(days / (7 * WEEKS_PER_BLOCK));
  const block = (index % BLOCKS) + 1;
  const blockStart = addDays(start, index * 7 * WEEKS_PER_BLOCK);
  const blockEnd = addDays(blockStart, 7 * WEEKS_PER_BLOCK - 1);
  // Voor de start: laat de eerste training zien (die van de startdag), niet die van de weekdag van vandaag.
  const weekday = new Date((date < start ? start : date) + "T12:00:00Z").getUTCDay();
  return { block, variant: VARIANT_BY_WEEKDAY[weekday], blockStart, blockEnd, cycle: Math.floor(index / BLOCKS) + 1, started: date >= start };
}

/** Begin- en einddatum van elk blok in de cyclus waarin `date` valt. */
export function blockDates(start: string, date: string) {
  const { cycle } = rotationFor(date, start);
  const cycleStart = addDays(start, (cycle - 1) * BLOCKS * 7 * WEEKS_PER_BLOCK);
  return Array.from({ length: BLOCKS }, (_, i) => {
    const from = addDays(cycleStart, i * 7 * WEEKS_PER_BLOCK);
    return { block: i + 1, from, to: addDays(from, 7 * WEEKS_PER_BLOCK - 1) };
  });
}

/** Blok en variant uit de URL. */
export function parseSlot(params: { block: string; variant: string }) {
  const block = Number(params.block);
  const variant = params.variant.toUpperCase() as Variant;
  if (!Number.isInteger(block) || block < 1 || block > BLOCKS || !VARIANTS.includes(variant)) return null;
  return { block, variant };
}
