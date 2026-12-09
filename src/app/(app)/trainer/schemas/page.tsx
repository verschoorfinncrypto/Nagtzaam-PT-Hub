import Link from "next/link";
import { TrainerFilterBar } from "@/components/TrainerFilter";
import { requireUser } from "@/lib/auth";
import { countUnassigned, getTrainerPrograms, getTrainers, parseTrainerFilter } from "@/lib/data";
import { shortDate, today } from "@/lib/format";
import { canSeeRotation, getRotationOverview, getRotationStart } from "@/lib/rotation";
import { cycleWeeks, DAY_LABEL, nextTraining, schemaNumber, VARIANTS } from "@/lib/rotation-rules";

export const metadata = { title: "Schema's" };

export default async function SchemasPage({ searchParams }: { searchParams: { saved?: string; trainer?: string; msg?: string } }) {
  const me = await requireUser("trainer");
  const filter = parseTrainerFilter(searchParams.trainer, me.id);
  const [list, all, trainers, unassigned] = await Promise.all([
    getTrainerPrograms(filter),
    getTrainerPrograms("all"),
    getTrainers(),
    countUnassigned(),
  ]);
  const [rotationAll, rotStart, showRot] = await Promise.all([getRotationOverview(), getRotationStart(), canSeeRotation(me)]);
  const rotation = showRot ? rotationAll : [];
  const now = nextTraining(today(), rotStart);
  const blocks = cycleWeeks(rotStart, now.date).map((p) => ({ ...p, block: p.week, items: VARIANTS.map((v) => rotation.find((r) => r.block === p.week && r.variant === v)) }));
  const saved = searchParams.saved ? all.find((r) => r.client_id === Number(searchParams.saved)) : undefined;
  const withProgram = list.filter((r) => r.program_id);
  const without = list.filter((r) => !r.program_id);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Schema&apos;s</h1>
          <p className="muted">
            {withProgram.length} actief · {without.length} {without.length === 1 ? "cliënt" : "cliënten"} zonder schema
          </p>
        </div>
        <div className="actions">
          {rotation.length > 0 && <a href="#groepsrooster" className="btn">Groepsrooster ({rotation.length})</a>}
          <Link href="/trainer/schemas/new" className="btn btn-primary">Nieuw schema</Link>
        </div>
      </div>

      {searchParams.msg && <p className="notice" role="status">{searchParams.msg.slice(0, 200)}</p>}

      {saved && (
        <p className="notice" role="status">
          Schema &quot;{saved.program_name}&quot; opgeslagen en actief voor {saved.client_name}.
        </p>
      )}

      <TrainerFilterBar basePath="/trainer/schemas" trainers={trainers} meId={me.id} current={filter} total={all.length} unassigned={unassigned} />

      {list.length === 0 ? (
        <div className="empty">
          {all.length === 0 ? (
            <>Nog geen cliënten. <Link href="/trainer/clients/new">Voeg eerst een cliënt toe</Link>.</>
          ) : (
            <>Geen cliënten bij dit filter. <Link href="/trainer/schemas?trainer=all">Toon alle cliënten</Link>.</>
          )}
        </div>
      ) : (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Cliënt</th><th>Trainer</th><th>Schema</th><th>Dagen</th><th>Oefeningen</th><th>Sinds</th><th aria-label="Acties" /></tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.client_id}>
                    <td><Link href={`/trainer/clients/${r.client_id}`} style={{ fontWeight: 600 }}>{r.client_name}</Link></td>
                    <td>{r.trainer_name ?? <span className="muted">nog niet gekoppeld</span>}</td>
                    <td>{r.program_name ?? <span className="tag tag-alert">Geen schema</span>}</td>
                    <td>{r.program_id ? r.days : "–"}</td>
                    <td>{r.program_id ? r.exercises : "–"}</td>
                    <td>{r.created ? shortDate(r.created) : "–"}</td>
                    <td style={{ textAlign: "right" }}>
                      <span className="actions" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
                        <Link href={`/trainer/schemas/new?client=${r.client_id}`} className="btn btn-sm">
                          {r.program_id ? "Bewerken" : "Schema maken"}
                        </Link>
                        {r.program_id && (
                          <Link href={`/trainer/schemas/copy?from=${r.program_id}`} className="btn btn-sm">
                            Kopiëren naar…
                          </Link>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {rotation.length > 0 && (
        <section className="card" id="groepsrooster">
          <div className="card-head">
            <h2 className="h2">Groepsrooster</h2>
            <Link href="/trainer/groups/rooster" className="body-sm">Rooster en startdatum →</Link>
          </div>
          <p className="body-sm muted">
            {rotation.length} schema&apos;s: per week een voor maandag, dinsdag–woensdag en donderdag–zaterdag. Klik op Bewerken om oefeningen, sets of reps aan te passen; de wijziging geldt voor alle groepsuren op die dag.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Week</th><th>Periode</th>{VARIANTS.map((v) => <th key={v}>{DAY_LABEL[v]}</th>)}</tr>
              </thead>
              <tbody>
                {blocks.map((b) => (
                  <tr key={b.block} className={b.block === now.week ? "row-current" : undefined}>
                    <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                      Week {b.block}
                      {b.block === now.week && <span className="tag tag-accent" style={{ marginLeft: 6 }}>{now.started ? "nu" : "eerst"}</span>}
                    </td>
                    <td className="body-sm" style={{ whiteSpace: "nowrap" }}>{shortDate(b.from)} – {shortDate(b.to)}</td>
                    {b.items.map((it, i) =>
                      it ? (
                        <td key={i}>
                          <span className="actions" style={{ flexWrap: "nowrap", gap: 6 }}>
                            <Link href={`/trainer/groups/rooster/${it.block}/${it.variant}/bewerken`} className="btn btn-sm">Bewerken</Link>
                            <Link href={`/trainer/groups/rooster/${it.block}/${it.variant}`} className="body-sm">Bekijk</Link>
                          </span>
                          <span className="body-sm muted">Schema {schemaNumber(it.block, it.variant)} · {it.total} oefeningen</span>
                        </td>
                      ) : (
                        <td key={i} className="muted">–</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
