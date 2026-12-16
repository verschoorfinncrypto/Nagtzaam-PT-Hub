import { notFound } from "next/navigation";
import { FunctionTestResults, SelfReportForm, SelfReportList } from "@/components/function-tests";
import { requireUser } from "@/lib/auth";
import { shortDate } from "@/lib/format";
import { canSeeFunctionTests, getFunctionTests, getSelfReports, getStrengthTests } from "@/lib/function-tests-server";
import { StrengthTestResults } from "@/components/strength-tests";

export const metadata = { title: "Testen" };

export default async function TestsPage({ searchParams }: { searchParams: { t?: string } }) {
  const me = await requireUser("client");
  if (!(await canSeeFunctionTests())) notFound();
  const [tests, reports, strength] = await Promise.all([getFunctionTests(me.id), getSelfReports(me.id), getStrengthTests(me.id)]);
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Testen</h1>
          <p className="muted">Je trainer test ongeveer elke 8 weken hoe opstaan, lopen en wandelen gaan, en hoeveel knijpkracht je hebt. Hier zie je je resultaten en hoe ze veranderen.</p>
        </div>
      </div>
      <section className="card" id="functietesten">
        <div className="card-head">
          <h2 className="h2">Jouw testresultaten</h2>
          {tests.length > 0 && <span className="body-sm muted">{tests.length} {tests.length === 1 ? "testdag" : "testdagen"} sinds {shortDate(tests[0].date)}</span>}
        </div>
        <FunctionTestResults rows={tests} test={searchParams.t} baseHref="/tests" canDelete={false} />
      </section>
      {strength.length > 0 && (
        <section className="card" id="krachttesten">
          <h2 className="h2">Jouw krachttesten</h2>
          <StrengthTestResults rows={strength} canDelete={false} />
        </section>
      )}
      <div className="grid grid-2">
        <section className="card">
          <h2 className="h2">Hoe gaat het met je?</h2>
          <SelfReportForm last={reports[reports.length - 1] ?? null} />
        </section>
        <section className="card">
          <h2 className="h2">Jouw antwoorden</h2>
          <SelfReportList rows={reports} canDelete />
        </section>
      </div>
    </>
  );
}
