import "server-only";
import { asc, eq } from "drizzle-orm";
import { appSettings, db, functionTests, selfReports, strengthTests } from "@/db";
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
