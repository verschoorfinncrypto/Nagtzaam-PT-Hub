import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getGroups } from "@/lib/data";
import { ProgramDays } from "@/components/overview";
import { longDate, shortDate } from "@/lib/format";
import { schemaNumber, slotName } from "@/lib/rotation-rules";
import { canSeeRotation, getRotationToday } from "@/lib/rotation";

export const metadata = { title: "Groepen" };

export default async function GroupsPage({ searchParams }: { searchParams: { deleted?: string } }) {
  const me = await requireUser("trainer");
  const [list, rot, showRot] = await Promise.all([getGroups(), getRotationToday(), canSeeRotation(me)]);
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Groepen</h1>
          <p className="muted">{showRot ? "Het schema van vandaag staat hieronder klaar." : "Groepstrainingen met één schema voor iedereen; log de sessie in één keer voor alle aanwezigen."}</p>
        </div>
        <Link href="/trainer/groups/new" className="btn btn-primary">Nieuwe groep</Link>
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
                <Link href="/trainer/groups/rooster" className="btn btn-ghost">Alle 24 schema&apos;s</Link>
              </div>
            </div>
            {rot.program.notes && <p className="body-sm">{rot.program.notes}</p>}
          </div>
          <ProgramDays program={rot.program} />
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
