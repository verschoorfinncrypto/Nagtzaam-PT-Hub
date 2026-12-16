import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { DeleteClientButton } from "@/components/DeleteClientButton";
import { CheckinCard, ProgramDays, RecentWorkouts } from "@/components/overview";
import { BodyProfileForm, MeasurementForm, MeasurementSummary, MeasurementTable } from "@/components/measurements";
import { ProgressView } from "@/components/ProgressView";
import { setFunctionTestsPublished, stopProgram, updateClient, viewAsClient } from "@/lib/actions";
import { FunctionTestForm, FunctionTestResults, RetestHint, SelfReportList } from "@/components/function-tests";
import { canSeeFunctionTests, getFunctionTests, getFunctionTestsPublished, getSelfReports, getStrengthTests } from "@/lib/function-tests-server";
import { StrengthTestForms, StrengthTestResults } from "@/components/strength-tests";
import { displayEmail, hasLogin, requireClientAccess, requireUser } from "@/lib/auth";
import { InviteCard } from "@/components/InviteCard";
import { mailConfigured } from "@/lib/mail";
import { getActiveProgram, getBodyWeights, getCheckins, getTrainers, getWorkouts } from "@/lib/data";

export const metadata = { title: "Cliënt" };

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { created?: string; program?: string; ex?: string; m?: string; t?: string; tests?: string };
}) {
  const me = await requireUser("trainer");
  const { client } = await requireClientAccess(Number(params.id));
  const showTests = await canSeeFunctionTests();
  const [tests, reports, testsPublished, strength] = showTests
    ? await Promise.all([getFunctionTests(client.id), getSelfReports(client.id), getFunctionTestsPublished(), getStrengthTests(client.id)])
    : [[], [], false, []];
  const [program, weights, recent, trainers, checkins] = await Promise.all([
    getActiveProgram(client.id),
    getBodyWeights(client.id, 3650),
    getWorkouts(client.id, 8),
    getTrainers(),
    getCheckins(client.id),
  ]);
  const trainerName = trainers.find((t) => t.id === client.trainerId)?.name;
  const email = displayEmail(client.email);
  const canLogin = hasLogin(client);

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/trainer" className="body-sm">← Cliënten</Link>
          <h1 className="h1">{client.name}</h1>
          <p className="muted">
            {client.goal ?? email ?? "Geen e-mailadres"}{" "}
            {!canLogin && <span className="tag">Geen login</span>}
          </p>
          <p className="body-sm">
            Trainer: {trainerName ? <b>{trainerName}</b> : <span className="tag tag-alert">Nog niet gekoppeld</span>}
          </p>
        </div>
        <div className="actions">
          <Link href={`/workouts/new?client=${client.id}`} className="btn btn-primary">Training loggen</Link>
          <Link href={`/trainer/schemas/new?client=${client.id}`} className="btn">
            {program ? "Schema aanpassen" : "Schema maken"}
          </Link>
          <form action={viewAsClient}>
            <input type="hidden" name="clientId" value={client.id} />
            <button type="submit" className="btn">Bekijk als cliënt</button>
          </form>
        </div>
      </div>

      {searchParams.created === "login" && (
        <p className="notice" role="status">Account aangemaakt. {client.name} kan nu inloggen met {client.email} en het startwachtwoord.</p>
      )}
      {searchParams.created === "nologin" && (
        <p className="notice" role="status">
          {client.name} is aangemaakt.{" "}
          {email ? <>Stuur nu bij <a href="#toegang">Toegang tot de hub</a> de uitnodiging, dan kiest {client.name.split(" ")[0]} zelf een wachtwoord.</> : <>Zonder e-mailadres kun je alles zelf bijhouden of via &quot;Bekijk als cliënt&quot; de hub testen.</>}
        </p>
      )}
      {searchParams.program && <p className="notice" role="status">Schema opgeslagen en actief gezet.</p>}

      <section className="stack">
        <div className="card-head">
          <h2 className="h2">Schema{program ? `: ${program.name}` : ""}</h2>
          {program && (
            <span className="actions">
              <Link href={`/print/schema?client=${client.id}`} className="btn btn-ghost btn-sm">Print / PDF</Link>
              <Link href={`/trainer/schemas/copy?from=${program.id}`} className="btn btn-ghost btn-sm">Kopiëren naar andere cliënten</Link>
            </span>
          )}
          {program && (
            <form action={stopProgram}>
              <input type="hidden" name="clientId" value={client.id} />
              <button type="submit" className="btn btn-ghost btn-sm">Schema stoppen</button>
            </form>
          )}
        </div>
        {program ? (
          <ProgramDays program={program} startHref={(id) => `/workouts/new?client=${client.id}&day=${id}`} />
        ) : (
          <div className="empty">Nog geen actief schema.</div>
        )}
      </section>

      <CheckinCard checkins={checkins} />

      <ProgressView
        clientId={client.id}
        exerciseId={searchParams.ex ? Number(searchParams.ex) : undefined}
        metric={searchParams.m}
        baseHref={`/trainer/clients/${client.id}`}
        bodyForm={
          <>
            <h3 className="h2">Meting invoeren voor {client.name.split(" ")[0]}</h3>
            <MeasurementForm clientId={client.id} />
          </>
        }
      />

      {showTests && (
        <section className="card" id="functietesten">
          <div className="card-head">
            <h2 className="h2">Functietesten</h2>
            <RetestHint rows={tests} />
          </div>
          {me.isAdmin && (
            <form action={setFunctionTestsPublished} className={testsPublished ? "actions" : "actions visibility-card"} style={{ justifyContent: "space-between", padding: testsPublished ? 0 : 12, borderRadius: 8 }}>
              <input type="hidden" name="published" value={testsPublished ? "false" : "true"} />
              <input type="hidden" name="back" value={`/trainer/clients/${client.id}`} />
              <span>
                <b>{testsPublished ? "Zichtbaar voor alle trainers en cliënten." : "Alleen zichtbaar voor jou."}</b>{" "}
                <span className="body-sm muted">
                  {testsPublished
                    ? "Trainers vullen testen in; cliënten zien hun eigen resultaten onder Testen."
                    : "Andere trainers en cliënten zien de testen nog niet. Via \"Bekijk als cliënt\" zie je wat de cliënt straks ziet."}
                </span>
              </span>
              <button type="submit" className={testsPublished ? "btn btn-sm" : "btn btn-sm btn-primary"}>
                {testsPublished ? "Weer verbergen" : "Vrijgeven voor iedereen"}
              </button>
            </form>
          )}
          {searchParams.tests && (
            <p className="notice" role="status">{searchParams.tests === "true" ? "Functietesten zijn nu zichtbaar voor iedereen." : "Functietesten zijn weer alleen zichtbaar voor jou."}</p>
          )}
          <FunctionTestResults rows={tests} test={searchParams.t} baseHref={`/trainer/clients/${client.id}`} canDelete />
          <div className="grid grid-2" style={{ alignItems: "start" }}>
            <div className="stack">
              <h3 className="h2">Test invoeren voor {client.name.split(" ")[0]}</h3>
              <FunctionTestForm clientId={client.id} />
            </div>
            <div className="stack">
              <h3 className="h2">Eigen ervaring van {client.name.split(" ")[0]}</h3>
              <p className="body-sm muted">Vult de cliënt zelf in onder Testen: pijn afgelopen week en hoe het gaat vergeleken met de start.</p>
              <SelfReportList rows={reports} canDelete={false} />
            </div>
          </div>
        </section>
      )}

      {showTests && (
        <section className="card" id="krachttesten">
          <div className="card-head">
            <h2 className="h2">Krachttesten</h2>
            <span className="body-sm muted">Voor personal en duo trajecten</span>
          </div>
          <StrengthTestResults rows={strength} canDelete />
          <h3 className="h2">Krachttest invoeren voor {client.name.split(" ")[0]}</h3>
          <StrengthTestForms clientId={client.id} />
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h2 className="h2">Metingen</h2>
          <span className="body-sm muted">laatste waarde per meting</span>
        </div>
        <MeasurementSummary rows={weights} profile={client} />
      </section>


      {weights.length > 0 && (
        <section className="card">
          <h2 className="h2">Alle metingen</h2>
          <MeasurementTable rows={weights} profile={client} />
        </section>
      )}

      <div className="grid grid-2">
        <section className="card">
          <h2 className="h2">Laatste trainingen</h2>
          <RecentWorkouts workouts={recent} />
        </section>
        <section className="card">
          <h2 className="h2">Lichaam (voor referentiewaarden)</h2>
          <BodyProfileForm profile={client} />
        </section>
      </div>

      <div className="grid grid-2">
        <section className="card">
          <h2 className="h2">Gegevens</h2>
          <ActionForm action={updateClient} submitLabel="Opslaan" submitClass="btn">
            <input type="hidden" name="clientId" value={client.id} />
            <label className="field">
              <span className="label">Naam</span>
              <input name="name" defaultValue={client.name} required />
            </label>
            <label className="field">
              <span className="label">Doel</span>
              <input name="goal" defaultValue={client.goal ?? ""} maxLength={300} />
            </label>
            <label className="field">
              <span className="label">Herkomst</span>
              <select name="source" defaultValue={client.source ?? ""}>
                <option value="">Onbekend</option>
                <option value="fysio">Doorgestroomd vanuit fysiotherapie</option>
                <option value="extern">Van buiten de praktijk</option>
              </select>
            </label>
            <label className="field">
              <span className="label">Trainer</span>
              <select name="trainerId" defaultValue={client.trainerId ?? ""}>
                {trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                <option value="">Nog niet gekoppeld</option>
              </select>
            </label>
            <label className="field">
              <span className="label">E-mail{canLogin ? "" : " (nodig om in te loggen)"}</span>
              <input name="email" type="email" defaultValue={email ?? ""} autoComplete="off" />
            </label>
            <label className="field">
              <span className="label">{canLogin ? "Nieuw wachtwoord (optioneel)" : "Wachtwoord instellen (optioneel)"}</span>
              <input name="password" type="text" minLength={10} autoComplete="new-password" placeholder={canLogin ? "Leeg laten om niet te wijzigen" : "Minstens 10 tekens; dan kan de cliënt zelf inloggen"} />
            </label>
          </ActionForm>
          <div className="danger-zone">
            <DeleteClientButton clientId={client.id} name={client.name} withLabel />
          </div>
        </section>
        <section className="card" id="toegang">
          <h2 className="h2">Toegang tot de hub</h2>
          <InviteCard userId={client.id} email={email} canLogin={canLogin} mailReady={mailConfigured()} />
          {client.termsAcceptedAt && (
            <p className="hint">Voorwaarden geaccepteerd op {client.termsAcceptedAt.toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam" })} (versie {client.termsVersion}).</p>
          )}
        </section>
      </div>
    </>
  );
}
