import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { appSettings, db, rotationSlots } from "@/db";
import { getProgramById } from "./data";
import { today } from "./format";
import { nextTraining, type Variant } from "./rotation-rules";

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

/** Training van vandaag (of de eerstvolgende als er vandaag geen groepstraining is), plus de drie schema's van die week. */
export async function getRotationToday(date = today()) {
  const start = await getRotationStart();
  const n = nextTraining(date, start);
  const slots = (await getRotationSlots()).filter((s) => s.block === n.week);
  const programs = await Promise.all(slots.map(async (s) => ({ variant: s.variant as Variant, program: await getProgramById(s.programId) })));
  const list = programs.filter((p) => p.program) as { variant: Variant; program: NonNullable<Awaited<ReturnType<typeof getProgramById>>> }[];
  return { ...n, start, programs: list, program: list.find((p) => p.variant === n.variant)?.program ?? null };
}

/** Alle trainingen van het rooster met aantal oefeningen, voor het overzicht onder Schema's. */
export async function getRotationOverview() {
  const r = await db.execute(sql`
    select s.block, s.variant, p.id as program_id, p.name,
           (select count(*)::int from program_days d join program_exercises e on e.day_id = d.id where d.program_id = p.id and e.section = 'main') as main,
           (select count(*)::int from program_days d join program_exercises e on e.day_id = d.id where d.program_id = p.id) as total
    from rotation_slots s join programs p on p.id = s.program_id
    order by s.block, s.variant`);
  return r.rows as { block: number; variant: Variant; program_id: number; name: string; main: number; total: number }[];
}

/** Staat het rooster open voor alle trainers? Tot dan ziet alleen de beheerder het. */
export async function getRotationPublished() {
  const [s] = await db.select().from(appSettings).where(eq(appSettings.key, "rotation_published")).limit(1);
  return s?.value === "true";
}

export async function canSeeRotation(user: { isAdmin: boolean }) {
  return user.isAdmin || (await getRotationPublished());
}
