import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getGroups } from "@/lib/data";
import { ProgramDays } from "@/components/overview";
import { longDate, shortDate, today } from "@/lib/format";
import { cycleWeeks, DAY_LABEL, nextTraining, schemaNumber, slotName, VARIANTS } from "@/lib/rotation-rules";
import { canSeeRotation, getRotationOverview, getRotationStart, getRotationToday } from "@/lib/rotation";
import { canSeeFunctionTests } from "@/lib/function-tests-server";

export const metadata = { title: "Groepsschema's" };

export default async function GroupsPage({ searchParams }: { searchParams: { deleted?: string } }) {
  const me = await requireUser("trainer");
  const [list, rot, showRot, rotation, rotStart, showTests] = await Promise.all([getGroups(), getRotationToday(), canSeeRotation(me), getRotationOverview(), getRotationStart(), canSeeFunctionTests()]);
  const now = nextTraining(today(), rotStart);
  const blocks = cycleWeeks(rotStart, now.date).map((p) => ({ ...p, block: p.week, items: VARIANTS.map((v) => rotation.find((r) => r.block === p.week && r.variant === v)) }));
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Groepsschema&apos;s</h1>
          <p className="muted">{showRot ? "Het schema van vandaag staat hieronder klaar." : "Groepstrainingen met één schema voor iedereen; log de sessie in één keer voor alle aanwezigen."}</p>
        </div>
        <div className="actions">
          {showTests && <Link href="/trainer/groups/testen" className="btn">Groepstesten</Link>}
          <Link href="/trainer/groups/new" className="btn btn-primary">Nieuwe groep</Link>
        </div>
      </div>
      {showRot && rot.program && (
        <section className="stack" id="vandaag">
          <div className="card">
            <div className="card-head">
              <div>
                <p className="label">
                  {rot.isToday ? `Vandaag · ${longDate(rot.date)}` : `Volgende groepstraining · ${longDate(rot.date)}`}
                </p>
                <h2 className="h1">{slotName(rot.week, rot.variant)}</h2>
                <p className="body-sm muted">
                  Schema {schemaNumber(rot.week, rot.variant)} van 24 · week {rot.week} van 8
                </p>
              </div>
              <div className="actions">
                <Link href={`/print/schema?program=${rot.program.id}`} className="btn">Print / PDF</Link>
                <Link href={`/trainer/groups/rooster/${rot.week}/${rot.variant}/bewerken`} className="btn">Aanpassen</Link>
                <a href="#alle-schemas" className="btn btn-ghost">Alle 24 schema&apos;s</a>
              </div>
            </div>
            {rot.program.notes && <p className="body-sm">{rot.program.notes}</p>}
          </div>
          <ProgramDays program={rot.program} />
        </section>
      )}
      {showRot && rotation.length > 0 && (
        <section className="card" id="alle-schemas">
          <div className="card-head">
            <h2 className="h2">Alle 24 groepsschema&apos;s</h2>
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
      {searchParams.deleted && <p className="notice" role="status">Groep verwijderd. De trainingen van de leden blijven bewaard.</p>}
      {list.length === 0 ? (
        <div className="empty">
          Nog geen groepen. <Link href="/trainer/groups/new">Maak je eerste groep</Link>, bijvoorbeeld &quot;Knie-groep dinsdag&quot;.
        </div>
      ) : (
        <section className="card">
          {showRot && <h2 className="h2">Groepen</h2>}
          <div className="table-wrap">
            <table>
              <thead><tr><th>Groep</th><th>Moment</th><th>Trainer</th><th>Leden</th><th>Schema</th><th>Laatste sessie</th><th aria-label="Acties" /></tr></thead>
              <tbody>
                {list.map((g) => (
                  <tr key={g.id}>
                    <td><Link href={`/trainer/groups/${g.id}`} style={{ fontWeight: 600 }}>{g.name}</Link></td>
                    <td>{g.schedule ?? <span className="muted">–</span>}</td>
                    <td>{g.trainer_name ?? <span className="muted">–</span>}{g.trainer_id === me.id && <span className="muted"> (jij)</span>}</td>
                    <td>{g.members}</td>
                    <td>{g.program_name ?? <span className="muted">{showRot ? "Groepsrooster" : "Nog geen schema"}</span>}</td>
                    <td>{g.last_session ? shortDate(g.last_session) : <span className="muted">nog niet</span>}</td>
                    <td style={{ textAlign: "right" }}>
                      {g.members > 0 && <Link href={`/trainer/groups/${g.id}/session`} className="btn btn-sm btn-primary">Sessie loggen</Link>}
                    </td>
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
