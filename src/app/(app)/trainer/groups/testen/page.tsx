import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { requireUser } from "@/lib/auth";
import { createParticipant } from "@/lib/actions";
import { getGroups } from "@/lib/data";
import { shortDate, today } from "@/lib/format";
import { nl, RETEST_DAYS, TESTS } from "@/lib/function-tests";
import { canSeeFunctionTests, getGroupTests, getParticipants } from "@/lib/function-tests-server";

export const metadata = { title: "Groepstesten" };

function addDays(iso: string, n: number) {
  return new Date(new Date(iso + "T12:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
}

export default async function GroupTestsPage({ searchParams }: { searchParams: { g?: string; deleted?: string } }) {
  await requireUser("trainer");
  if (!(await canSeeFunctionTests())) notFound();
  const [people, tests, groups] = await Promise.all([getParticipants(), getGroupTests(), getGroups()]);
  const groupLabels = [...new Set(people.map((p) => p.group_label).filter((x): x is string => !!x))].sort();
  const sel = searchParams.g && groupLabels.includes(searchParams.g) ? searchParams.g : null;
  const shown = people.filter((p) => !sel || p.group_label === sel);
  const ids = new Set(shown.filter((p) => p.active).map((p) => p.id));
  const now = today();

  // Voortgang van de groep: per test de eerste en de laatste meting van iedere deelnemer met minstens 2 metingen.
  const progress = TESTS.map((t) => {
    const per = new Map<number, number[]>();
    for (const r of tests) {
      const v = r[t.key];
      if (v == null || !ids.has(r.participantId)) continue;
      per.set(r.participantId, [...(per.get(r.participantId) ?? []), v]);
    }
    const pairs = [...per.values()].filter((v) => v.length > 1).map((v) => [v[0], v[v.length - 1]] as const);
    const n = pairs.length;
    const avg = (i: 0 | 1) => pairs.reduce((s, p) => s + p[i], 0) / (n || 1);
    const better = pairs.filter(([a, b]) => (t.higherIsBetter ? b > a : b < a)).length;
    return { t, n, start: avg(0), last: avg(1), better, measured: per.size };
  }).filter((x) => x.measured > 0);

  const suggestions = [...new Set([...groupLabels, ...groups.map((g) => (g.schedule ? `${g.name} (${g.schedule})` : g.name))])];

  return (
    <>
      <div className="page-head">
        <div>
          <p className="body-sm"><Link href="/trainer/groups">← Groepsschema&apos;s</Link></p>
          <h1 className="h1">Groepstesten</h1>
          <p className="muted">
            Voortgang van de deelnemers aan de groepstrainingen. Deelnemers hebben geen account en staan niet op naam: gebruik initialen of een nummer.
          </p>
        </div>
      </div>
      {searchParams.deleted && <p className="notice" role="status">Deelnemer en testresultaten verwijderd.</p>}

      {groupLabels.length > 0 && (
        <div className="actions">
          <Link href="/trainer/groups/testen" className={!sel ? "tag tag-accent filter-chip" : "tag filter-chip"}>Alle groepen</Link>
          {groupLabels.map((g) => (
            <Link key={g} href={`/trainer/groups/testen?g=${encodeURIComponent(g)}`} className={sel === g ? "tag tag-accent filter-chip" : "tag filter-chip"}>{g}</Link>
          ))}
        </div>
      )}

      <section className="card">
        <div className="card-head">
          <h2 className="h2">Voortgang {sel ? `groep ${sel}` : "alle groepen"}</h2>
          <span className="body-sm muted">Eerste vs laatste test, alleen actieve deelnemers met minstens 2 testen</span>
        </div>
        {progress.length === 0 ? (
          <div className="empty">Nog geen testresultaten.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Test</th><th>Getest</th><th>Gemiddeld bij start</th><th>Gemiddeld nu</th><th>Vooruitgegaan</th></tr>
              </thead>
              <tbody>
                {progress.map(({ t, n, start, last, better, measured }) => (
                  <tr key={t.key}>
                    <td>{t.label}<br /><span className="body-sm muted">{t.higherIsBetter ? "hoger is beter" : "lager is beter"}</span></td>
                    <td>{measured} {measured === 1 ? "deelnemer" : "deelnemers"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{n ? `${nl(start)} ${t.unit}` : <span className="muted">–</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{n ? `${nl(last)} ${t.unit}` : <span className="muted">–</span>}</td>
                    <td>
                      {n ? (
                        <span className={better / n >= 0.5 ? "positive" : undefined}>{better} van {n}</span>
                      ) : (
                        <span className="body-sm muted">nog geen hertest</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="h2">Deelnemers</h2>
          <span className="body-sm muted">{shown.filter((p) => p.active).length} actief</span>
        </div>
        {shown.length === 0 ? (
          <div className="empty">Nog geen deelnemers. Voeg hieronder de eerste toe.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Deelnemer</th><th>Groepsuur</th><th>Testen</th><th>Eerste test</th><th>Laatste test</th><th>Hertest</th></tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const due = p.last_test ? addDays(p.last_test, RETEST_DAYS) : null;
                  return (
                    <tr key={p.id} className={p.active ? undefined : "muted"}>
                      <td><Link href={`/trainer/groups/testen/${p.id}`} style={{ fontWeight: 600 }}>{p.label}</Link>{!p.active && <span className="tag" style={{ marginLeft: 6 }}>gestopt</span>}</td>
                      <td>{p.group_label ?? <span className="muted">–</span>}</td>
                      <td>{p.tests}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{p.first_test ? shortDate(p.first_test) : <span className="muted">–</span>}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{p.last_test ? shortDate(p.last_test) : <span className="muted">–</span>}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {!p.active ? <span className="muted">–</span> : !due ? <span className="tag">nulmeting nodig</span> : due <= now ? <span className="tag tag-alert">aan de beurt</span> : <span className="body-sm muted">rond {shortDate(due)}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="h2">Deelnemer toevoegen</h2>
        <ActionForm action={createParticipant} submitLabel="Toevoegen">
          <div className="field-row">
            <label className="field">
              <span className="label">Label (initialen of nummer)</span>
              <input name="label" required maxLength={40} placeholder="Bijv. JdV of 12" />
            </label>
            <label className="field">
              <span className="label">Groepsuur (optioneel)</span>
              <input name="groupLabel" list="group-labels" maxLength={40} defaultValue={sel ?? ""} placeholder="Bijv. ma 9:00" />
              <datalist id="group-labels">
                {suggestions.map((g) => <option key={g} value={g} />)}
              </datalist>
            </label>
          </div>
          <label className="field">
            <span className="label">Notitie (optioneel)</span>
            <input name="note" maxLength={200} placeholder="Bijv. knieartrose rechts" />
          </label>
          <p className="hint">Gebruik geen volledige namen. Het label is alleen bedoeld om dezelfde deelnemer bij de hertest terug te vinden.</p>
        </ActionForm>
      </section>
    </>
  );
}
