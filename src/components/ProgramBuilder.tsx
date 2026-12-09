"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { quickAddExercise, saveProgram } from "@/lib/actions";
import { PROGRAM_LIMITS } from "@/lib/limits";
import { videoHref } from "@/lib/video";
import { isSection, SECTION_LABEL, SECTIONS, type Section } from "@/lib/sections";
import { ExercisePicker, type PickerExercise } from "./ExercisePicker";
import { GripIcon, useLongPressSort } from "./useLongPressSort";

type Exercise = PickerExercise;
type Item = {
  key: number;
  section: Section;
  exerciseId: number | "";
  sets: string;
  reps: string;
  rpe: string;
  rest: string;
  painLimit: string;
  load: string;
  notes: string;
  /** Getypte naam die nog niet in de database staat. */
  missing: string;
};
type Day = { key: number; name: string; items: Item[] };

export type ProgramInit = {
  name: string;
  notes: string;
  days: {
    name: string;
    items: {
      exerciseId: number;
      section?: string;
      sets: number;
      reps: string;
      rpe: string | null;
      rest: string | null;
      painLimit: string | null;
      load: string | null;
      notes: string | null;
    }[];
  }[];
};

/** Enter in een invoerveld mag het formulier niet versturen; alleen de opslaan-knop doet dat. */
function preventEnterSubmit(e: React.KeyboardEvent<HTMLFormElement>) {
  const t = e.target as HTMLElement;
  if (e.key === "Enter" && t.tagName === "INPUT" && (t as HTMLInputElement).type !== "submit") e.preventDefault();
}

let k = 1;
const emptyItem = (section: Section = "main"): Item => ({ key: k++, section, exerciseId: "", sets: "3", reps: "8", rpe: "", rest: "", painLimit: "", load: "", notes: "", missing: "" });

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary" disabled={pending}>
      {pending ? "Opslaan…" : "Schema opslaan en activeren"}
    </button>
  );
}

/** tbody per blok waarin rijen met de greep te verslepen zijn. */
type SortApi = ReturnType<typeof useLongPressSort<Item>>;
function SortableBody({
  items,
  onReorder,
  children,
}: {
  items: Item[];
  onReorder: (next: Item[]) => void;
  children: {
    header: React.ReactNode;
    row: (it: Item, index: number, sort: { handle: ReturnType<SortApi["handleProps"]>; row: ReturnType<SortApi["rowProps"]> }) => React.ReactNode;
    footer: React.ReactNode;
  };
}) {
  const s = useLongPressSort(items, (i) => i.key, onReorder);
  return (
    <tbody ref={s.containerRef as React.RefObject<HTMLTableSectionElement>}>
      {children.header}
      {items.map((it, i) => children.row(it, i, { handle: s.handleProps(it.key, `Oefening ${i + 1}`), row: s.rowProps(it.key) }))}
      {children.footer}
    </tbody>
  );
}

function QuickAdd({
  name,
  categories,
  onAdded,
}: {
  name: string;
  categories: string[];
  onAdded: (e: Exercise) => void;
}) {
  const [category, setCategory] = useState("Overig");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="quick-add">
      <span className="body-sm">
        <b>{name}</b> staat nog niet in de database.
      </span>
      <select className="compact" aria-label="Categorie nieuwe oefening" value={category} onChange={(e) => setCategory(e.target.value)}>
        {[...new Set([...categories, "Overig"])].map((c) => <option key={c}>{c}</option>)}
      </select>
      <button
        type="button"
        className="btn btn-sm btn-primary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError("");
            const res = await quickAddExercise(name, category);
            if ("error" in res && res.error) setError(res.error);
            else if ("exercise" in res && res.exercise) onAdded(res.exercise);
          })
        }
      >
        {pending ? "Toevoegen…" : "+ Toevoegen"}
      </button>
      {error && <span className="error">{error}</span>}
    </div>
  );
}

export function ProgramBuilder({
  clients,
  meId,
  clientId,
  exercises: initialExercises,
  categories,
  initial,
  activeByClient,
  returnTo,
  group,
  rotation,
}: {
  clients: { id: number; name: string; trainerId: number | null; trainerName: string | null }[];
  meId: number;
  clientId?: number;
  exercises: Exercise[];
  categories: string[];
  initial?: ProgramInit;
  /** Naam van het actieve schema per cliënt, om te waarschuwen dat het wordt vervangen. */
  activeByClient: Record<number, string>;
  returnTo?: "schemas";
  /** Groepsschema i.p.v. cliëntschema: geen cliëntkeuze. */
  group?: { id: number; name: string };
  /** Schema uit het groepsrooster (blok + variant). */
  rotation?: { slotId: number; label: string };
}) {
  const fixedTarget = group ? { label: "Groep", name: group.name } : rotation ? { label: "Groepsrooster", name: rotation.label } : null;
  const [exercises, setExercises] = useState(initialExercises);
  const [client, setClient] = useState<number | "">(clientId ?? "");
  const [days, setDays] = useState<Day[]>(() =>
    initial?.days.length
      ? initial.days.map((d) => ({
          key: k++,
          name: d.name,
          items: d.items.map((it) => ({
            key: k++,
            section: isSection(it.section) ? it.section : "main",
            exerciseId: it.exerciseId,
            sets: String(it.sets),
            reps: it.reps,
            rpe: it.rpe ?? "",
            rest: it.rest ?? "",
            painLimit: it.painLimit ?? "",
            load: it.load ?? "",
            notes: it.notes ?? "",
            missing: "",
          })),
        }))
      : [{ key: k++, name: "Dag A", items: [emptyItem()] }],
  );
  const [state, action] = useFormState(saveProgram, {});
  const clientName = clients.find((c) => c.id === client)?.name;
  const replaces = client !== "" ? activeByClient[client] : undefined;

  const payload = JSON.stringify(
    days.map((d) => ({
      name: d.name,
      items: d.items
        .filter((i) => i.exerciseId !== "")
        .map((i) => ({
          exerciseId: i.exerciseId,
          section: i.section,
          sets: parseInt(i.sets, 10) || 1,
          reps: i.reps,
          rpe: i.rpe || undefined,
          rest: i.rest || undefined,
          painLimit: i.painLimit || undefined,
          load: i.load || undefined,
          notes: i.notes || undefined,
        })),
    })),
  );
  const unresolved = days.some((d) => d.items.some((i) => i.missing && i.exerciseId === ""));

  const setDay = (key: number, fn: (d: Day) => Day) => setDays((ds) => ds.map((d) => (d.key === key ? fn(d) : d)));
  const setItem = (dk: number, ik: number, patch: Partial<Item>) =>
    setDay(dk, (d) => ({ ...d, items: d.items.map((i) => (i.key === ik ? { ...i, ...patch } : i)) }));
  /** Items van één blok vervangen; de dag blijft geordend als warming-up → hoofdblok → cooling-down. */
  const setSectionItems = (dk: number, section: Section, next: Item[]) =>
    setDay(dk, (d) => ({ ...d, items: SECTIONS.flatMap((sec) => (sec === section ? next : d.items.filter((i) => i.section === sec))) }));

  return (
    <form action={action} className="stack" onKeyDown={preventEnterSubmit}>
      <input type="hidden" name="clientId" value={client} />
      <input type="hidden" name="payload" value={payload} />
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      {group && <input type="hidden" name="groupId" value={group.id} />}
      {rotation && <input type="hidden" name="rotationSlot" value={rotation.slotId} />}

      <section className="card">
        <div className="field-row">
          {fixedTarget ? (
            <div className="field">
              <span className="label">{fixedTarget.label}</span>
              <p className="h2">{fixedTarget.name}</p>
            </div>
          ) : (
          <label className="field">
            <span className="label">Cliënt</span>
            <select value={client} onChange={(e) => setClient(e.target.value ? Number(e.target.value) : "")} required>
              <option value="">Kies een cliënt…</option>
              {clients.some((c) => c.trainerId === meId) && (
                <optgroup label="Mijn cliënten">
                  {clients.filter((c) => c.trainerId === meId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </optgroup>
              )}
              <optgroup label="Overige cliënten">
                {clients.filter((c) => c.trainerId !== meId).map((c) => (
                  <option key={c.id} value={c.id}>{c.name} · {c.trainerName ?? "nog niet gekoppeld"}</option>
                ))}
              </optgroup>
            </select>
          </label>
          )}
          <label className="field">
            <span className="label">Naam van het schema</span>
            <input name="name" defaultValue={initial?.name ?? ""} placeholder="Bijv. Opbouw knie, blok 1" required maxLength={120} />
          </label>
        </div>
        {!fixedTarget && clientName && (
          <p className="hint">
            Schema voor <b>{clientName}</b>.{" "}
            {replaces ? (
              <>
                Vervangt het actieve schema &quot;{replaces}&quot;.{" "}
                {client !== clientId && <Link href={`/trainer/schemas/new?client=${client}`}>Dat schema laden om te bewerken</Link>}
              </>
            ) : (
              "Nog geen actief schema."
            )}
          </p>
        )}
        <label className="field">
          <span className="label">Toelichting voor de cliënt (optioneel)</span>
          <textarea name="notes" defaultValue={initial?.notes ?? ""} maxLength={2000} placeholder="Doel van dit blok, hoe vaak per week, waar op letten…" />
        </label>
        <p className="hint">
          Sets, reps, RPE, rust en een eventuele pijngrens schrijf jij voor. Belasting is optioneel: laat je die leeg, dan vult de cliënt het gewicht in tijdens het trainen.
        </p>
      </section>

      {days.map((d, di) => (
        <section key={d.key} className="card">
          <div className="ex-head">
            <input
              aria-label={`Naam dag ${di + 1}`}
              value={d.name}
              onChange={(e) => setDay(d.key, (x) => ({ ...x, name: e.target.value }))}
              style={{ fontWeight: 600, fontSize: 18 }}
            />
            {days.length > 1 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDays((ds) => ds.filter((x) => x.key !== d.key))}>
                Dag verwijderen
              </button>
            )}
          </div>
          <div className="table-wrap">
            <table className="builder">
              <thead>
                <tr>
                  <th aria-label="Volgorde" />
                  <th style={{ minWidth: 220 }}>Oefening</th>
                  <th>Sets</th>
                  <th>Reps</th>
                  <th>RPE</th>
                  <th>Rust</th>
                  <th>Pijngrens</th>
                  <th>Belasting <span className="muted" style={{ textTransform: "none", letterSpacing: 0 }}>(optioneel)</span></th>
                  <th>Notitie</th>
                  <th aria-label="Acties" />
                </tr>
              </thead>
              {SECTIONS.map((sec) => {
                const secItems = d.items.filter((i) => i.section === sec);
                return (
                  <SortableBody key={sec} items={secItems} onReorder={(items) => setSectionItems(d.key, sec, items)}>
                    {{
                      header: (
                        <tr className={`section-row section-${sec}`}>
                          <th colSpan={10}>
                            <span>{SECTION_LABEL[sec]}</span>
                            <span className="section-count">{secItems.length ? `${secItems.length} ${secItems.length === 1 ? "oefening" : "oefeningen"}` : "leeg"}</span>
                          </th>
                        </tr>
                      ),
                      row: (it, ii, sort) => (
                  <tr key={it.key} {...sort.row}>
                    <td className="grip-cell">
                      <button {...sort.handle}><GripIcon /></button>
                    </td>
                    <td>
                      <ExercisePicker
                        compact
                        exercises={exercises}
                        ariaLabel={`${SECTION_LABEL[sec]} oefening ${ii + 1}`}
                        value={it.exerciseId}
                        onChange={(id) => setItem(d.key, it.key, { exerciseId: id })}
                        onUnmatched={(text) => setItem(d.key, it.key, { missing: text.length >= 2 ? text : "" })}
                      />
                      {(() => {
                        const ex = it.exerciseId !== "" ? exercises.find((x) => x.id === it.exerciseId) : undefined;
                        return ex ? (
                          <a className="video-link" href={videoHref(ex.name, ex.videoUrl)} target="_blank" rel="noopener noreferrer">
                            ▶ Uitlegvideo{ex.videoUrl ? "" : " zoeken"}
                          </a>
                        ) : null;
                      })()}
                      {it.missing && it.exerciseId === "" && (
                        <QuickAdd
                          name={it.missing}
                          categories={categories}
                          onAdded={(ex) => {
                            setExercises((xs) => (xs.some((x) => x.id === ex.id) ? xs : [...xs, ex].sort((a, b) => a.name.localeCompare(b.name, "nl"))));
                            setItem(d.key, it.key, { exerciseId: ex.id, missing: "" });
                          }}
                        />
                      )}
                    </td>
                    <td><input className="compact" style={{ width: 56 }} inputMode="numeric" aria-label="Sets" value={it.sets} onChange={(e) => setItem(d.key, it.key, { sets: e.target.value })} /></td>
                    <td><input className="compact" style={{ width: 72 }} aria-label="Reps" maxLength={PROGRAM_LIMITS.reps} value={it.reps} onChange={(e) => setItem(d.key, it.key, { reps: e.target.value })} placeholder="8-10" /></td>
                    <td><input className="compact" style={{ width: 64 }} inputMode="decimal" aria-label="RPE" maxLength={PROGRAM_LIMITS.rpe} value={it.rpe} onChange={(e) => setItem(d.key, it.key, { rpe: e.target.value })} placeholder="7" /></td>
                    <td><input className="compact" style={{ width: 76 }} aria-label="Rust" maxLength={PROGRAM_LIMITS.rest} value={it.rest} onChange={(e) => setItem(d.key, it.key, { rest: e.target.value })} placeholder="90 s" /></td>
                    <td><input className="compact" style={{ width: 96 }} aria-label="Pijngrens" maxLength={PROGRAM_LIMITS.painLimit} value={it.painLimit} onChange={(e) => setItem(d.key, it.key, { painLimit: e.target.value })} placeholder="max 3/10" /></td>
                    <td><input className="compact" style={{ width: 104 }} aria-label="Belasting" maxLength={PROGRAM_LIMITS.load} value={it.load} onChange={(e) => setItem(d.key, it.key, { load: e.target.value })} placeholder="cliënt kiest" /></td>
                    <td><input className="compact" style={{ minWidth: 120 }} aria-label="Notitie" maxLength={PROGRAM_LIMITS.notes} value={it.notes} onChange={(e) => setItem(d.key, it.key, { notes: e.target.value })} placeholder="Tempo 3-1-1" /></td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" aria-label="Oefening verwijderen" onClick={() => setDay(d.key, (x) => ({ ...x, items: x.items.filter((i) => i.key !== it.key) }))}>×</button>
                    </td>
                  </tr>
                ),
                      footer: (
                        <tr className="section-add">
                          <td />
                          <td colSpan={9}>
                            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSectionItems(d.key, sec, [...secItems, emptyItem(sec)])}>
                              + Oefening in {SECTION_LABEL[sec].toLowerCase()}
                            </button>
                          </td>
                        </tr>
                      ),
                    }}
                  </SortableBody>
                );
              })}
            </table>
          </div>
        </section>
      ))}

      {days.length < 7 && (
        <div>
          <button
            type="button"
            className="btn"
            onClick={() => setDays((ds) => [...ds, { key: k++, name: `Dag ${String.fromCharCode(65 + ds.length)}`, items: [emptyItem()] }])}
          >
            + Trainingsdag
          </button>
        </div>
      )}

      {unresolved && <p className="error">Er staat nog een oefening die niet in de database staat. Voeg hem toe of kies een bestaande; anders wordt hij niet opgeslagen.</p>}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="actions">
        <Submit />
        <span className="hint">
          {rotation
            ? "Dit vervangt de training in het rooster; gelogde sessies blijven bewaard."
            : group
            ? "Dit wordt het groepsschema. Daarna kun je het in één keer bij alle leden zetten."
            : "Het vorige actieve schema van deze cliënt wordt gearchiveerd; gelogde trainingen blijven bewaard."}
        </span>
      </div>
    </form>
  );
}
