import type { StrengthTest } from "@/db";
import { deleteStrengthTest, saveStrengthTest } from "@/lib/actions";
import { shortDate, today } from "@/lib/format";
import { ASYMMETRY_ALERT_PCT, asymmetryPct, epley1RM, nl, STRENGTH_KINDS, type StrengthKind } from "@/lib/function-tests";
import { ActionForm } from "./ActionForm";

/** Verschil met de vorige keer, met een woord erbij. */
function Change({ from, to, unit }: { from: number; to: number; unit: string }) {
  const d = Math.round((to - from) * 10) / 10;
  if (d === 0) return <span className="body-sm muted">gelijk</span>;
  return (
    <span className={d > 0 ? "body-sm positive" : "body-sm alert"}>
      {d > 0 ? "beter" : "minder"}: {d > 0 ? "+" : "−"}
      {nl(Math.abs(d))} {unit}
    </span>
  );
}

function Asym({ left, right }: { left: number | null; right: number | null }) {
  if (left == null || right == null) return <span className="muted">–</span>;
  const pct = asymmetryPct(left, right);
  const weaker = left < right ? "links" : "rechts";
  if (pct === 0) return <span className="body-sm muted">gelijk</span>;
  return pct >= ASYMMETRY_ALERT_PCT ? (
    <span className="body-sm alert">groot verschil: {pct}%, {weaker} zwakker</span>
  ) : (
    <span className="body-sm">{pct}%, {weaker} zwakker</span>
  );
}

function rmValue(r: StrengthTest) {
  return r.weightKg != null && r.reps != null ? epley1RM(r.weightKg, r.reps) : null;
}

function dynMean(r: StrengthTest) {
  const v = [r.left, r.right].filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Per oefening of spiergroep de laatste en de vorige test. */
function latestByExercise(rows: StrengthTest[], kind: StrengthKind) {
  const by = new Map<string, StrengthTest[]>();
  for (const r of rows.filter((x) => x.kind === kind)) {
    const k = r.exercise.toLowerCase() + (kind === "dyn" ? `|${r.unit}` : "");
    by.set(k, [...(by.get(k) ?? []), r]);
  }
  return [...by.values()].map((list) => ({ last: list[list.length - 1], prev: list.length > 1 ? list[list.length - 2] : null }));
}

/** Invoer door de trainer: één formulier per soort test. */
export function StrengthTestForms({ clientId }: { clientId: number }) {
  return (
    <div className="test-inputs">
      {STRENGTH_KINDS.map((k) => (
        <div key={k.kind} className="test-input">
          <h4 className="label">{k.label}</h4>
          <ActionForm action={saveStrengthTest} submitLabel="Opslaan" resetOnOk>
            <input type="hidden" name="clientId" value={clientId} />
            <input type="hidden" name="kind" value={k.kind} />
            <label className="field">
              <span className="label">Datum</span>
              <input name="date" type="date" defaultValue={today()} max={today()} required />
            </label>
            <label className="field">
              <span className="label">{k.kind === "dyn" ? "Spiergroep" : "Oefening"}</span>
              <input name="exercise" list={`st-${k.kind}`} required maxLength={60} placeholder={k.suggestions[0]} />
              <datalist id={`st-${k.kind}`}>
                {k.suggestions.map((s) => <option key={s} value={s} />)}
              </datalist>
            </label>
            {k.kind === "rm" && (
              <div className="field-row">
                <label className="field">
                  <span className="label">Test</span>
                  <select name="reps" defaultValue="5">
                    <option value="3">3RM</option>
                    <option value="5">5RM</option>
                  </select>
                </label>
                <label className="field">
                  <span className="label">Gewicht (kg)</span>
                  <input name="weightKg" inputMode="decimal" required placeholder="80" />
                </label>
              </div>
            )}
            {k.kind === "reps" && (
              <label className="field">
                <span className="label">Aantal herhalingen</span>
                <input name="reps" inputMode="numeric" required placeholder="12" />
              </label>
            )}
            {k.kind === "dyn" && (
              <div className="field-row">
                <label className="field">
                  <span className="label">Links</span>
                  <input name="left" inputMode="decimal" placeholder="32,5" />
                </label>
                <label className="field">
                  <span className="label">Rechts</span>
                  <input name="right" inputMode="decimal" placeholder="35" />
                </label>
                <label className="field">
                  <span className="label">Eenheid</span>
                  <select name="unit" defaultValue="kg">
                    <option value="kg">kg</option>
                    <option value="N">N</option>
                  </select>
                </label>
              </div>
            )}
            <label className="field">
              <span className="label">Notitie (optioneel)</span>
              <input name="note" maxLength={300} />
            </label>
            <details>
              <summary className="body-sm">Zo neem je de test af</summary>
              <p className="body-sm muted">{k.how}</p>
            </details>
          </ActionForm>
        </div>
      ))}
    </div>
  );
}

/** Resultaten: per oefening de laatste uitslag met het verschil met de vorige keer, en alle testen. */
export function StrengthTestResults({ rows, canDelete }: { rows: StrengthTest[]; canDelete: boolean }) {
  if (!rows.length) return <div className="empty">Nog geen krachttesten.</div>;
  const rm = latestByExercise(rows, "rm");
  const reps = latestByExercise(rows, "reps");
  const dyn = latestByExercise(rows, "dyn");
  const list = [...rows].reverse();

  return (
    <div className="stack">
      {rm.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Oefening</th><th>Laatste test</th><th>Geschatte 1RM</th><th>T.o.v. vorige</th><th>Datum</th></tr>
            </thead>
            <tbody>
              {rm.map(({ last, prev }) => {
                const v = rmValue(last)!;
                const p = prev ? rmValue(prev) : null;
                return (
                  <tr key={last.id}>
                    <td>{last.exercise}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{last.reps}RM · {nl(last.weightKg!, 2)} kg</td>
                    <td style={{ whiteSpace: "nowrap" }}><b>{nl(v)} kg</b></td>
                    <td>{p != null ? <Change from={p} to={v} unit="kg" /> : <span className="muted">eerste test</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{shortDate(last.date)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {reps.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Oefening</th><th>Herhalingen tot falen</th><th>T.o.v. vorige</th><th>Datum</th></tr>
            </thead>
            <tbody>
              {reps.map(({ last, prev }) => (
                <tr key={last.id}>
                  <td>{last.exercise}</td>
                  <td><b>{last.reps}</b></td>
                  <td>{prev ? <Change from={prev.reps!} to={last.reps!} unit="herh." /> : <span className="muted">eerste test</span>}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{shortDate(last.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dyn.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Spiergroep</th><th>Links</th><th>Rechts</th><th>Verschil links/rechts</th><th>T.o.v. vorige (gemiddeld)</th><th>Datum</th></tr>
            </thead>
            <tbody>
              {dyn.map(({ last, prev }) => {
                const m = dynMean(last);
                const pm = prev ? dynMean(prev) : null;
                return (
                  <tr key={last.id}>
                    <td>{last.exercise}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{last.left != null ? `${nl(last.left)} ${last.unit}` : "–"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{last.right != null ? `${nl(last.right)} ${last.unit}` : "–"}</td>
                    <td><Asym left={last.left} right={last.right} /></td>
                    <td>{m != null && pm != null ? <Change from={pm} to={m} unit={last.unit ?? ""} /> : <span className="muted">eerste test</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{shortDate(last.date)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <details>
        <summary className="body-sm">Alle krachttesten ({rows.length})</summary>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Datum</th><th>Test</th><th>Oefening</th><th>Uitslag</th><th>Notitie</th>{canDelete && <th aria-label="Acties" />}</tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{shortDate(r.date)}</td>
                  <td>{STRENGTH_KINDS.find((k) => k.kind === r.kind)?.short}</td>
                  <td>{r.exercise}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {r.kind === "rm" && `${r.reps}RM · ${nl(r.weightKg!, 2)} kg`}
                    {r.kind === "reps" && `${r.reps} herh.`}
                    {r.kind === "dyn" && `L ${r.left != null ? nl(r.left) : "–"} · R ${r.right != null ? nl(r.right) : "–"} ${r.unit}`}
                  </td>
                  <td className="muted">{r.note}</td>
                  {canDelete && (
                    <td style={{ textAlign: "right" }}>
                      <form action={deleteStrengthTest}>
                        <input type="hidden" name="id" value={r.id} />
                        <button className="btn btn-ghost btn-sm" type="submit" aria-label={`Krachttest ${r.exercise} ${shortDate(r.date)} verwijderen`}>Verwijder</button>
                      </form>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
