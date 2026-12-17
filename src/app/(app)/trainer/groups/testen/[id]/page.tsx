import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { FunctionTestForm, FunctionTestResults, RetestHint } from "@/components/function-tests";
import { requireUser } from "@/lib/auth";
import { deleteParticipant, updateParticipant } from "@/lib/actions";
import { canSeeFunctionTests, getGroupTests, getParticipant } from "@/lib/function-tests-server";

export const metadata = { title: "Groepsdeelnemer" };

export default async function ParticipantPage({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  await requireUser("trainer");
  if (!(await canSeeFunctionTests())) notFound();
  const p = await getParticipant(Number(params.id));
  if (!p) notFound();
  const tests = await getGroupTests(p.id);
  const back = p.groupLabel ? `/trainer/groups/testen?g=${encodeURIComponent(p.groupLabel)}` : "/trainer/groups/testen";
  return (
    <>
      <div className="page-head">
        <div>
          <p className="body-sm"><Link href={back}>← Groepstesten</Link></p>
          <h1 className="h1">Deelnemer {p.label}</h1>
          <p className="muted">
            {p.groupLabel ? `Groepsuur ${p.groupLabel}` : "Geen groepsuur"}
            {p.note ? ` · ${p.note}` : ""}
            {!p.active ? " · gestopt" : ""}
          </p>
        </div>
      </div>
      <section className="card" id="functietesten">
        <div className="card-head">
          <h2 className="h2">Functietesten</h2>
          <RetestHint rows={tests} />
        </div>
        <FunctionTestResults rows={tests} test={searchParams.t} baseHref={`/trainer/groups/testen/${p.id}`} canDelete group />
        <h3 className="h2">Test invoeren</h3>
        <FunctionTestForm participantId={p.id} />
      </section>
      <section className="card">
        <h2 className="h2">Deelnemer aanpassen</h2>
        <ActionForm action={updateParticipant} submitLabel="Opslaan">
          <input type="hidden" name="id" value={p.id} />
          <div className="field-row">
            <label className="field">
              <span className="label">Label</span>
              <input name="label" required maxLength={40} defaultValue={p.label} />
            </label>
            <label className="field">
              <span className="label">Groepsuur</span>
              <input name="groupLabel" maxLength={40} defaultValue={p.groupLabel ?? ""} />
            </label>
          </div>
          <label className="field">
            <span className="label">Notitie</span>
            <input name="note" maxLength={200} defaultValue={p.note ?? ""} />
          </label>
          <label className="check">
            <input type="checkbox" name="active" defaultChecked={p.active} /> Traint nog mee
          </label>
        </ActionForm>
        <details>
          <summary className="body-sm">Deelnemer verwijderen</summary>
          <form action={deleteParticipant} className="actions">
            <input type="hidden" name="id" value={p.id} />
            <span className="body-sm muted">Verwijdert ook alle testresultaten van deze deelnemer. Liever bewaren? Zet dan &quot;Traint nog mee&quot; uit.</span>
            <button type="submit" className="btn btn-sm">Definitief verwijderen</button>
          </form>
        </details>
      </section>
    </>
  );
}
