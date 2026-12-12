import { useEffect, useId, useRef } from "react";
import type { SkillFocus, TechnologyFact } from "./conversation";
import { profileText, type Language } from "./i18n";
import { careerRecords, type CareerCanvas } from "./career";

type Props = {
  records: TechnologyFact[];
  focus: SkillFocus;
  language: Language;
  disabled: boolean;
  select: (next: SkillFocus) => void;
  explore: (canvas: CareerCanvas) => void;
};

export function SkillMap({ records, focus, language, disabled, select, explore }: Props) {
  const skill = records.find(item => item.name === focus.skill) ?? records[0];
  const roles = careerRecords.filter(role => skill.evidence.some(link => link.role === role.role && link.company === role.company));
  const open = roles.find(role => role.role === focus.role);
  const es = language === "es";
  const detailId = useId();
  const optics = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = optics.current;
    if (!element || !roles.length || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.dataset.visible = "true";
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [skill.name, roles.length]);
  return <section className="skill-atlas" aria-label={es ? "Mapa de habilidades" : "Skill map"}>
    <header className="atlas-bar">
      <span className="atlas-symbol" aria-hidden="true">⌁</span>
      <span>{es ? "Mapa de habilidades" : "Skill map"}</span>
      <span className="atlas-category">{profileText(skill.category, language)}</span>
    </header>
    {records.length > 1 && <div className="atlas-switch" role="group" aria-label={es ? "Seleccionar tecnología" : "Select technology"}>
      {records.map(item => <button key={item.name} type="button" disabled={disabled} aria-pressed={item.name === skill.name}
        onClick={() => select({ skill: item.name, role: item.evidence.some(link => link.role === focus.role) ? focus.role : null })}>
        {item.name}<small>{item.evidence.length ? (es ? "Con experiencia documentada" : "Role documented") : (es ? "En el perfil" : "Listed in profile")}</small>
      </button>)}
    </div>}
    <div className="atlas-field" data-linked={!!roles.length}>
      <div className="atlas-origin"><span>{es ? "Tecnología" : "Technology"}</span><h3>{skill.name}</h3></div>
      <div className="atlas-optics" ref={optics} aria-hidden="true" key={skill.name}><i /></div>
      <div className="atlas-destination">
        <span className="atlas-caption">{roles.length ? (es ? "Dónde la usó" : "Where he used it") : (es ? "Registro del perfil" : "Profile entry")}</span>
        {roles.length ? roles.map(role => <button type="button" className="atlas-role" disabled={disabled} key={role.id}
          aria-expanded={focus.role === role.role} aria-controls={detailId} onClick={() => select({ skill: skill.name, role: focus.role === role.role ? null : role.role })}>
          <strong>{role.company}</strong><small lang="en">{role.role}</small>
          <span className="atlas-toggle">{open?.id === role.id
            ? (es ? "Ocultar detalles" : "Hide role details")
            : (es ? "Ver detalles" : "Show role details")}</span>
        </button>) : <p>{es ? "Figura entre sus habilidades. El perfil no indica un puesto concreto." : "Listed as a skill. The profile gives no specific role."}</p>}
      </div>
    </div>
    <div id={detailId} hidden={!open} className="atlas-detail">
      {open && <><span>{profileText(`${open.start} — ${open.end}`, language)}</span>
        {skill.evidence.filter(item => item.role === open.role && item.company === open.company).map(item =>
          <blockquote key={item.detail}>{profileText(item.detail, language)}</blockquote>)}
        <button className="role-focus" type="button" disabled={disabled} onClick={() => explore({ layout: "timeline", roles: [open.id] })}>
          {es ? "Ver puesto en la cronología" : "View role on timeline"} <span aria-hidden="true">→</span>
        </button></>}
    </div>
    <footer className="atlas-source">{profileText(skill.source, language)}</footer>
  </section>;
}
