import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { shortDate, today } from "@/lib/format";
import { RETEST_DAYS } from "@/lib/function-tests";
import { canSeeFunctionTests, getClientTestOverview } from "@/lib/function-tests-server";

export const metadata = { title: "Testen personal & duo" };

function addDays(iso: string, n: number) {
  return new Date(new Date(iso + "T12:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
}

export default async function ClientTestsOverview({ searchParams }: { searchParams: { alle?: string } }) {
  await requireUser("trainer");
  if (!(await canSeeFunctionTests())) notFound();
  const all = await getClientTestOverview();
  const showAll = searchParams.alle === "1";
  const rows = showAll ? all : all.filter((r) => r.function_count + r.strength_count > 0);
  const now = today();
  return (
    <>
      <div className="page-head">
        <div>
          <p className="body-sm"><Link href="/trainer/schemas">← Personal &amp; duo schema&apos;s</Link></p>
          <h1 className="h1">Testen personal &amp; duo</h1>
          <p className="muted">Functietesten en krachttesten op naam. De resultaten zelf vul je in op de pagina van de cliënt.</p>
        </div>
      </div>
      <div className="actions">
        <Link href="/trainer/schemas/testen" className={!showAll ? "tag tag-accent filter-chip" : "tag filter-chip"}>Getest</Link>
        <Link href="/trainer/schemas/testen?alle=1" className={showAll ? "tag tag-accent filter-chip" : "tag filter-chip"}>Alle cliënten</Link>
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <div className="empty">
            Nog geen cliënten getest. <Link href="/trainer/schemas/testen?alle=1">Toon alle cliënten</Link> en open een cliënt om een test in te voeren.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Cliënt</th><th>Trainer</th><th>Laatste functietest</th><th>Laatste krachttest</th><th>Hertest</th><th aria-label="Acties" /></tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const last = [r.last_function, r.last_strength].filter((x): x is string => !!x).sort().pop();
                  const due = last ? addDays(last, RETEST_DAYS) : null;
                  return (
                    <tr key={r.id}>
                      <td><Link href={`/trainer/clients/${r.id}#functietesten`} style={{ fontWeight: 600 }}>{r.name}</Link></td>
                      <td>{r.trainer_name ?? <span className="muted">–</span>}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.last_function ? `${shortDate(r.last_function)} · ${r.function_count}×` : <span className="muted">–</span>}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.last_strength ? `${shortDate(r.last_strength)} · ${r.strength_count}×` : <span className="muted">–</span>}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {!due ? <span className="tag">nulmeting nodig</span> : due <= now ? <span className="tag tag-alert">aan de beurt</span> : <span className="body-sm muted">rond {shortDate(due)}</span>}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <Link href={`/trainer/clients/${r.id}#functietesten`} className="btn btn-sm">Testen</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
