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
const buttonSecondary = `inline-flex items-center gap-2 rounded-[3px] border border-navy-900/25 bg-white px-5 py-2.5 text-[14px] font-medium text-navy-900 hover:border-navy-900 ${focusRing}`;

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

type NoteLook = {
  paper: string; // background of the note
  ink: string; // handwriting colour
  aside: string; // colour of the smaller second line
  pin: 'nail' | 'brass' | 'tape';
  tilt: string;
};

const noteLooks: Record<string, NoteLook> = {
  // Classic yellow sticky note, like the photo.
  classic: {
    paper: 'linear-gradient(172deg, #fffbb8 0%, #fdf39a 55%, #f6e97f 100%)',
    ink: '#1f1f1f',
    aside: '#3d3d3d',
    pin: 'nail',
    tilt: '-rotate-[2deg]',
  },
  // Cream sticky note in the site's own colours: navy ink, brass pin.
  brand: {
    paper: 'linear-gradient(172deg, #fbf5e6 0%, #f4e9cd 60%, #eddcb4 100%)',
    ink: '#0e2240',
    aside: '#4a5466',
    pin: 'brass',
    tilt: '-rotate-[1.5deg]',
  },
  // Cream sticky note held on with a strip of tape instead of a pin.
  tape: {
    paper: 'linear-gradient(172deg, #fbf5e6 0%, #f4e9cd 60%, #eddcb4 100%)',
    ink: '#0e2240',
    aside: '#4a5466',
    pin: 'tape',
    tilt: 'rotate-[1.5deg]',
  },
};

/**
 * The availability note: a sticky note pinned beside the name.
 * The first time a visitor moves the mouse or scrolls, it folds up under its
 * pin and the space it took closes up. Hovering (or tapping) the folded note
 * opens it again, over the page.
 */
function AvailabilityNote() {
  const [rolled, setRolled] = useState(false);
  const [peek, setPeek] = useState(false);
  const look = noteLooks[availability.style] ?? noteLooks.brand;

  useEffect(() => {
    const events = ['mousemove', 'scroll', 'wheel', 'touchmove'] as const;
    let armed = false;
    const fold = () => {
      if (!armed) return;
      setRolled(true);
      events.forEach((e) => window.removeEventListener(e, fold));
    };
    // A short pause so the note is seen before the first nudge folds it.
    const timer = window.setTimeout(() => (armed = true), 900);
    events.forEach((e) => window.addEventListener(e, fold, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, fold));
    };
  }, []);

  const open = !rolled || peek;

  return (
    <div
      className={`grid transition-[grid-template-rows] duration-700 ease-[cubic-bezier(.6,0,.3,1)] motion-reduce:transition-none ${
        rolled ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
      }`}
      onMouseEnter={() => rolled && window.matchMedia('(hover: hover)').matches && setPeek(true)}
      onMouseLeave={() => setPeek(false)}
    >
      <div className={`relative z-30 min-h-[30px] w-[240px] pt-2 ${look.tilt}`}>
        {/* What holds the note up */}
        {look.pin === 'tape' ? (
          <span
            aria-hidden="true"
            className="absolute top-[-2px] left-1/2 z-20 h-[22px] w-[78px] -translate-x-1/2 rotate-[-3deg] bg-[rgba(214,196,158,0.55)] shadow-[0_1px_2px_rgba(10,24,48,0.15)] [mask-image:linear-gradient(90deg,transparent_0,#000_4px,#000_calc(100%-4px),transparent_100%)]"
          />
        ) : (
          <span
            aria-hidden="true"
            className={`absolute top-[8px] left-1/2 z-20 h-[12px] w-[12px] -translate-x-1/2 rounded-full shadow-[2px_3px_3px_rgba(0,0,0,0.35)] ${
              look.pin === 'brass'
                ? 'bg-[radial-gradient(circle_at_35%_30%,#f3dfae,#b8914f_55%,#7a5a28_100%)]'
                : 'bg-[radial-gradient(circle_at_35%_30%,#8a8f98,#2a2d33_60%,#111_100%)]'
            }`}
          />
        )}

        {/* The folded-up note, shown once it has folded away */}
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? 'Availability note' : 'Open the availability note'}
          onClick={() => setPeek(!peek)}
          style={{ background: look.paper }}
          className={`absolute top-[6px] left-1/2 z-10 h-[16px] w-[200px] -translate-x-1/2 shadow-[0_3px_6px_-2px_rgba(10,24,48,0.35)] transition-opacity duration-300 motion-reduce:transition-none ${focusRing} ${
            open ? 'pointer-events-none opacity-0' : 'opacity-100 delay-500'
          }`}
        />

        {/* The note itself */}
        <div
          aria-hidden={!open}
          style={{ background: look.paper }}
          className={`relative origin-top px-5 pt-6 pb-5 shadow-[0_1px_1px_rgba(10,24,48,0.08),0_14px_20px_-12px_rgba(10,24,48,0.4)] transition-[transform,opacity] duration-700 ease-[cubic-bezier(.6,0,.3,1)] after:pointer-events-none after:absolute after:inset-0 after:bg-[linear-gradient(135deg,transparent_72%,rgba(10,24,48,0.05))] motion-reduce:transition-none ${
            open ? 'opacity-100 [transform:perspective(700px)_rotateX(0deg)_scaleY(1)]' : 'opacity-0 [transform:perspective(700px)_rotateX(-80deg)_scaleY(0.12)]'
          }`}
        >
          <p className="font-hand text-[27px] leading-[1.05] font-semibold" style={{ color: look.ink }}>
            {availability.before}
            <span className="text-red-700 underline decoration-[2.5px] underline-offset-[5px]">{availability.highlight}</span>
            {availability.after}
          </p>
          {visibleProjects.length > 0 ? (
            <a
              href="#work"
              tabIndex={open ? 0 : -1}
              style={{ color: look.aside }}
              className={`mt-2 block font-hand text-[19px] leading-tight hover:underline ${focusRing}`}
            >
              {availability.aside} <span aria-hidden="true">↓</span>
            </a>
          ) : (
            <p className="mt-2 font-hand text-[19px] leading-tight" style={{ color: look.aside }}>
              {availability.aside}
            </p>
          )}
        </div>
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
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#contact" className={buttonPrimary}>
                Get in touch
              </a>
              {visibleProjects.length > 0 && (
                <a href="#work" className={buttonSecondary}>
                  View selected work
                </a>
              )}
            </div>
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
