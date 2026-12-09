import Link from "next/link";
import { notFound } from "next/navigation";
import { ProgramDays } from "@/components/overview";
import { requireUser } from "@/lib/auth";
import { getProgramById } from "@/lib/data";
import { shortDate, today } from "@/lib/format";
import { canSeeRotation, getRotationStart, getSlot } from "@/lib/rotation";
import { BLOCKS, blockDates, DAYS_OF_VARIANT, parseSlot, VARIANTS } from "@/lib/rotation-rules";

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
  const dates = blockDates(start, today()).find((b) => b.block === key.block)!;
  const idx = (key.block - 1) * 3 + VARIANTS.indexOf(key.variant);
  const at = (i: number) => ({ block: Math.floor(i / 3) + 1, variant: VARIANTS[i % 3] });
  const prev = idx > 0 ? at(idx - 1) : null;
  const next = idx < BLOCKS * 3 - 1 ? at(idx + 1) : null;

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/trainer/groups/rooster" className="body-sm">← Groepsrooster</Link>
          <h1 className="h1">Blok {key.block} · Training {key.variant}</h1>
          <p className="muted">
            {shortDate(dates.from)} – {shortDate(dates.to)} · op {DAYS_OF_VARIANT[key.variant]}
          </p>
        </div>
        <div className="actions">
          <Link href={`/trainer/groups/rooster/${key.block}/${key.variant}/bewerken`} className="btn btn-primary">Aanpassen</Link>
          <Link href={`/print/schema?program=${program.id}`} className="btn">Print / PDF</Link>
          <Link href={`/trainer/schemas/copy?from=${program.id}`} className="btn btn-ghost">Kopiëren naar cliënten</Link>
        </div>
      </div>
      {searchParams.saved && <p className="notice" role="status">Training opgeslagen. Alle groepsuren gebruiken nu deze versie.</p>}
      {program.notes && <p>{program.notes}</p>}
      <ProgramDays program={program} />
      <div className="actions" style={{ justifyContent: "space-between" }}>
        {prev ? <Link href={`/trainer/groups/rooster/${prev.block}/${prev.variant}`} className="btn btn-ghost">← Blok {prev.block} · {prev.variant}</Link> : <span />}
        {next && <Link href={`/trainer/groups/rooster/${next.block}/${next.variant}`} className="btn btn-ghost">Blok {next.block} · {next.variant} →</Link>}
      </div>
    </>
  );
}
