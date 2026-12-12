/**
 * The site: one page, built from content.ts.
 * Sections: intro with credentials, expertise, selected work (only the
 * projects switched on in `showOnSite`, as a paper-flip carousel: see WorkCarousel.tsx), experience, credentials, contact.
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
} from './content';
import { focusRing } from './ui';
import WorkCarousel from './WorkCarousel';

const NAV = [
  { href: '#expertise', label: 'Expertise', show: true },
  { href: '#work', label: 'Work', show: visibleProjects.length > 0 },
  { href: '#experience', label: 'Experience', show: true },
  { href: '#contact', label: 'Contact', show: true },
].filter((n) => n.show);


function Section({
  id,
  number,
  title,
  intro,
  wide,
  children,
}: {
  id: string;
  number: string;
  title: string;
  intro?: string;
  /** Put the heading above the content, so the content gets the full width. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 border-t border-rule py-16 md:py-20">
      <div className={`grid gap-x-12 gap-y-8 ${wide ? '' : 'lg:grid-cols-[240px_1fr]'}`}>
        <div className={wide ? 'max-w-2xl' : ''}>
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
const FOLD_SCROLL = 220; // px of page scroll over which the note folds up, following the scroll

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
 * As the visitor scrolls, it folds up in three at the pace of the scroll
 * (bottom third tucks in, then the middle folds up over the top); scrolling
 * back up before it's done unfolds it again. Moving the mouse first folds it
 * in one go instead. Once folded it stays folded, and the
 * folded note reads "in the meantime, browse my selected work". Hovering
 * the folded note opens it again, over the page.
 */
function AvailabilityNote() {
  const [folded, setFolded] = useState(false);
  const [peek, setPeek] = useState(false);
  // How far the scroll has folded it: 0 = open, 1 = folded.
  const [scrolled, setScrolled] = useState(0);

  useEffect(() => {
    if (folded) return;
    let armed = false;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const p = Math.max(0, Math.min(1, window.scrollY / FOLD_SCROLL));
        setScrolled(p);
        if (p >= 1) setFolded(true);
      });
    };
    // Mouse: a short pause so the note is read before the first nudge folds it.
    const onMouse = () => armed && setFolded(true);
    const timer = window.setTimeout(() => (armed = true), 900);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMouse, { passive: true });
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouse);
    };
  }, [folded]);

  const closed = folded && !peek;
  // While the scroll is folding it, each third turns with the scroll: the
  // bottom third over the first half, the middle over the second.
  const following = !folded;
  const bottomTurn = closed ? 1 : following ? Math.min(1, scrolled * 2) : 0;
  const middleTurn = closed ? 1 : following ? Math.max(0, scrolled * 2 - 1) : 0;
  // Folding in one go: the bottom third tucks in first, then the middle folds
  // up. Opening: the same steps in reverse.
  const step = (first: boolean) => ({
    transition: following ? 'transform 60ms linear' : `transform 450ms ${NOTE_EASE} ${first === closed ? 0 : 380}ms`,
  });
  // The page only closes up once it's folded (closing up while scrolling would
  // shift the page under the finger).
  const panels = folded ? 1 : 3;

  return (
    <div
      // Takes the note's full height while open, then just the folded third
      // (the page closes up underneath; a re-opened note hangs over the page).
      className="transition-[height] delay-300 duration-500 motion-reduce:transition-none"
      style={{ height: 8 + PANEL_H * panels + 4 }}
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
              style={{ top: PANEL_H, width: NOTE_W, height: PANEL_H, transform: `rotateX(${middleTurn * 180}deg)`, ...step(false) }}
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
                style={{ top: PANEL_H, width: NOTE_W, height: PANEL_H, transform: `rotateX(${bottomTurn * -180}deg) translateZ(${bottomTurn > 0.5 ? -1 : 0}px)`, ...step(true) }}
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
          <Section id="work" number="02" title="Selected work" wide intro="Things I build after hours because I can’t help myself. Each one is live, so go poke at it. Hover over a project (or tap “Preview the summary”) for the full rundown, and flip through the rest with the arrows.">
            <WorkCarousel projects={visibleProjects} />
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
