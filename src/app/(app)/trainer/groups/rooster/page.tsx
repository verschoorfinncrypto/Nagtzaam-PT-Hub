import { notFound } from "next/navigation";
import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { setRotationPublished, setRotationStart } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { shortDate, today } from "@/lib/format";
import { canSeeRotation, getRotationPublished, getRotationSlots, getRotationStart } from "@/lib/rotation";
import { cycleWeeks, DAY_LABEL, nextTraining, schemaNumber, slotName, VARIANTS } from "@/lib/rotation-rules";

export const metadata = { title: "Groepsrooster" };

export default async function RotationPage({ searchParams }: { searchParams: { published?: string } }) {
  const me = await requireUser("trainer");
  if (!(await canSeeRotation(me))) notFound();
  const [start, slots, published] = await Promise.all([getRotationStart(), getRotationSlots(), getRotationPublished()]);
  const t = today();
  const now = nextTraining(t, start);
  const weeks = cycleWeeks(start, now.date);
  const slotOf = (b: number, v: string) => slots.find((s) => s.block === b && s.variant === v);

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/trainer/groups" className="body-sm">← Groepsschema&apos;s</Link>
          <h1 className="h1">Groepsrooster</h1>
          <p className="muted">
            24 schema&apos;s, elke training een ander: maandag, dinsdag–woensdag en donderdag–zaterdag. Week 1 maandag is schema 1, week 8
            donderdag–zaterdag is schema 24; daarna begint het weer bij week 1. Het schema van vandaag staat onder Groepsschema&apos;s.
          </p>
        </div>
      </div>

      {me.isAdmin && (
        <section className={published ? "card" : "card visibility-card"}>
          <form action={setRotationPublished} className="actions" style={{ justifyContent: "space-between" }}>
            <input type="hidden" name="published" value={published ? "false" : "true"} />
            <span>
              <b>{published ? "Zichtbaar voor alle trainers." : "Alleen zichtbaar voor jou."}</b>{" "}
              <span className="body-sm muted">
                {published
                  ? "Alle trainers zien het rooster onder Groepsschema's en kunnen sessies loggen."
                  : "Andere trainers zien het rooster nog niet. Maak het zichtbaar als het af is."}
              </span>
            </span>
            <button type="submit" className={published ? "btn btn-sm" : "btn btn-sm btn-primary"}>
              {published ? "Weer verbergen" : "Zichtbaar maken voor alle trainers"}
            </button>
          </form>
          {searchParams.published && (
            <p className="notice" role="status">{searchParams.published === "true" ? "Het rooster is nu zichtbaar voor alle trainers." : "Het rooster is weer alleen zichtbaar voor jou."}</p>
          )}
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h2 className="h2">Alle 24 schema&apos;s</h2>
          <span className="body-sm muted">
            {now.isToday ? "Vandaag" : "Volgende"}: <b>{slotName(now.week, now.variant)}</b>
            {now.cycle > 1 ? ` · ronde ${now.cycle}` : ""}
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Week</th><th>Periode</th>{VARIANTS.map((v) => <th key={v}>{DAY_LABEL[v]}</th>)}</tr></thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.week} className={w.week === now.week ? "row-current" : undefined}>
                  <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>Week {w.week}</td>
                  <td className="body-sm" style={{ whiteSpace: "nowrap" }}>{shortDate(w.from)} – {shortDate(w.to)}</td>
                  {VARIANTS.map((v) => {
                    const sl = slotOf(w.week, v);
                    const isNow = w.week === now.week && v === now.variant;
                    return (
                      <td key={v}>
                        {sl ? (
                          <Link href={`/trainer/groups/rooster/${w.week}/${v}`} style={{ fontWeight: isNow ? 700 : undefined }}>
                            Schema {schemaNumber(w.week, v)}
                          </Link>
                        ) : (
                          <span className="muted">–</span>
                        )}
                        {isNow && <span className="tag tag-accent" style={{ marginLeft: 6 }}>{now.isToday ? "vandaag" : "volgende"}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Vrijdag en zondag: geen groepstraining. Een aanpassing in een schema geldt voor alle groepsuren op die dag.</p>
      </section>

      {me.isAdmin && (
        <section className="card" style={{ maxWidth: 520 }}>
          <h2 className="h2">Startdatum rooster</h2>
          <ActionForm action={setRotationStart} submitLabel="Opslaan" submitClass="btn">
            <label className="field">
              <span className="label">Week 1 begint op (maandag)</span>
              <input name="start" type="date" defaultValue={start} required />
            </label>
            <p className="hint">Schuif de start op als je een pauze hebt gehad (bijvoorbeeld na de zomer), dan loopt het rooster gewoon door.</p>
          </ActionForm>
        </section>
      )}
    </>
  );
}
