import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { appSettings, db, functionTests, groupTests, selfReports, strengthTests, testParticipants } from "@/db";
import { currentUser, viewingTrainer } from "./auth";

const KEY = "function_tests_published";

/** Staan de functietesten open voor iedereen? Tot dan ziet alleen de beheerder ze. */
export async function getFunctionTestsPublished() {
  const [s] = await db.select().from(appSettings).where(eq(appSettings.key, KEY)).limit(1);
  return s?.value === "true";
}

export async function setFunctionTestsPublishedValue(value: boolean) {
  const v = value ? "true" : "false";
  await db.insert(appSettings).values({ key: KEY, value: v }).onConflictDoUpdate({ target: appSettings.key, set: { value: v } });
}

/**
 * Mag de huidige sessie de functietesten zien? Ja als ze zijn vrijgegeven, of als de beheerder ingelogd is
 * (ook wanneer die via "Bekijk als cliënt" meekijkt).
 */
export async function canSeeFunctionTests() {
  if (await getFunctionTestsPublished()) return true;
  const u = await currentUser();
  if (u?.role === "trainer" && u.isAdmin) return true;
  const v = await viewingTrainer();
  return !!v?.isAdmin;
}

export async function getFunctionTests(clientId: number) {
  return db.select().from(functionTests).where(eq(functionTests.clientId, clientId)).orderBy(asc(functionTests.date));
}

export async function getSelfReports(clientId: number) {
  return db.select().from(selfReports).where(eq(selfReports.clientId, clientId)).orderBy(asc(selfReports.date));
}

export async function getStrengthTests(clientId: number) {
  return db.select().from(strengthTests).where(eq(strengthTests.clientId, clientId)).orderBy(asc(strengthTests.date), asc(strengthTests.id));
}

/* ---------- Groepsdeelnemers (anoniem, zonder account) ---------- */

export async function getParticipants() {
  const rows = await db.execute(sql`
    SELECT p.id, p.label, p.group_label, p.note, p.active,
           count(t.id)::int AS tests, min(t.date)::text AS first_test, max(t.date)::text AS last_test
    FROM test_participants p LEFT JOIN group_tests t ON t.participant_id = p.id
    GROUP BY p.id ORDER BY p.active DESC, p.group_label NULLS LAST, p.label`);
  return rows.rows as {
    id: number; label: string; group_label: string | null; note: string | null; active: boolean;
    tests: number; first_test: string | null; last_test: string | null;
  }[];
}

export async function getParticipant(id: number) {
  const [p] = await db.select().from(testParticipants).where(eq(testParticipants.id, id)).limit(1);
  return p ?? null;
}

export async function getGroupTests(participantId?: number) {
  const q = db.select().from(groupTests);
  return (participantId == null ? q : q.where(eq(groupTests.participantId, participantId))).orderBy(asc(groupTests.date), asc(groupTests.id));
}

/** Overzicht voor personal en duo: per cliënt de laatste functietest en krachttest. */
export async function getClientTestOverview() {
  const rows = await db.execute(sql`
    SELECT u.id, u.name, tr.name AS trainer_name,
           (SELECT max(date)::text FROM function_tests f WHERE f.client_id = u.id) AS last_function,
           (SELECT count(*)::int FROM function_tests f WHERE f.client_id = u.id) AS function_count,
           (SELECT max(date)::text FROM strength_tests s WHERE s.client_id = u.id) AS last_strength,
           (SELECT count(*)::int FROM strength_tests s WHERE s.client_id = u.id) AS strength_count
    FROM users u LEFT JOIN users tr ON tr.id = u.trainer_id
    WHERE u.role = 'client'
    ORDER BY u.name`);
  return rows.rows as {
    id: number; name: string; trainer_name: string | null;
    last_function: string | null; function_count: number; last_strength: string | null; strength_count: number;
  }[];
}
