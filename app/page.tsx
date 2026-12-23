"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CanonicalIntent } from "./assistant";
import { acceptNarration, ConversationReply, type SkillFocus, resolveConversation, selectEvidence } from "./conversation";
import { SkillMap } from "./SkillMap";
import { CareerCanvas } from "./CareerCanvas";
import { careerChoice, readCanvas, type CareerCanvas as Canvas } from "./career";
import { profile } from "./profile";
import { explicitLanguage, Language, profileText, speechLanguage, ui } from "./i18n";

type Turn = { id: number; question: string; reply: ConversationReply; status: "pending" | "ready" | "failed" | "cancelled"; message?: string; quota?: boolean; selection?: Canvas };
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};

function Icon({ name }: { name: "arrow" | "mic" | "sound" | "stop" | "pause" | "play" }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === "arrow" && <path d="M12 19V5m-6 6 6-6 6 6" />}
    {name === "mic" && <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-3 0h6" /></>}
    {name === "sound" && <><path d="m11 4-6 5H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /></>}
    {name === "stop" && <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />}
    {name === "pause" && <path d="M9 5v14m6-14v14" />}
    {name === "play" && <path d="m8 5 11 7-11 7Z" />}
  </svg>;
}

function GlassSculpture({ active, paused, compact }: { active: boolean; paused: boolean; compact: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    function sync() {
      if (!player) return;
      if (reduced.matches || connection?.saveData) {
        player.pause();
        player.removeAttribute("data-playing");
      } else if (paused || !visible || document.hidden) {
        player.pause();
      } else {
        if (!player.hasAttribute("src")) {
          player.src = window.matchMedia("(max-width: 760px)").matches
            ? "/water-current-mobile.mp4" : "/water-current.mp4";
        }
        void player.play().catch(() => { /* Keep the still artwork if autoplay is unavailable. */ });
      }
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(player);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      player.pause();
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused]);

  return (
    <div className="glass-sculpture" data-active={active} aria-hidden="true">
      <Image
        className="glass-art"
        src="/water-current.webp"
        width={896}
        height={672}
        alt=""
        sizes={compact ? "110px" : "(min-width: 1400px) 890px, (min-width: 761px) 65vw, (min-width: 530px) 490px, 100vw"}
        fetchPriority="high"
        loading="eager"
        draggable={false}
      />
      <video ref={video} className="glass-art glass-film" muted playsInline loop preload="none" disablePictureInPicture
        onPlaying={event => event.currentTarget.setAttribute("data-playing", "")}
        onError={event => event.currentTarget.removeAttribute("data-playing")} />
    </div>
  );
}

function Evidence({ intent, ask, research, language }: { intent: CanonicalIntent; ask: (question: string) => void; research?: boolean; language: Language }) {
  const t = ui[language];
  if (intent === "experience") return <ol className="timeline">{[...profile.experience].filter(role => !research || role.role === "Deep Learning Research Assistant").sort((a, b) => (b.end === "Present" ? Infinity : Date.parse(b.end)) - (a.end === "Present" ? Infinity : Date.parse(a.end))).map(role => <li key={role.role}><span className="timeline-dot" /><div className="fact-date">{profileText(`${role.start} — ${role.end}`, language)}</div><h3 lang="en">{role.role}</h3><p className="fact-subtitle">{role.company}</p><details open={research || undefined}><summary>{t.role}</summary><ul className="highlights">{role.highlights.map(item => <li key={item}>{profileText(item, language)}</li>)}</ul></details></li>)}</ol>;
  if (intent === "education") return <ol className="timeline">{profile.education.map(item => <li key={item.degree}><span className="timeline-dot" /><div className="fact-date">{profileText("range" in item ? item.range : `${item.start} — ${item.completed}`, language)}</div><h3 lang={item.degree === "Erasmus" ? undefined : "en"}>{item.degree}</h3><p className="fact-subtitle">{item.institution}</p></li>)}</ol>;
  if (intent === "skills") return <div className="skill-map">{profile.skills.map(group => <section key={group.category}><h3>{profileText(group.category, language)}</h3><div className="tags">{group.items.map(item => <button key={item} onClick={() => ask(language === "es" ? `Háblame de ${item}` : `Tell me about ${item}`)}>{item}</button>)}</div></section>)}</div>;
  if (intent === "languages") return <dl className="language-list">{profile.languages.map(item => <div key={item.language}><dt>{profileText(item.language, language)}</dt><dd>{profileText(item.level, language)}</dd></div>)}</dl>;
  if (intent === "projects") return <div className="empty-fact">{profile.projects.map(project => <article key={project.name}><h3><a href={project.url} target="_blank" rel="noreferrer">{project.name} ↗</a></h3><p>{language === "es" ? t.projectSummary : project.summary}</p><p>{project.technologies.join(" · ")}</p></article>)}</div>;
  if (intent === "promotion") return <p className="empty-fact">{t.planned}</p>;
  return <p className="empty-fact">{t.empty}</p>;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const [queued, setQueued] = useState(false);
  const [listening, setListening] = useState(false);
  const [spoken, setSpoken] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState("");
  const [motionPaused, setMotionPaused] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [languageSelected, setLanguageSelected] = useState(false);
  const [canvasSteps, setCanvasSteps] = useState<Canvas[]>([]);
  const [map, setMap] = useState<(SkillFocus & { turn: number; skills: string[] }) | null>(null);
  const canvas = canvasSteps.at(-1);
  function showCanvas(next: Canvas) {
    const selection = readCanvas(next);
    if (!selection) return;
    setCanvasSteps(steps => {
      const current = steps.at(-1);
      if (current?.layout === selection.layout && current.roles.join() === selection.roles.join()) return steps;
      return [...steps.slice(-7), selection];
    });
  }
  function openCanvas(selection: Canvas) {
    setMap(null);
    showCanvas(selection);
    requestAnimationFrame(() => document.getElementById("career-heading")?.focus());
  }
  const hasConversation = turns.length > 0;
  const assistantLabel = language === "es" ? "IA" : "AI";
  const t = ui[language];
  const recognition = useRef<Recognition | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef<HTMLElement>(null);
  const request = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const spokenEnabled = useRef(false);

  useEffect(() => () => { recognition.current?.abort(); request.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);

  function changeLanguage(next: Language) {
    recognition.current?.abort(); window.speechSynthesis?.cancel();
    setListening(false); setSpeaking(false); setNotice(""); setLanguageSelected(true); setLanguage(next);
  }

  function speak(text: string, spokenLanguage: Language) {
    const messages = ui[spokenLanguage];
    if (!("speechSynthesis" in window)) { setNotice(messages.noSpeech); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLanguage[spokenLanguage]; utterance.rate = 1;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(item => item.lang === utterance.lang) ?? voices.find(item => item.lang.toLowerCase().startsWith(spokenLanguage));
    if (voice) utterance.voice = voice;
    else if (voices.length) { setNotice(messages.noVoice); return; }
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = event => { setSpeaking(false); if (!["canceled", "interrupted"].includes(event.error)) setNotice(messages.audioStopped); };
    window.speechSynthesis.speak(utterance);
  }

  function toggleVoice() {
    if (listening) { recognition.current?.stop(); return; }
    const browser = window as typeof window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Constructor) { setNotice(t.noRecognition); input.current?.focus(); return; }
    window.speechSynthesis?.cancel(); setSpeaking(false);
    const session = new Constructor();
    session.lang = speechLanguage[language]; session.interimResults = false; session.continuous = false;
    session.onresult = event => { setQuery(event.results[0][0].transcript.slice(0, 240)); input.current?.focus(); };
    session.onerror = event => { setListening(false); if (event.error !== "aborted") setNotice(event.error === "not-allowed" ? t.permission : t.capture); };
    session.onend = () => setListening(false);
    recognition.current = session;
    setNotice(t.privacy);
    try { session.start(); setListening(true); } catch { setListening(false); setNotice(t.startVoice); }
  }

  async function ask(question: string, retryId?: number) {
    const clean = question.trim();
    if (!clean || busy.current || clean.length > 240) return;
    busy.current = true; setPending(true); setQueued(false); setQuery(""); setNotice("");
    recognition.current?.abort(); setListening(false);
    window.speechSynthesis?.cancel(); setSpeaking(false);
    const history = turns.filter(turn => (retryId === undefined || turn.id < retryId) && turn.status === "ready").slice(-6).map(turn => turn.question);
    const dialogue = turns.filter(turn => (retryId === undefined || turn.id < retryId) && turn.status === "ready")
      .slice(-6).map(turn => ({ question: turn.question, answer: turn.reply.answer }));
    const plan = resolveConversation(clean, history, language, languageSelected);
    const messages = ui[plan.language];
    setLanguage(plan.language);
    if (explicitLanguage(clean)) setLanguageSelected(true);
    const id = retryId ?? (turns.at(-1)?.id ?? 0) + 1;
    const turn: Turn = { id, question: clean, reply: plan, status: "pending" };
    setTurns(previous => retryId ? previous.map(item => item.id === retryId ? turn : item) : [...previous, turn]);
    const controller = new AbortController(); request.current = controller;
    const timer = setTimeout(() => controller.abort(), 55_000);
    const update = (changes: Partial<Turn>) => setTurns(previous => previous.map(item => item.id === id ? { ...item, ...changes } : item));
    // Keep the reading position steady as evidence arrives. Only move to the
    // visitor's submitted question, once, if it isn't already on screen.
    requestAnimationFrame(() => {
      const element = document.getElementById(`turn-${id}`);
      if (element && element.getBoundingClientRect().top > window.innerHeight - 170) element.scrollIntoView({ behavior: "instant", block: "start" });
    });
    let answer = "";
    let quota = false;
    const currentTurn = retryId === undefined || retryId === turns.at(-1)?.id;
    try {
      const response = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json", "Accept-Language": plan.language }, body: JSON.stringify({ question: clean, history, dialogue, languageSelected, canvas: currentTurn ? canvas : undefined, visibleSkill: currentTurn && map ? { skill: map.skill, role: map.role, skills: map.skills } : undefined, language: plan.language }), signal: controller.signal });
      if (!response.ok || !response.body) throw new Error(response.status === 429 ? messages.rateLimit : messages.connection);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "", complete = false;
      while (true) {
        const chunk = await reader.read();
        buffer += decoder.decode(chunk.value, { stream: !chunk.done });
        const lines = buffer.split("\n"); buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.type === "queued") setQueued(true);
          if (event.type === "error") {
            quota = event.code === "quota";
            throw new Error(quota ? messages.aiQuota : event.code === "busy" ? messages.aiBusy : event.code === "timeout" ? messages.timeout : messages.aiUnavailable);
          }
          if (event.type === "done") {
            const narration = acceptNarration(event, plan);
            if (event.mode !== "assistant" || !narration) throw new Error(messages.unexpected);
            answer = narration; complete = true;
            const evidence = selectEvidence(plan, event.viewChoice, event.skills);
            const selected = careerChoice(event.viewChoice);
            if (currentTurn) {
              if (!selected && (evidence.view.type === "technology" || evidence.view.type === "comparison")) {
                const records = evidence.view.technologies;
                const skill = records.find(record => record.name === map?.skill) ?? records[0];
                const requestedRole = map ? event.skillRole ?? map.role : null;
                const role = skill.evidence.find(link => link.role === requestedRole)?.role ?? null;
                setMap({ turn: id, skills: records.map(item => item.name), skill: skill.name, role });
              } else setMap(null);
              if (selected) showCanvas(selected);
              else if (event.viewChoice === "none" || ["technology", "comparison", "profile"].includes(evidence.view.type)) setCanvasSteps([]);
            }
            update({ selection: selected ?? undefined, reply: { ...evidence, answer }, status: "ready", message: undefined });
          }
        }
        if (chunk.done) break;
      }
      if (!complete) throw new Error(messages.interrupted);
      if (spokenEnabled.current) speak(answer, plan.language);
    } catch (error) {
      const cancelled = controller.signal.reason === "user";
      update({ quota: quota && !cancelled, status: cancelled ? "cancelled" : "failed", message: cancelled ? messages.stopped : error instanceof TypeError ? messages.connection : error instanceof SyntaxError ? messages.interrupted : error instanceof Error && error.name !== "AbortError" ? error.message : messages.timeout });
    }
    finally { clearTimeout(timer); busy.current = false; setPending(false); }
  }

  function submit(event: FormEvent) { event.preventDefault(); void ask(query); }

  return <div className={`portfolio ${hasConversation ? "has-conversation" : ""} ${motionPaused ? "motion-paused" : ""}`}>
    <header className="site-header">
      <Link href="/" className="wordmark" aria-label={t.home}>
        <span className="monogram" aria-hidden="true">t.</span><span>Tomas Travis</span>
      </Link>
      <div className="header-actions">
        <label className="sr-only" htmlFor="language">{t.language}</label>
        <select id="language" value={language} disabled={pending} onChange={event => changeLanguage(event.target.value as Language)}>
          <option value="en" lang="en">English</option>
          <option value="es" lang="es">Español</option>
        </select>
        <a className="contact-link" href={profile.contact.github} target="_blank" rel="noreferrer">{t.contact} <Icon name="arrow" /></a>
      </div>
    </header>
    <main className="portfolio-main">
      <section className="intro" aria-labelledby="intro-title">
        <div className="intro-copy">
          <h1 id="intro-title" aria-label={`Tomas Travis ${assistantLabel}`}>
            <span className="first-name">Tomas</span>{" "}Travis <span className="assistant-label">{assistantLabel}</span>
          </h1>
          {!hasConversation && <p className="intro-description"><strong>{t.intro}</strong>{" "}{t.introMore}</p>}
        </div>
        <GlassSculpture active={listening || pending || speaking} paused={motionPaused} compact={hasConversation} />
        {!hasConversation && (
          <div className="suggestions" role="group" aria-label={t.suggested}>
            {[
              { label: language === "es" ? "Explorar habilidades" : "Explore a skill", question: language === "es" ? "¿Dónde usó Kubernetes?" : "Where did he use Kubernetes?" },
              { label: t.compareRoles, question: t.compareWork },
              { label: t.skills, question: t.askSkills },
              { label: t.education, question: t.askEducation },
            ].map(({ label, question }) => (
              <button key={label} disabled={pending || listening} onClick={() => void ask(question)}>
                {label}<Icon name="arrow" />
              </button>
            ))}
          </div>
        )}
      </section>
      <p className="sr-only" role="status">{turns.length ? `${pending ? t.preparing : t.updated}: ${t.answer} ${turns.length}.` : ""}</p>
      <div className="conversation" aria-label={t.conversation} aria-busy={pending}>
        {turns.map((turn, index) => { const tt = ui[turn.reply.language]; return <section lang={turn.reply.language} id={`turn-${turn.id}`} key={turn.id} ref={index === turns.length - 1 ? latest : undefined} className={`answer-section ${turn.reply.view.type === "conversation" ? "conversational-answer" : ""}`} aria-label={`${tt.answer}: ${turn.question}`}>
          <div className="question-bubble">{turn.question}</div>
          <div className="answer-heading"><span className="answer-mark" aria-hidden="true">t.</span><span>{turn.status === "failed" || turn.status === "cancelled" ? tt.serviceStatus : `Tomas Travis ${turn.reply.language === "es" ? "IA" : "AI"}`}</span>{turn.status === "ready" && turn.reply.view.type !== "conversation" && turn.reply.view.type !== "clarification" && <span className="source-note">{tt.source}</span>}</div>
          {turn.quota && <h2>{tt.quotaHeading}</h2>}
          {turn.message && <p className="fallback-note" role="status">{turn.message}</p>}
          {turn.quota && <a className="answer-contact quota-contact" href={profile.contact.github} target="_blank" rel="noreferrer">{tt.quotaLink} <Icon name="arrow" /></a>}
          {turn.status === "ready" && !turn.selection && turn.reply.view.type === "profile" && <h2>{turn.reply.title}</h2>}
          {turn.status === "ready" && <p className="answer-prose">{turn.reply.answer}</p>}
          {turn.selection && <button className="role-focus" disabled={pending} onClick={() => turn.selection && openCanvas(turn.selection)}>{tt.openMap} <span aria-hidden="true">↓</span></button>}
          {turn.status === "ready" && !turn.selection && turn.reply.view.type === "profile" &&
            <Evidence intent={turn.reply.intent} research={turn.reply.view.focus === "research"} language={turn.reply.language} ask={question => { if (!pending && !listening) void ask(question); }} />}
          {turn.status === "ready" && !turn.selection && (turn.reply.view.type === "technology" || turn.reply.view.type === "comparison") &&
            (map?.turn === turn.id ? <SkillMap records={turn.reply.view.technologies} focus={map} language={turn.reply.language} disabled={pending}
              select={next => setMap({ ...map, ...next })} explore={openCanvas} /> :
              <button type="button" className="role-focus" disabled={pending} onClick={() => {
                if (turn.reply.view.type !== "technology" && turn.reply.view.type !== "comparison") return;
                setCanvasSteps([]); setMap({ turn: turn.id, skills: turn.reply.view.technologies.map(item => item.name), skill: turn.reply.view.technologies[0].name, role: null });
              }}>{turn.reply.language === "es" ? "Abrir mapa de habilidades" : "Open skill map"} ↗</button>)}
          {turn.status === "ready" && turn.reply.suggestContact && <a className="answer-contact" href={profile.contact.github} target="_blank" rel="noreferrer">{tt.direct} <Icon name="arrow" /></a>}
          {(turn.status === "failed" || turn.status === "cancelled") && <button className="retry-button" disabled={pending} onClick={() => void ask(turn.question, turn.id)}>{tt.retry}</button>}
          {turn.status === "ready" && index === turns.length - 1 && <div className="followups" aria-label={tt.followups}>{(turn.selection ? (turn.selection.roles.length > 1 ? [tt.onlyAI, tt.onlyIntern] : [tt.compareWork]) : turn.reply.followups).map(question => <button key={question} disabled={pending || listening} onClick={() => void ask(question)}>{question}<span aria-hidden="true"> →</span></button>)}</div>}
        </section>; })}
        {pending && <p role="status" className="thinking"><span />{queued ? t.modelWaiting : t.checking} <button onClick={() => request.current?.abort("user")}>{t.stopResponse}</button></p>}
      </div>
      {canvas && <CareerCanvas canvas={canvas} language={language} disabled={pending}
        change={showCanvas} close={() => { setCanvasSteps([]); input.current?.focus(); }}
        undo={canvasSteps.length > 1 ? () => setCanvasSteps(steps => steps.slice(0, -1)) : undefined} />}
      <div className="composer-dock">
        <form className={`composer ${listening ? "is-listening" : ""}`} onSubmit={submit}>
          <label className="sr-only" htmlFor="question">{t.ask}</label>
          <input id="question" ref={input} value={query} onChange={event => setQuery(event.target.value)} placeholder={listening ? t.listening : t.placeholder} maxLength={240} autoComplete="off" disabled={pending} />
          <button type="button" className="icon-button mic-button" onClick={toggleVoice} disabled={pending} aria-label={listening ? t.stopRecording : t.dictate} aria-pressed={listening}><Icon name={listening ? "stop" : "mic"} /></button>
          <button type="submit" className="send-button" aria-label={t.send} disabled={!query.trim() || pending || listening}><Icon name="arrow" /></button>
        </form>
        <div className="composer-meta">
          {listening && <span>{t.listeningHint}</span>}
          <button type="button" aria-pressed={spoken} onClick={() => { if (spoken) { window.speechSynthesis?.cancel(); setSpeaking(false); } spokenEnabled.current = !spoken; setSpoken(!spoken); }}>
            <Icon name="sound" />{`${t.spoken} ${spoken ? t.on : t.off}`}
          </button>
        </div>
        {speaking && <button className="stop-speaking" onClick={() => { window.speechSynthesis?.cancel(); setSpeaking(false); }}>{t.stopSpeaking}</button>}
        <p className="voice-notice" role="status">{notice}</p>
      </div>
    </main>
    <footer className="site-footer">
      <span>{t.footer}</span>
      <button type="button" aria-pressed={motionPaused} onClick={() => setMotionPaused(!motionPaused)}>
        <Icon name={motionPaused ? "play" : "pause"} />{motionPaused ? t.resume : t.pause}
      </button>
    </footer>
  </div>;
}
