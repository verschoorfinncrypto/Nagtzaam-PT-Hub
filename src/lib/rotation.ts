import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { appSettings, db, rotationSlots } from "@/db";
import { getProgramById } from "./data";
import { today } from "./format";
import { rotationFor, type Variant } from "./rotation-rules";

export async function getRotationStart() {
  const [s] = await db.select().from(appSettings).where(eq(appSettings.key, "rotation_start")).limit(1);
  return s?.value ?? "2026-12-14";
}

export async function getRotationSlots() {
  return db.select().from(rotationSlots).orderBy(asc(rotationSlots.block), asc(rotationSlots.variant));
}

export async function getSlot(block: number, variant: Variant) {
  const [s] = await db
    .select()
    .from(rotationSlots)
    .where(and(eq(rotationSlots.block, block), eq(rotationSlots.variant, variant)))
    .limit(1);
  return s ?? null;
}

/** Huidig blok met de drie trainingen (A/B/C) en de variant van vandaag. */
export async function getRotationToday(date = today()) {
  const start = await getRotationStart();
  const r = rotationFor(date, start);
  const slots = (await getRotationSlots()).filter((s) => s.block === r.block);
  const programs = await Promise.all(slots.map(async (s) => ({ variant: s.variant as Variant, program: await getProgramById(s.programId) })));
  return { ...r, start, programs: programs.filter((p) => p.program) as { variant: Variant; program: NonNullable<Awaited<ReturnType<typeof getProgramById>>> }[] };
}
