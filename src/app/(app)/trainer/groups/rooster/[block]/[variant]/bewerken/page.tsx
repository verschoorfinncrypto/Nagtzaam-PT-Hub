import Link from "next/link";
import { notFound } from "next/navigation";
import { ProgramBuilder } from "@/components/ProgramBuilder";
import { requireUser } from "@/lib/auth";
import { getExerciseFacets, getExerciseOptions, getProgramById } from "@/lib/data";
import { canSeeRotation, getSlot } from "@/lib/rotation";
import { parseSlot } from "@/lib/rotation-rules";

export const metadata = { title: "Roostertraining aanpassen" };

export default async function EditRotationSlotPage({ params }: { params: { block: string; variant: string } }) {
  const me = await requireUser("trainer");
  if (!(await canSeeRotation(me))) notFound();
  const key = parseSlot(params);
  if (!key) notFound();
  const slot = await getSlot(key.block, key.variant);
  if (!slot) notFound();
  const [p, exercises, facets] = await Promise.all([getProgramById(slot.programId), getExerciseOptions(), getExerciseFacets()]);
  if (!p) notFound();
  const label = `Blok ${key.block} · Training ${key.variant}`;
  return (
    <>
      <div className="page-head">
        <div>
          <Link href={`/trainer/groups/rooster/${key.block}/${key.variant}`} className="body-sm">← {label}</Link>
          <h1 className="h1">Training aanpassen</h1>
        </div>
      </div>
      <ProgramBuilder
        clients={[]}
        meId={me.id}
        exercises={exercises}
        categories={facets.categories}
        activeByClient={{}}
        rotation={{ slotId: slot.id, label }}
        initial={{
          name: p.name,
          notes: p.notes ?? "",
          days: p.days.map((d) => ({
            name: d.name,
            items: d.items.map((i) => ({ exerciseId: i.exerciseId, section: i.section, sets: i.sets, reps: i.reps, rpe: i.rpe, rest: i.rest, painLimit: i.painLimit, load: i.load, notes: i.notes })),
          })),
        }}
      />
    </>
  );
}
