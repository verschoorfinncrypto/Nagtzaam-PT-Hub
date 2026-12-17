import Link from "next/link";
import type { FunctionTest, SelfReport } from "@/db";
import { deleteFunctionTest, deleteGroupTest, deleteSelfReport, saveFunctionTest, saveGroupTest, saveSelfReport } from "@/lib/actions";
import { shortDate, today } from "@/lib/format";
import { CHANGE_OPTIONS, changeLabel, formatTest, RETEST_DAYS, speed40, TESTS, type TestDef, type TestKey } from "@/lib/function-tests";
import { ActionForm } from "./ActionForm";
import { LineChart } from "./charts";

const AIDS = ["Wandelstok", "Krukken", "Rollator", "Anders"];

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b + "T12:00:00Z").getTime() - new Date(a + "T12:00:00Z").getTime()) / 86400000);
}

/** Een testdag: van een cliënt op naam of van een anonieme groepsdeelnemer. */
export type TestRow = Pick<FunctionTest, "id" | "date" | "aid" | "note" | TestKey> & { pain?: number | null };

function seriesOf(rows: TestRow[], key: TestKey) {
  return rows.filter((r) => r[key] != null).map((r) => ({ date: r.date, value: r[key] as number }));
}

/** Verschil met een woord erbij: beter of minder, afhankelijk van de richting van de test. */
function Diff({ t, from, to, label }: { t: TestDef; from: number; to: number; label: string }) {
  const d = Math.round((to - from) * 10) / 10;
  if (d === 0) return <span className="body-sm muted">gelijk {label}</span>;
  const better = t.higherIsBetter ? d > 0 : d < 0;
  return (
    <span className={better ? "body-sm positive" : "body-sm alert"}>
      {better ? "beter" : "minder"}: {d > 0 ? "+" : "−"}
      {formatTest(t.key, Math.abs(d))} {label}
    </span>
  );
}

/** Invoer door de trainer, voor een cliënt op naam of een groepsdeelnemer. */
export function FunctionTestForm({ clientId, participantId }: { clientId?: number; participantId?: number }) {
  const group = participantId != null;
  return (
    <ActionForm action={group ? saveGroupTest : saveFunctionTest} submitLabel="Testresultaten opslaan" resetOnOk>
      {group ? <input type="hidden" name="participantId" value={participantId} /> : <input type="hidden" name="clientId" value={clientId} />}
      <label className="field" style={{ maxWidth: 220 }}>
        <span className="label">Datum</span>
        <input name="date" type="date" defaultValue={today()} max={today()} required />
      </label>
      <div className="test-inputs">
        {TESTS.map((t) => (
          <div key={t.key} className="test-input">
            <label className="field">
              <span className="label">{t.label} ({t.unit === "s" ? "seconden" : t.unit === "m" ? "meter" : t.unit === "kg" ? "kg" : "aantal keer"})</span>
              <input name={t.key} inputMode={t.step === "1" ? "numeric" : "decimal"} placeholder={t.key === "tugSec" ? "9,5" : t.key === "walk40Sec" ? "28,4" : t.key === "chairStand" ? "12" : t.key.startsWith("grip") ? "28,5" : "420"} />
            </label>
            <details>
              <summary className="body-sm">Zo neem je de test af</summary>
              <p className="body-sm muted">{t.how}</p>
            </details>
          </div>
        ))}
      </div>
      <div className="field-row">
        <label className="field">
          <span className="label">Hulpmiddel bij lopen</span>
          <select name="aid" defaultValue="">
            <option value="">Geen</option>
            {AIDS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        {group && (
          <label className="field">
            <span className="label">Pijn vandaag (0–10)</span>
            <select name="pain" defaultValue="">
              <option value="">–</option>
              {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </label>
        )}
        <label className="field">
          <span className="label">Notitie (optioneel)</span>
          <input name="note" maxLength={300} placeholder="Bijv. pijn bij keren, stoel 45 cm" />
        </label>
      </div>
      <p className="hint">Vul in welke testen je hebt gedaan; lege velden worden overgeslagen. Test elke keer op dezelfde manier, met dezelfde stoel en dezelfde afstand.</p>
    </ActionForm>
  );
}

/** Resultaten: laatste waarde per test, verschil met de vorige keer en met de start, grafiek en alle testdagen. */
export function FunctionTestResults({
  rows,
  test,
  baseHref,
  canDelete,
  group = false,
}: {
  rows: TestRow[];
  test?: string;
  baseHref: string;
  canDelete: boolean;
  /** Groepsdeelnemer: verwijderen via de groepsactie en een kolom voor pijn. */
  group?: boolean;
}) {
  if (!rows.length) return <div className="empty">Nog geen testresultaten.</div>;
  const series = TESTS.map((t) => ({ t, pts: seriesOf(rows, t.key) })).filter((x) => x.pts.length > 0);
  const sel = series.find((x) => x.t.key === test) ?? series[0];
  const sep = baseHref.includes("?") ? "&" : "?";
  const list = [...rows].reverse();

  return (
    <div className="stack">
      <div className="measure-summary">
        {series.map(({ t, pts }) => {
          const last = pts[pts.length - 1];
          const prev = pts.length > 1 ? pts[pts.length - 2] : null;
          const first = pts[0];
          return (
            <div key={t.key} className="measure-item">
              <span className="label">{t.label}</span>
              <span className="metric">{formatTest(t.key, last.value)}</span>
              {t.key === "walk40Sec" && <span className="body-sm muted">{String(speed40(last.value)).replace(".", ",")} m/s</span>}
              <span className="body-sm muted">{shortDate(last.date)}</span>
              {prev && <Diff t={t} from={prev.value} to={last.value} label="t.o.v. vorige" />}
              {pts.length > 2 && <Diff t={t} from={first.value} to={last.value} label="sinds start" />}
              <span className="body-sm muted">{t.what}</span>
            </div>
          );
        })}
      </div>

      <div>
        <p className="label">Verloop {sel.t.label.toLowerCase()}{sel.t.higherIsBetter ? " (hoger is beter)" : " (lager is beter)"}</p>
        <LineChart unit={sel.t.unit} label={`Verloop ${sel.t.label}`} points={sel.pts} zero={sel.t.key === "chairStand"} />
        {series.length > 1 && (
          <div className="actions">
            {series.map(({ t }) => (
              <Link key={t.key} href={`${baseHref}${sep}t=${t.key}#functietesten`} scroll={false} className={t.key === sel.t.key ? "tag tag-accent filter-chip" : "tag filter-chip"}>
                {t.short}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Datum</th>
              {TESTS.map((t) => <th key={t.key}>{t.short}</th>)}
              {group && <th>Pijn</th>}
              <th>Hulpmiddel</th>
              <th>Notitie</th>
              {canDelete && <th aria-label="Acties" />}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                <td style={{ whiteSpace: "nowrap" }}>{shortDate(r.date)}</td>
                {TESTS.map((t) => (
                  <td key={t.key} style={{ whiteSpace: "nowrap" }}>{r[t.key] != null ? formatTest(t.key, r[t.key] as number) : <span className="muted">–</span>}</td>
                ))}
                {group && <td>{r.pain != null ? `${r.pain}/10` : <span className="muted">–</span>}</td>}
                <td className="muted">{r.aid ?? "–"}</td>
                <td className="muted">{r.note}</td>
                {canDelete && (
                  <td style={{ textAlign: "right" }}>
                    <form action={group ? deleteGroupTest : deleteFunctionTest}>
                      <input type="hidden" name="id" value={r.id} />
                      <button className="btn btn-ghost btn-sm" type="submit" aria-label={`Test ${shortDate(r.date)} verwijderen`}>Verwijder</button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Wanneer is de volgende test aan de beurt? */
export function RetestHint({ rows }: { rows: TestRow[] }) {
  if (!rows.length) return <span className="tag">Nog geen nulmeting</span>;
  const last = rows[rows.length - 1].date;
  const days = daysBetween(last, today());
  if (days >= RETEST_DAYS) return <span className="tag tag-alert">Hertest aan de beurt · laatste {shortDate(last)}</span>;
  const due = new Date(new Date(last + "T12:00:00Z").getTime() + RETEST_DAYS * 86400000).toISOString().slice(0, 10);
  return <span className="body-sm muted">Volgende test rond {shortDate(due)}</span>;
}

/** Eigen ervaring: ingevuld door de cliënt. */
export function SelfReportForm({ last }: { last?: SelfReport | null }) {
  const isToday = last?.date === today();
  return (
    <ActionForm action={saveSelfReport} submitLabel={isToday ? "Antwoorden bijwerken" : "Antwoorden opslaan"}>
      <div className="field-row">
        <label className="field">
          <span className="label">Hoeveel pijn had je gemiddeld de afgelopen week?</span>
          <select name="painWeek" defaultValue={isToday && last?.painWeek != null ? String(last.painWeek) : ""}>
            <option value="">–</option>
            {Array.from({ length: 11 }, (_, i) => (
              <option key={i} value={i}>{i}{i === 0 ? " · geen pijn" : i === 10 ? " · ergst denkbaar" : ""}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Hoe gaat het nu, vergeleken met toen je begon?</span>
          <select name="change" defaultValue={isToday && last?.change != null ? String(last.change) : ""}>
            <option value="">–</option>
            {CHANGE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="label">Wil je nog iets kwijt? (optioneel)</span>
        <textarea name="note" maxLength={500} defaultValue={isToday ? last?.note ?? "" : ""} placeholder="Bijv. traplopen gaat makkelijker, 's ochtends nog stijf" />
      </label>
      <p className="hint">Je trainer ziet je antwoorden. Vul het in wanneer je wilt; vandaag opnieuw invullen past je antwoord van vandaag aan.</p>
    </ActionForm>
  );
}

export function SelfReportList({ rows, canDelete }: { rows: SelfReport[]; canDelete: boolean }) {
  if (!rows.length) return <div className="empty">Nog niets ingevuld.</div>;
  const pain = rows.filter((r) => r.painWeek != null).map((r) => ({ date: r.date, value: r.painWeek as number }));
  return (
    <div className="stack">
      {pain.length > 1 && (
        <div>
          <p className="label">Pijn gemiddeld per week (0–10, lager is beter)</p>
          <LineChart unit="" label="Verloop pijn afgelopen week" points={pain} zero />
        </div>
      )}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Datum</th>
              <th>Pijn afgelopen week</th>
              <th>Vergeleken met de start</th>
              <th>Toelichting</th>
              {canDelete && <th aria-label="Acties" />}
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((r) => (
              <tr key={r.id}>
                <td style={{ whiteSpace: "nowrap" }}>{shortDate(r.date)}</td>
                <td>{r.painWeek != null ? `${r.painWeek}/10` : <span className="muted">–</span>}</td>
                <td>{changeLabel(r.change) ?? <span className="muted">–</span>}</td>
                <td className="muted">{r.note}</td>
                {canDelete && (
                  <td style={{ textAlign: "right" }}>
                    <form action={deleteSelfReport}>
                      <input type="hidden" name="id" value={r.id} />
                      <button className="btn btn-ghost btn-sm" type="submit" aria-label={`Antwoorden ${shortDate(r.date)} verwijderen`}>Verwijder</button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
