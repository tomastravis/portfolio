import { careerMonth, careerRecords, type CareerCanvas as Canvas } from "./career";
import { profileText, type Language } from "./i18n";

export function CareerCanvas({ canvas, language, disabled, change, undo, close }: {
  canvas: Canvas; language: Language; disabled: boolean; change: (canvas: Canvas) => void;
  undo?: () => void; close: () => void;
}) {
  const es = language === "es";
  const records = careerRecords.filter(record => canvas.roles.includes(record.id));
  const compare = canvas.layout === "compare";
  const now = new Date();
  const currentMonth = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const periods = records.map(role => ({
    role, start: careerMonth(role.start),
    end: role.end === "Present" ? currentMonth : careerMonth(role.end),
  }));
  const first = periods[0];
  const last = periods.reduce((latest, period) => period.end > latest.end ? period : latest, first);
  const span = last.end + 1 - first.start;
  const labels = es ? { intern: "Prácticas", engineer: "Ingeniería", research: "Investigación" } :
    { intern: "Internship", engineer: "Engineering", research: "Research" };
  function focus(id: typeof records[number]["id"]) {
    change({ layout: "timeline", roles: [id] });
    requestAnimationFrame(() => document.getElementById("career-heading")?.focus());
  }
  return <section className="career-canvas" aria-labelledby="career-heading">
    <div className="canvas-heading">
      <h2 id="career-heading" tabIndex={-1}>{es ? "Trayectoria profesional" : "Career map"}</h2>
      <button type="button" onClick={close} disabled={disabled}>{es ? "Cerrar" : "Close"}</button>
    </div>
    <div className="canvas-controls" aria-label={es ? "Vista de trayectoria" : "Career view"} role="group">
      <button type="button" disabled={disabled} aria-pressed={!compare} onClick={() => change({ ...canvas, layout: "timeline" })}>{es ? "Cronología" : "Timeline"}</button>
      <button type="button" disabled={disabled || records.length < 2} aria-pressed={compare} onClick={() => change({ ...canvas, layout: "compare" })}>{es ? "Comparar" : "Compare"}</button>
      {records.length < careerRecords.length && <button type="button" disabled={disabled} onClick={() => change({ ...canvas, roles: careerRecords.map(role => role.id) })}>{es ? "Ver todos" : "Show all"}</button>}
      {undo && <button type="button" disabled={disabled} onClick={undo}>{es ? "Deshacer" : "Undo"}</button>}
    </div>
    <p className="sr-only" role="status">{es ? "Puestos visibles" : "Visible roles"} · {records.map(role => role.role).join(", ")}</p>
    {periods.length > 1 && <figure className="role-periods">
      <figcaption>{es ? "Cuándo coincidieron los puestos" : "How the roles overlap"}</figcaption>
      {periods.map(({ role, start, end }) => <button type="button" className="role-period"
        key={role.id} disabled={disabled} onClick={() => focus(role.id)}
        aria-label={`${es ? "Aislar" : "Explore"} · ${role.role} · ${profileText(role.start, language)} — ${profileText(role.end, language)}`}>
        <span>{labels[role.id]}</span>
        <span className="period-track" aria-hidden="true"><i data-role={role.id} style={{
          insetInlineStart: `${100 * (start - first.start) / span}%`,
          width: `${100 * (end + 1 - start) / span}%`,
        }} /></span>
      </button>)}
      <div className="period-axis" aria-hidden="true"><span>{profileText(first.role.start, language)}</span><span>{profileText(last.role.end, language)}</span></div>
    </figure>}
    <ol className={compare ? "career-records compare-records" : "career-records timeline-records"}>
      {records.map(record => <li key={record.id}>
        <p className="fact-date">{profileText(`${record.start} — ${record.end}`, language)}</p>
        <h3 lang="en">{record.role}</h3>
        <p className="fact-subtitle">{record.company}</p>
        <details><summary>{es ? "Trabajo documentado" : "Recorded work"}</summary>
          <ul className="highlights">{record.highlights.map(item => <li key={item}>{profileText(item, language)}</li>)}</ul>
        </details>
        {records.length > 1 && <button type="button" className="role-focus" disabled={disabled} aria-label={`${es ? "Aislar" : "Focus on"} · ${record.role}`} onClick={() => focus(record.id)}>{es ? "Aislar puesto" : "Focus on role"}</button>}
      </li>)}
    </ol>
  </section>;
}
