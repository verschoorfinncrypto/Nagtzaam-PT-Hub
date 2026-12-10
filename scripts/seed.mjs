// Idempotent: vult en actualiseert de oefenbibliotheek (scripts/exercise-library.mjs) en maakt het eerste traineraccount aan
// (uit TRAINER_EMAIL / TRAINER_NAME / TRAINER_PASSWORD) zolang er nog geen gebruikers zijn.
import bcrypt from "bcryptjs";
import pg from "pg";
import { EXERCISE_LIBRARY } from "./exercise-library.mjs";
import { ROTATION, ROTATION_START, ROTATION_VERSION } from "./group-rotation.mjs";

const url = process.env.DATABASE_URL;
const local = /localhost|127\.0\.0\.1|\.railway\.internal|sslmode=disable/.test(url ?? "");
const pool = new pg.Pool({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });

try {
  // Bibliotheek: nieuwe oefeningen toevoegen, bestaande bibliotheekoefeningen bijwerken.
  const L = EXERCISE_LIBRARY;
  const res = await pool.query(
    `INSERT INTO exercises (name, category, region, equipment, purpose, level, muscles, cues, built_in)
     SELECT * , true FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::int[], $7::text[], $8::text[])
     ON CONFLICT (name) DO UPDATE SET
       category = EXCLUDED.category, region = EXCLUDED.region, equipment = EXCLUDED.equipment,
       purpose = EXCLUDED.purpose, level = EXCLUDED.level, muscles = EXCLUDED.muscles,
       cues = EXCLUDED.cues, built_in = true`,
    ["name", "category", "region", "equipment", "purpose", "level", "muscles", "cues"].map((k) => L.map((e) => e[k])),
  );
  console.log(`Oefenbibliotheek: ${res.rowCount} oefeningen bijgewerkt.`);

  const { rows } = await pool.query("SELECT count(*)::int AS n FROM users");
  const { TRAINER_EMAIL, TRAINER_NAME, TRAINER_PASSWORD } = process.env;
  if (rows[0].n === 0) {
    if (TRAINER_EMAIL && TRAINER_PASSWORD) {
      if (TRAINER_PASSWORD.length < 10) throw new Error("TRAINER_PASSWORD moet minstens 10 tekens zijn.");
      const hash = await bcrypt.hash(TRAINER_PASSWORD, 12);
      await pool.query(
        "INSERT INTO users (email, name, password_hash, role, is_admin) VALUES ($1, $2, $3, 'trainer', true)",
        [TRAINER_EMAIL.trim().toLowerCase(), TRAINER_NAME?.trim() || "Trainer", hash],
      );
      console.log(`Eerste trainer aangemaakt: ${TRAINER_EMAIL}`);
    } else {
      console.warn("Nog geen gebruikers. Zet TRAINER_EMAIL en TRAINER_PASSWORD om de eerste trainer aan te maken.");
    }
  }
  // Beheerder: precies één trainer, op basis van ADMIN_EMAIL (of anders TRAINER_EMAIL).
  const adminEmail = (process.env.ADMIN_EMAIL || process.env.TRAINER_EMAIL || "").trim().toLowerCase();
  if (adminEmail) {
    const r = await pool.query(
      "UPDATE users SET is_admin = (lower(email) = $1) WHERE role = 'trainer' RETURNING email, is_admin",
      [adminEmail],
    );
    const admin = r.rows.find((x) => x.is_admin);
    console.log(admin ? `Beheerder: ${admin.email}` : `Let op: geen trainer met e-mail ${adminEmail}; er is nu geen beheerder.`);
  }
  // Groepsrooster: één keer inladen; daarna beheert de trainer het in de hub.
  await pool.query("INSERT INTO app_settings (key, value) VALUES ('rotation_start', $1) ON CONFLICT (key) DO NOTHING", [ROTATION_START]);
  // Nieuwe versie van de rooster-inhoud: oude trainingen vervangen (gelogde trainingen blijven bewaard).
  const { rows: ver } = await pool.query("SELECT value FROM app_settings WHERE key = 'rotation_version'");
  if ((ver[0]?.value ?? "1") !== ROTATION_VERSION) {
    const del = await pool.query("DELETE FROM programs WHERE id IN (SELECT program_id FROM rotation_slots)");
    if (del.rowCount) console.log(`Groepsrooster vervangen door versie ${ROTATION_VERSION} (${del.rowCount} oude trainingen weg).`);
  }
  // Eenmalig: 4 sets → 3 sets in de bestaande groepsschema's, zonder andere aanpassingen uit de hub te overschrijven.
  const { rows: s3 } = await pool.query("SELECT 1 FROM app_settings WHERE key = 'rotation_sets3'");
  if (!s3.length) {
    const up = await pool.query(
      "UPDATE program_exercises SET sets = 3 WHERE sets = 4 AND day_id IN (SELECT d.id FROM program_days d JOIN rotation_slots s ON s.program_id = d.program_id)",
    );
    await pool.query("INSERT INTO app_settings (key, value) VALUES ('rotation_sets3', 'true') ON CONFLICT (key) DO NOTHING");
    if (up.rowCount) console.log(`Groepsschema's: ${up.rowCount} oefeningen van 4 naar 3 sets.`);
  }
  const { rows: slots } = await pool.query("SELECT count(*)::int AS n FROM rotation_slots");
  const { rows: tr } = await pool.query("SELECT id FROM users WHERE role = 'trainer' ORDER BY is_admin DESC, id LIMIT 1");
  if (slots[0].n === 0 && tr[0]) {
    const { rows: ex } = await pool.query("SELECT id, name FROM exercises");
    const id = new Map(ex.map((e) => [e.name, e.id]));
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const w of ROTATION) {
        const p = await client.query(
          "INSERT INTO programs (client_id, group_id, trainer_id, name, notes, active) VALUES (NULL, NULL, $1, $2, $3, true) RETURNING id",
          [tr[0].id, w.name, w.notes],
        );
        const d = await client.query("INSERT INTO program_days (program_id, name, position) VALUES ($1, $2, 0) RETURNING id", [p.rows[0].id, w.day]);
        for (const [pos, it] of w.items.entries()) {
          if (!id.has(it.name)) throw new Error(`Oefening ontbreekt in de bibliotheek: ${it.name}`);
          await client.query(
            "INSERT INTO program_exercises (day_id, exercise_id, section, position, sets, reps, rest, notes) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
            [d.rows[0].id, id.get(it.name), it.section, pos, it.sets, it.reps, it.rest, it.notes],
          );
        }
        await client.query("INSERT INTO rotation_slots (block, variant, program_id) VALUES ($1, $2, $3)", [w.block, w.variant, p.rows[0].id]);
      }
      await client.query(
        "INSERT INTO app_settings (key, value) VALUES ('rotation_version', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
        [ROTATION_VERSION],
      );
      await client.query("COMMIT");
      console.log(`Groepsrooster ingeladen: ${ROTATION.length} trainingen.`);
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  }
  console.log("Seed klaar.");
} catch (err) {
  console.error("Seed mislukt:", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
