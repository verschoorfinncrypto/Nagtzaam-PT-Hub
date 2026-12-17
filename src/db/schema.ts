import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["trainer", "client"] }).notNull(),
  /** Beheerder van de trainers (toevoegen, verwijderen, wachtwoord resetten). Wordt bij elke start gezet vanuit ADMIN_EMAIL of TRAINER_EMAIL. */
  isAdmin: boolean("is_admin").notNull().default(false),
  trainerId: integer("trainer_id").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
  goal: text("goal"),
  /** Herkomst van een cliënt: doorgestroomd vanuit de fysiotherapie of van buiten. */
  source: text("source", { enum: ["fysio", "extern"] }),
  /** Voor referentiewaarden bij metingen. */
  sex: text("sex", { enum: ["m", "v"] }),
  birthYear: integer("birth_year"),
  heightCm: doublePrecision("height_cm"),
  /** Versie van de algemene voorwaarden die de gebruiker heeft geaccepteerd, en wanneer. */
  termsVersion: text("terms_version"),
  termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Eenmalige links: uitnodiging (wachtwoord aanmaken) of wachtwoord vergeten. Alleen de hash van de token wordt bewaard. */
export const invites = pgTable("invites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  purpose: text("purpose", { enum: ["invite", "reset"] }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull().default("Overig"),
  /** Lichaamsregio waar de oefening vooral op aangrijpt (Knie, Heup, Schouder, …). */
  region: text("region"),
  /** Benodigd materiaal (Lichaamsgewicht, Dumbbell, Elastiek, …). */
  equipment: text("equipment"),
  /** "revalidatie", "kracht" of "beide". */
  purpose: text("purpose", { enum: ["revalidatie", "kracht", "beide"] }),
  /** 1 = basis, 2 = gevorderd, 3 = zwaar/complex. */
  level: integer("level"),
  muscles: text("muscles"),
  cues: text("cues"),
  /** Vaste uitlegvideo (https). Leeg = de app linkt naar YouTube-zoekresultaten voor deze oefening. */
  videoUrl: text("video_url"),
  /** true voor oefeningen uit de meegeleverde bibliotheek; die worden bij elke start bijgewerkt. */
  builtIn: boolean("built_in").notNull().default(false),
});

export const groups = pgTable("groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** Vast moment, vrije tekst, bijv. "di 18:00". */
  schedule: text("schedule"),
  trainerId: integer("trainer_id").references(() => users.id, { onDelete: "set null" }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const groupMembers = pgTable(
  "group_members",
  {
    groupId: integer("group_id").notNull().references(() => groups.id, { onDelete: "cascade" }),
    clientId: integer("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.clientId] })],
);

export const programs = pgTable(
  "programs",
  {
    id: serial("id").primaryKey(),
    /** Schema van een cliënt, of (bij groupId) het groepsschema zonder cliënt. */
    clientId: integer("client_id").references(() => users.id, { onDelete: "cascade" }),
    groupId: integer("group_id").references((): AnyPgColumn => groups.id, { onDelete: "cascade" }),
    trainerId: integer("trainer_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    notes: text("notes"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("programs_client_idx").on(t.clientId)],
);

export const programDays = pgTable("program_days", {
  id: serial("id").primaryKey(),
  programId: integer("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
});

export const programExercises = pgTable("program_exercises", {
  id: serial("id").primaryKey(),
  dayId: integer("day_id").notNull().references(() => programDays.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id, { onDelete: "restrict" }),
  /** Blok binnen de trainingsdag. */
  section: text("section", { enum: ["warmup", "main", "cooldown"] }).notNull().default("main"),
  position: integer("position").notNull().default(0),
  sets: integer("sets").notNull().default(3),
  reps: text("reps").notNull().default("8"),
  /** Voorgeschreven RPE, bijv. "7" of "7-8". */
  rpe: text("rpe"),
  /** Voorgeschreven rust tussen sets, bijv. "90 s" of "2 min". */
  rest: text("rest"),
  /** Pijngrens tijdens de oefening, bijv. "max 3/10". */
  painLimit: text("pain_limit"),
  /** Optioneel voorgeschreven belasting; leeg = cliënt kiest zelf tijdens het trainen. */
  load: text("load"),
  notes: text("notes"),
});

export const workouts = pgTable(
  "workouts",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    title: text("title").notNull(),
    programDayId: integer("program_day_id").references(() => programDays.id, { onDelete: "set null" }),
    rpe: integer("rpe"),
    /** Check-in na de training: pijn 0–10 (NRS) en gevoel 1–5. */
    pain: integer("pain"),
    feeling: integer("feeling"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("workouts_client_date_idx").on(t.clientId, t.date)],
);

export const workoutSets = pgTable(
  "workout_sets",
  {
    id: serial("id").primaryKey(),
    workoutId: integer("workout_id").notNull().references(() => workouts.id, { onDelete: "cascade" }),
    exerciseId: integer("exercise_id").notNull().references(() => exercises.id, { onDelete: "restrict" }),
    position: integer("position").notNull().default(0),
    setNumber: integer("set_number").notNull(),
    reps: integer("reps").notNull(),
    weight: doublePrecision("weight").notNull().default(0),
  },
  (t) => [index("workout_sets_workout_idx").on(t.workoutId)],
);

export const bodyWeights = pgTable(
  "body_weights",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    weightKg: doublePrecision("weight_kg"),
    bmi: doublePrecision("bmi"),
    fatPct: doublePrecision("fat_pct"),
    visceralFat: doublePrecision("visceral_fat"),
    muscleKg: doublePrecision("muscle_kg"),
    boneKg: doublePrecision("bone_kg"),
    waterPct: doublePrecision("water_pct"),
    bmr: integer("bmr"),
    metabolicAge: integer("metabolic_age"),
    waistCm: doublePrecision("waist_cm"),
    hipCm: doublePrecision("hip_cm"),
    note: text("note"),
  },
  (t) => [uniqueIndex("body_weights_client_date_uq").on(t.clientId, t.date)],
);

/**
 * Groepsrooster: 24 schema's over 8 weken (block = week, variant A = maandag, B = dinsdag–woensdag, C = donderdag–zaterdag)
 * (zie src/lib/rotation.ts). Een rij wijst naar het schema (programs zonder cliënt en zonder groep).
 */
export const rotationSlots = pgTable(
  "rotation_slots",
  {
    id: serial("id").primaryKey(),
    block: integer("block").notNull(),
    variant: text("variant", { enum: ["A", "B", "C"] }).notNull(),
    programId: integer("program_id")
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("rotation_slots_block_variant_uq").on(t.block, t.variant)],
);

/** Losse instellingen van de praktijk, zoals de startdatum van het groepsrooster. */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/**
 * Functietesten (OARSI-testen plus handknijpkracht), afgenomen en ingevuld door een trainer.
 * Eén rij per cliënt per dag; lege velden = test niet gedaan. Definities in src/lib/function-tests.ts.
 */
export const functionTests = pgTable(
  "function_tests",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    chairStand: integer("chair_stand"),
    tugSec: doublePrecision("tug_sec"),
    walk40Sec: doublePrecision("walk40_sec"),
    walk6minM: integer("walk6min_m"),
    gripLeftKg: doublePrecision("grip_left_kg"),
    gripRightKg: doublePrecision("grip_right_kg"),
    aid: text("aid"),
    note: text("note"),
    trainerId: integer("trainer_id").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("function_tests_client_date_uq").on(t.clientId, t.date)],
);

/**
 * Deelnemers aan de groepstrainingen voor de functietesten. Geen account en niet gekoppeld aan een cliënt:
 * alleen een herkenbaar label (bijv. initialen of een nummer) zodat de voortgang te volgen is.
 */
export const testParticipants = pgTable("test_participants", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  /** Groepsuur, vrije tekst, bijv. "ma 9:00". */
  groupLabel: text("group_label"),
  note: text("note"),
  active: boolean("active").notNull().default(true),
  createdBy: integer("created_by").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Functietesten van een groepsdeelnemer, zelfde testen als bij cliënten plus pijn op de testdag. */
export const groupTests = pgTable(
  "group_tests",
  {
    id: serial("id").primaryKey(),
    participantId: integer("participant_id").notNull().references(() => testParticipants.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    chairStand: integer("chair_stand"),
    tugSec: doublePrecision("tug_sec"),
    walk40Sec: doublePrecision("walk40_sec"),
    walk6minM: integer("walk6min_m"),
    gripLeftKg: doublePrecision("grip_left_kg"),
    gripRightKg: doublePrecision("grip_right_kg"),
    pain: integer("pain"),
    aid: text("aid"),
    note: text("note"),
    trainerId: integer("trainer_id").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("group_tests_participant_date_uq").on(t.participantId, t.date)],
);

/**
 * Krachttesten voor personal en duo trajecten, ingevuld door een trainer. Meerdere per dag mogelijk.
 * kind: "rm" (3RM/5RM: reps + weightKg), "reps" (herhalingen tot falen: reps), "dyn" (dynamometer: left/right + unit).
 */
export const strengthTests = pgTable(
  "strength_tests",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    kind: text("kind").notNull(),
    exercise: text("exercise").notNull(),
    reps: integer("reps"),
    weightKg: doublePrecision("weight_kg"),
    left: doublePrecision("left_value"),
    right: doublePrecision("right_value"),
    unit: text("unit"),
    note: text("note"),
    trainerId: integer("trainer_id").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("strength_tests_client_idx").on(t.clientId, t.date)],
);

/** Subjectieve ervaring, ingevuld door de cliënt zelf: pijn afgelopen week en hoe het gaat vergeleken met de start. */
export const selfReports = pgTable(
  "self_reports",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    painWeek: integer("pain_week"),
    change: integer("change"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("self_reports_client_date_uq").on(t.clientId, t.date)],
);

export type User = typeof users.$inferSelect;
export type FunctionTest = typeof functionTests.$inferSelect;
export type StrengthTest = typeof strengthTests.$inferSelect;
export type TestParticipant = typeof testParticipants.$inferSelect;
export type GroupTest = typeof groupTests.$inferSelect;
export type SelfReport = typeof selfReports.$inferSelect;
