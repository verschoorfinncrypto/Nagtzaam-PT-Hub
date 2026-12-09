import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupSessionForm } from "@/components/GroupSessionForm";
import { requireUser } from "@/lib/auth";
import { getGroup, getLastSets } from "@/lib/data";
import { today } from "@/lib/format";
import { canSeeRotation, getRotationToday } from "@/lib/rotation";
import { DAYS_OF_VARIANT } from "@/lib/rotation-rules";

export const metadata = { title: "Groepssessie loggen" };

export default async function GroupSessionPage({ params }: { params: { id: string } }) {
  const me = await requireUser("trainer");
  const group = await getGroup(Number(params.id));
  if (!group) notFound();
  const rot = group.program || !(await canSeeRotation(me)) ? null : await getRotationToday();
  const days = group.program
    ? group.program.days.map((d) => ({ id: d.id, name: d.name, items: d.items }))
    : !rot
      ? []
      : rot.programs.flatMap(({ variant, program }) =>
        program.days.slice(0, 1).map((d) => ({ id: d.id, name: `Blok ${rot!.block} · Training ${variant} (${DAYS_OF_VARIANT[variant]})`, items: d.items, variant })),
      );
  const defaultDayId = rot ? (days as { id: number; variant?: string }[]).find((d) => d.variant === rot.variant)?.id : undefined;
  const previous: Record<number, Record<number, number>> = {};
  await Promise.all(
    group.members.map(async (m) => {
      const last = await getLastSets(m.id);
      previous[m.id] = Object.fromEntries(Object.entries(last).map(([ex, v]) => [Number(ex), v.sets[v.sets.length - 1]?.weight ?? 0]));
    }),
  );
  return (
    <>
      <div className="page-head">
        <div>
          <Link href={`/trainer/groups/${group.id}`} className="body-sm">← {group.name}</Link>
          <h1 className="h1">Groepssessie loggen</h1>
          <p className="muted">{group.name}{group.schedule ? ` · ${group.schedule}` : ""}</p>
        </div>
      </div>
      {days.length === 0 ? (
        <div className="empty">
          Er is nog geen training. <Link href={`/trainer/groups/${group.id}/schema`}>Maak een groepsschema</Link>.
        </div>
      ) : group.members.length === 0 ? (
        <div className="empty">
          Deze groep heeft nog geen leden. <Link href={`/trainer/groups/${group.id}/edit`}>Voeg leden toe</Link>.
        </div>
      ) : (
        <GroupSessionForm
          groupId={group.id}
          days={days}
          defaultDayId={defaultDayId}
          members={group.members}
          previous={previous}
          defaultDate={today()}
        />
      )}
    </>
  );
}
