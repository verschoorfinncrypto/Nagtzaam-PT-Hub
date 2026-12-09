import { notFound } from "next/navigation";
import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { ProgramDays } from "@/components/overview";
import { setRotationPublished, setRotationStart } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { getProgramById } from "@/lib/data";
import { longDate, shortDate, today } from "@/lib/format";
import { canSeeRotation, getRotationPublished, getRotationSlots, getRotationStart } from "@/lib/rotation";
import { blockDates, DAYS_OF_VARIANT, rotationFor, VARIANTS } from "@/lib/rotation-rules";

export const metadata = { title: "Groepsrooster" };

export default async function RotationPage({ searchParams }: { searchParams: { published?: string } }) {
  const me = await requireUser("trainer");
  if (!(await canSeeRotation(me))) notFound();
  const [start, slots, published] = await Promise.all([getRotationStart(), getRotationSlots(), getRotationPublished()]);
  const t = today();
  const now = rotationFor(t, start);
  const blocks = blockDates(start, t);
  const slotOf = (b: number, v: string) => slots.find((s) => s.block === b && s.variant === v);
  const todaySlot = slotOf(now.block, now.variant);
  const todayProgram = todaySlot ? await getProgramById(todaySlot.programId) : null;

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/trainer/groups" className="body-sm">← Groepen</Link>
          <h1 className="h1">Groepsrooster</h1>
          <p className="muted">
            12 blokken van 4 weken, elk met training A, B en C. Elke 4 weken gaat het rooster vanzelf naar het volgende blok. De weekdag bepaalt welke
            training: zo doet wie 2–3 keer per week komt telkens iets anders.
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
                  ? "Alle trainers zien het rooster onder Groepen en Schema's en kunnen sessies loggen."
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

      <div className="grid grid-2">
        <section className="card">
          <p className="label">{now.started ? "Vandaag" : `Start ${longDate(start)}`}</p>
          <h2 className="h1">Blok {now.block} · Training {now.variant}</h2>
          <p className="muted">
            Blok {now.block} loopt van {shortDate(now.blockStart)} t/m {shortDate(now.blockEnd)}
            {now.cycle > 1 ? ` (ronde ${now.cycle} van het rooster)` : ""}.
          </p>
          {todaySlot && (
            <div className="actions">
              <Link href={`/trainer/groups/rooster/${now.block}/${now.variant}`} className="btn btn-primary">Bekijk training {now.variant}</Link>
              <Link href={`/print/schema?program=${todaySlot.programId}`} className="btn">Print / PDF</Link>
            </div>
          )}
        </section>
        <section className="card">
          <h2 className="h2">Welke training op welke dag</h2>
          <ul className="list">
            {VARIANTS.map((v) => (
              <li key={v}><b>Training {v}</b><span>{DAYS_OF_VARIANT[v]}</span></li>
            ))}
          </ul>
          <p className="hint">Alle groepsuren op dezelfde dag doen dezelfde training. Ma + wo + vr = A, B, C. Di + do + za = A, C, B.</p>
        </section>
      </div>

      <section className="card">
        <h2 className="h2">Alle blokken</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Blok</th><th>Periode</th>{VARIANTS.map((v) => <th key={v}>Training {v}</th>)}</tr></thead>
            <tbody>
              {blocks.map((b) => (
                <tr key={b.block} className={b.block === now.block ? "row-current" : undefined}>
                  <td style={{ fontWeight: 600 }}>
                    Blok {b.block} {b.block === now.block && now.started && <span className="tag tag-accent">Nu</span>}
                  </td>
                  <td>{shortDate(b.from)} – {shortDate(b.to)}</td>
                  {VARIANTS.map((v) => (
                    <td key={v}>{slotOf(b.block, v) ? <Link href={`/trainer/groups/rooster/${b.block}/${v}`}>Training {v}</Link> : <span className="muted">–</span>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Na blok 12 begint het rooster weer bij blok 1. Pas een training aan als je wilt variëren; de wijziging geldt voor alle groepsuren.</p>
      </section>

      {todayProgram && (
        <>
          <h2 className="h2">{now.started ? `Training ${now.variant} van vandaag` : `Eerste training: Training ${now.variant} (${longDate(start)})`}</h2>
          <ProgramDays program={todayProgram} />
        </>
      )}

      {me.isAdmin && (
        <section className="card" style={{ maxWidth: 520 }}>
          <h2 className="h2">Startdatum rooster</h2>
          <ActionForm action={setRotationStart} submitLabel="Opslaan" submitClass="btn">
            <label className="field">
              <span className="label">Blok 1 begint op (maandag)</span>
              <input name="start" type="date" defaultValue={start} required />
            </label>
            <p className="hint">Schuif de start op als je een pauze hebt gehad (bijvoorbeeld na de zomer), dan loopt het rooster gewoon door.</p>
          </ActionForm>
        </section>
      )}
    </>
  );
}
