/**
 * The site: one page, built from content.ts.
 * Sections: intro with credentials, expertise, selected work (only the
 * projects switched on in `showOnSite`, each with a hover/tap summary), experience, credentials, contact.
 */
import { useEffect, useState, type ReactNode } from 'react';
import {
  availability,
  certifications,
  credentials,
  education,
  experience,
  expertise,
  profile,
  skills,
  visibleProjects,
  type Project,
} from './content';

const NAV = [
  { href: '#expertise', label: 'Expertise', show: true },
  { href: '#work', label: 'Work', show: visibleProjects.length > 0 },
  { href: '#experience', label: 'Experience', show: true },
  { href: '#contact', label: 'Contact', show: true },
].filter((n) => n.show);

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500';
const buttonPrimary = `inline-flex items-center gap-2 rounded-[3px] bg-navy-900 px-5 py-2.5 text-[14px] font-medium text-white hover:bg-navy-800 ${focusRing}`;

function Section({
  id,
  number,
  title,
  intro,
  children,
}: {
  id: string;
  number: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 border-t border-rule py-16 md:py-20">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[240px_1fr]">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.18em] text-gold-600 uppercase">{number}</p>
          <h2 id={`${id}-title`} className="mt-2 font-serif text-[30px] leading-tight font-semibold text-navy-900">
            {title}
          </h2>
          {intro && <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600">{intro}</p>}
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}

const NOTE_PAPER = 'linear-gradient(172deg, #fbf5e6 0%, #f4e9cd 60%, #eddcb4 100%)';
const NOTE_W = 240; // px
const PANEL_H = 64; // px: the note is three panels of this height
const NOTE_EASE = 'cubic-bezier(.55,0,.25,1)';

/** The front of the note, written out in full. Each panel shows its own third of it. */
function NoteFront() {
  return (
    <div className="px-5 pt-6" style={{ width: NOTE_W, height: PANEL_H * 3 }}>
      <p className="font-hand text-[27px] leading-[1.05] font-semibold text-navy-900">
        {availability.before}
        <span className="text-red-700 underline decoration-[2.5px] underline-offset-[5px]">{availability.highlight}</span>
        {availability.after}
      </p>
      <p className="mt-2 font-hand text-[19px] leading-tight text-slate-600">{availability.aside}</p>
    </div>
  );
}

/** One third of the front: a window onto NoteFront at the given panel (0, 1 or 2). */
function FrontSlice({ index }: { index: number }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden [backface-visibility:hidden]"
      style={{ background: NOTE_PAPER, backgroundSize: `100% ${PANEL_H * 3}px`, backgroundPositionY: -index * PANEL_H }}
    >
      <div style={{ marginTop: -index * PANEL_H }}>
        <NoteFront />
      </div>
      {/* a faint crease where the paper was folded */}
      {index > 0 && <span className="absolute inset-x-0 top-0 h-px bg-[rgba(10,24,48,0.07)]" />}
    </div>
  );
}

/**
 * The availability note: a taped-up sticky note beside the name.
 * The first time a visitor moves the mouse or scrolls, it folds up in three
 * (bottom third tucks in, then the middle folds up over the top), and the
 * folded note reads "in the meantime, browse my selected work". Hovering
 * the folded note opens it again, over the page.
 */
function AvailabilityNote() {
  const [folded, setFolded] = useState(false);
  const [peek, setPeek] = useState(false);

  useEffect(() => {
    const events = ['mousemove', 'scroll', 'wheel', 'touchmove'] as const;
    let armed = false;
    const fold = () => {
      if (!armed) return;
      setFolded(true);
      events.forEach((e) => window.removeEventListener(e, fold));
    };
    // A short pause so the note is read before the first nudge folds it.
    const timer = window.setTimeout(() => (armed = true), 900);
    events.forEach((e) => window.addEventListener(e, fold, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, fold));
    };
  }, []);

  const closed = folded && !peek;
  // Folding: the bottom third tucks in first, then the middle folds up.
  // Opening: the same steps in reverse.
  const step = (first: boolean) => ({
    transition: `transform 450ms ${NOTE_EASE} ${first === closed ? 0 : 380}ms`,
  });

  return (
    <div
      // Takes the note's full height while open, then just the folded third
      // (the page closes up underneath; a re-opened note hangs over the page).
      className="transition-[height] delay-300 duration-500 motion-reduce:transition-none"
      style={{ height: 8 + PANEL_H * (folded ? 1 : 3) + 4 }}
      onMouseEnter={() => folded && window.matchMedia('(hover: hover)').matches && setPeek(true)}
      onMouseLeave={() => setPeek(false)}
    >
      <div className="relative z-30 rotate-[1.5deg] pt-2" style={{ width: NOTE_W }}>
        {/* The tape */}
        <span
          aria-hidden="true"
          className="absolute top-[-2px] left-1/2 z-40 h-[22px] w-[78px] -translate-x-1/2 rotate-[-3deg] bg-[rgba(214,196,158,0.6)] shadow-[0_1px_2px_rgba(10,24,48,0.15)] [mask-image:linear-gradient(90deg,transparent_0,#000_4px,#000_calc(100%-4px),transparent_100%)]"
        />

        <p className="sr-only">
          {availability.before}
          {availability.highlight}
          {availability.after}. {availability.aside}
        </p>

        <div className="[perspective:900px]" aria-hidden="true">
          <div className="[transform-style:preserve-3d]">
            {/* Top third: stays taped to the page */}
            <div
              className="relative shadow-[0_8px_16px_-10px_rgba(10,24,48,0.35)]"
              style={{ height: PANEL_H }}
            >
              <FrontSlice index={0} />
            </div>

            {/* Middle third: folds up over the top third; its back is the folded note's face */}
            <div
              className="absolute left-0 origin-top [transform-style:preserve-3d] motion-reduce:!transition-none"
              style={{ top: PANEL_H, width: NOTE_W, height: PANEL_H, transform: `rotateX(${closed ? 180 : 0}deg)`, ...step(false) }}
            >
              <FrontSlice index={1} />
              {/* The back of the middle third: what the folded note says */}
              <div
                className="absolute inset-0 flex items-center px-5 [backface-visibility:hidden] [transform:rotateX(180deg)] shadow-[0_6px_12px_-6px_rgba(10,24,48,0.35)]"
                style={{ background: NOTE_PAPER }}
              >
                <p className="font-hand text-[19px] leading-tight text-navy-900">
                  {availability.folded} <span>↓</span>
                </p>
              </div>

              {/* Bottom third: tucks in behind the middle, against the page */}
              <div
                className="absolute left-0 origin-top [transform-style:preserve-3d] shadow-[0_14px_20px_-12px_rgba(10,24,48,0.4)] motion-reduce:!transition-none"
                style={{ top: PANEL_H, width: NOTE_W, height: PANEL_H, transform: `rotateX(${closed ? -180 : 0}deg) translateZ(${closed ? -1 : 0}px)`, ...step(true) }}
              >
                <FrontSlice index={2} />
                <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateX(180deg)]" style={{ background: NOTE_PAPER }} />
              </div>
            </div>
          </div>
        </div>

        {/* When folded, the whole note is a link to Selected work */}
        {closed && visibleProjects.length > 0 && (
          <a
            href="#work"
            aria-label={`${availability.folded}`}
            className={`absolute top-2 left-0 z-50 ${focusRing}`}
            style={{ width: NOTE_W, height: PANEL_H }}
          />
        )}
      </div>
    </div>
  );
}

const canHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * A project card: name, hook and description up front. Hovering the card
 * (or tapping "Preview the summary" on a phone) opens the full summary:
 * screenshot, what it does and what it's built with.
 */
function ProjectFeature({ p }: { p: Project }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;
  const panelId = `${p.slug}-summary`;

  return (
    <article
      id={p.slug}
      aria-labelledby={`${p.slug}-title`}
      onMouseEnter={() => canHover() && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`scroll-mt-20 border bg-white transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none ${
        open ? 'border-navy-900/30 shadow-[0_24px_48px_-28px_rgba(10,24,48,0.45)]' : 'border-rule'
      }`}
    >
      <div className="p-6 md:p-8">
        <p className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">
          {p.kind} · {p.year}
        </p>
        <h3 id={`${p.slug}-title`} className="mt-2 font-serif text-[28px] leading-tight font-semibold text-navy-900 md:text-[32px]">
          {p.name}
        </h3>
        <p className="mt-2 font-serif text-[20px] leading-snug text-gold-600 italic md:text-[22px]">{p.tagline}</p>
        <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-slate-600">{p.summary}</p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {p.liveUrl && (
            <a href={p.liveUrl} target="_blank" rel="noreferrer" className={buttonPrimary}>
              {p.liveLabel ?? 'Open it'} <span aria-hidden="true">→</span>
            </a>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => {
              setPinned(!open);
              setHovered(false);
            }}
            className={`inline-flex items-center gap-2 rounded-[3px] px-0 py-2.5 text-[14px] font-medium text-navy-900 hover:text-navy-800 sm:px-3 ${focusRing}`}
          >
            {open ? 'Hide the summary' : 'Preview the summary'}
            <span
              aria-hidden="true"
              className={`inline-block transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
            >
              ▾
            </span>
          </button>
        </div>
      </div>

      {/* The summary: slides open on hover, or when the button is pressed. */}
      <div
        id={panelId}
        className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="grid gap-8 border-t border-rule bg-navy-100/40 p-6 md:p-8 lg:grid-cols-[1.05fr_1fr]">
            <a href={p.liveUrl} target="_blank" rel="noreferrer" className={`group block self-start ${focusRing}`} aria-label={`${p.liveLabel ?? 'Open'}: ${p.name}`}>
              <img
                src={p.image}
                alt={p.imageAlt}
                width={1280}
                height={800}
                loading="lazy"
                className="block aspect-[16/10] w-full border border-rule object-cover object-top shadow-[0_18px_40px_-20px_rgba(10,24,48,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
              />
            </a>
            <div>
              <h4 className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">What it does</h4>
              <ul className="mt-3 space-y-3">
                {p.highlights.map((h) => (
                  <li key={h} className="border-l-2 border-gold-500 pl-4 text-[14.5px] leading-relaxed text-ink">
                    {h}
                  </li>
                ))}
              </ul>
              <h4 className="mt-6 text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">Built with</h4>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-500">
                {p.stack.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              {p.note && <p className="mt-5 text-[12.5px] text-slate-500">{p.note}</p>}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function App() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-20 border-b border-rule bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-end px-5 py-4 md:px-8">
          <nav aria-label="Sections">
            <ul className="flex gap-4 text-[13.5px] text-slate-600 sm:gap-7">
              {NAV.map((n) => (
                <li key={n.href} className={n.href === '#expertise' ? 'hidden sm:block' : ''}>
                  <a href={n.href} className={`hover:text-navy-900 ${focusRing}`}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-5 md:px-8">
        {/* Intro */}
        <section id="top" className="grid gap-10 pt-16 pb-16 md:pt-24 md:pb-20 lg:grid-cols-[1fr_340px] lg:items-end">
          <div>
            <p className="text-[12px] font-semibold tracking-[0.18em] text-gold-600 uppercase">{profile.location}</p>
            <div className="mt-4 flex flex-wrap items-start gap-x-8 gap-y-3">
              <h1 className="font-serif text-[44px] leading-[1.05] font-semibold tracking-tight text-navy-900 md:text-[64px]">
                {profile.name}
              </h1>
              {availability.show && <AvailabilityNote />}
            </div>
            <p className="mt-4 text-[18px] font-medium text-navy-800 md:text-[20px]">{profile.headline}</p>
            <p className="mt-6 max-w-2xl text-[16.5px] leading-relaxed text-slate-600">{profile.intro}</p>
            <p className="mt-4 text-[14px] text-slate-500">
              Currently: <span className="text-ink">{profile.current}</span>
            </p>
          </div>

          <dl className="bg-navy-900 px-7 py-6 text-white">
            {credentials.map((c, i) => (
              <div key={c.label} className={i > 0 ? 'mt-5 border-t border-white/15 pt-5' : ''}>
                <dt className="sr-only">{c.label}</dt>
                <dd>
                  <span className="block font-serif text-[30px] leading-none font-semibold text-gold-200">{c.value}</span>
                  <span className="mt-1.5 block text-[13.5px] text-white/75">{c.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Expertise */}
        <Section id="expertise" number="01" title="Expertise" intro="Where I’m most useful, and most likely to volunteer.">
          <ul className="grid gap-px border border-rule bg-rule sm:grid-cols-2">
            {expertise.map((e) => (
              <li key={e.title} className="bg-white p-6">
                <h3 className="font-serif text-[18px] font-semibold text-navy-900">{e.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-slate-600">{e.text}</p>
              </li>
            ))}
            {expertise.length % 2 === 1 && <li className="hidden bg-white sm:block" aria-hidden="true" />}
          </ul>
        </Section>

        {/* Selected work: only projects switched on in content.ts */}
        {visibleProjects.length > 0 && (
          <Section id="work" number="02" title="Selected work" intro="Things I build after hours because I can’t help myself. Each one is live, so go poke at it. Hover over a project (or tap “Preview the summary”) for the full rundown.">
            <div className="space-y-10">
              {visibleProjects.map((p) => (
                <ProjectFeature key={p.slug} p={p} />
              ))}
            </div>
          </Section>
        )}

        {/* Experience */}
        <Section id="experience" number={visibleProjects.length > 0 ? '03' : '02'} title="Experience">
          <ol className="border-t border-rule">
            {experience.map((job) => (
              <li key={job.company} className="grid gap-x-8 gap-y-3 border-b border-rule py-7 md:grid-cols-[200px_1fr]">
                <h3 className="font-serif text-[18px] font-semibold text-navy-900">{job.company}</h3>
                <ol className="space-y-5">
                  {job.roles.map((r) => (
                    <li key={r.title}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <p className="text-[15.5px] font-medium text-ink">{r.title}</p>
                        <p className="text-[13px] text-slate-500 tabular-nums">{r.dates}</p>
                      </div>
                      <p className="text-[13px] text-slate-500">{r.place}</p>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </Section>

        {/* Credentials */}
        <Section id="skills" number={visibleProjects.length > 0 ? '04' : '03'} title="Education and credentials">
          <div className="grid gap-px border border-rule bg-rule md:grid-cols-3">
            <div className="bg-white p-6">
              <h3 className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">Education</h3>
              <ul className="mt-3 space-y-2 text-[14.5px]">
                {education.map((e) => (
                  <li key={e.school}>
                    <p className="font-serif text-[17px] font-semibold text-navy-900">{e.school}</p>
                    <p className="text-slate-600">{e.degree}</p>
                    <p className="text-[13px] text-slate-500">{e.dates}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white p-6">
              <h3 className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">Certifications</h3>
              <ul className="mt-3 space-y-1.5 text-[14.5px] text-ink">
                {certifications.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <div className="bg-white p-6">
              <h3 className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">Tools</h3>
              <ul className="mt-3 space-y-1.5 text-[14.5px] text-ink">
                {skills.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      </main>

      {/* Contact */}
      <section id="contact" aria-labelledby="contact-title" className="scroll-mt-20 bg-navy-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:px-8 md:py-20 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-[12px] font-semibold tracking-[0.18em] text-gold-200 uppercase">Contact</p>
            <h2 id="contact-title" className="mt-3 max-w-2xl font-serif text-[32px] leading-tight font-semibold md:text-[40px]">
              Got a model that needs building, or a spreadsheet that needs rescuing?
            </h2>
            <p className="mt-4 max-w-xl text-[15px] text-white/75">Say hi on LinkedIn. I reply faster than month-end closes.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center rounded-[3px] bg-gold-200 px-5 py-2.5 text-[14px] font-medium text-navy-950 hover:bg-white ${focusRing}`}
            >
              Message me on LinkedIn
            </a>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-6xl px-5 py-6 text-[12.5px] text-white/55 md:px-8">
            © {new Date().getFullYear()} {profile.name} · {profile.location}
          </p>
        </div>
      </section>
    </>
  );
}
