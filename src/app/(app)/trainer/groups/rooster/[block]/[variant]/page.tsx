import Link from "next/link";
import { notFound } from "next/navigation";
import { ProgramDays } from "@/components/overview";
import { requireUser } from "@/lib/auth";
import { getProgramById } from "@/lib/data";
import { shortDate, today } from "@/lib/format";
import { canSeeRotation, getRotationStart, getSlot } from "@/lib/rotation";
import { cycleWeeks, parseSlot, schemaNumber, slotName, VARIANTS, WEEKS } from "@/lib/rotation-rules";

export const metadata = { title: "Groepsrooster" };

export default async function RotationSlotPage({ params, searchParams }: { params: { block: string; variant: string }; searchParams: { saved?: string } }) {
  const me = await requireUser("trainer");
  if (!(await canSeeRotation(me))) notFound();
  const key = parseSlot(params);
  if (!key) notFound();
  const slot = await getSlot(key.block, key.variant);
  if (!slot) notFound();
  const [program, start] = await Promise.all([getProgramById(slot.programId), getRotationStart()]);
  if (!program) notFound();
  const dates = cycleWeeks(start, today()).find((w) => w.week === key.block)!;
  const idx = (key.block - 1) * 3 + VARIANTS.indexOf(key.variant);
  const at = (i: number) => ({ block: Math.floor(i / 3) + 1, variant: VARIANTS[i % 3] });
  const prev = at((idx + WEEKS * 3 - 1) % (WEEKS * 3));
  const next = at((idx + 1) % (WEEKS * 3));

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/trainer/groups/rooster" className="body-sm">← Groepsrooster</Link>
          <h1 className="h1">{slotName(key.block, key.variant)}</h1>
          <p className="muted">
            Schema {schemaNumber(key.block, key.variant)} van 24 · week {key.block}: {shortDate(dates.from)} – {shortDate(dates.to)}
          </p>
        </div>
        <div className="actions">
          <Link href={`/trainer/groups/rooster/${key.block}/${key.variant}/bewerken`} className="btn btn-primary">Aanpassen</Link>
          <Link href={`/print/schema?program=${program.id}`} className="btn">Print / PDF</Link>
          <Link href={`/trainer/schemas/copy?from=${program.id}`} className="btn btn-ghost">Kopiëren naar cliënten</Link>
        </div>
      </div>
      {searchParams.saved && <p className="notice" role="status">Schema opgeslagen. Alle groepsuren op deze dag gebruiken nu deze versie.</p>}
      {program.notes && <p>{program.notes}</p>}
      <ProgramDays program={program} />
      <div className="actions" style={{ justifyContent: "space-between" }}>
        <Link href={`/trainer/groups/rooster/${prev.block}/${prev.variant}`} className="btn btn-ghost">← {slotName(prev.block, prev.variant)}</Link>
        <Link href={`/trainer/groups/rooster/${next.block}/${next.variant}`} className="btn btn-ghost">{slotName(next.block, next.variant)} →</Link>
      </div>
    </>
  );
}
