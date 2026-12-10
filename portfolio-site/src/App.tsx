/**
 * The site: one page, built from content.ts.
 * Sections: intro with credentials, expertise, selected work (only the
 * projects switched on in `showOnSite`), experience, credentials, contact.
 */
import type { ReactNode } from 'react';
import {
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

function ProjectFeature({ p }: { p: Project }) {
  return (
    <article id={p.slug} aria-labelledby={`${p.slug}-title`} className="scroll-mt-20 border border-rule bg-white">
      <a
        href={p.liveUrl ?? p.codeUrl}
        target="_blank"
        rel="noreferrer"
        className={`group block border-b border-rule bg-navy-100/60 p-4 md:p-6 ${focusRing}`}
        aria-label={`${p.liveLabel ?? 'Open'}: ${p.name}`}
      >
        <img
          src={p.image}
          alt={p.imageAlt}
          width={1280}
          height={800}
          loading="lazy"
          className="block aspect-[16/10] w-full border border-rule object-cover object-top shadow-[0_18px_40px_-20px_rgba(10,24,48,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
        />
      </a>
      <div className="p-6 md:p-8">
        <p className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">
          {p.tagline} · {p.year}
        </p>
        <h3 id={`${p.slug}-title`} className="mt-2 font-serif text-[26px] leading-tight font-semibold text-navy-900">
          {p.name}
        </h3>
        <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-slate-600">{p.summary}</p>

        <ul className="mt-6 grid gap-x-8 gap-y-4 md:grid-cols-2">
          {p.highlights.map((h) => (
            <li key={h} className="border-l-2 border-gold-500 pl-4 text-[14.5px] leading-relaxed text-ink">
              {h}
            </li>
          ))}
        </ul>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-500" aria-label="Built with">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            {p.liveUrl && (
              <a href={p.liveUrl} target="_blank" rel="noreferrer" className={buttonPrimary}>
                {p.liveLabel ?? 'Open it'} <span aria-hidden="true">→</span>
              </a>
            )}
            {p.codeUrl && (
              <a href={p.codeUrl} target="_blank" rel="noreferrer" className={buttonSecondary}>
                View the code
              </a>
            )}
          </div>
        </div>
        {p.note && <p className="mt-4 text-[12.5px] text-slate-500">{p.note}</p>}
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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">
          <a href="#top" className={`whitespace-nowrap font-serif text-[19px] font-semibold tracking-tight text-navy-900 ${focusRing}`}>
            Marc Fuentes
          </a>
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
            <h1 className="mt-4 font-serif text-[44px] leading-[1.05] font-semibold tracking-tight text-navy-900 md:text-[64px]">
              {profile.name}
            </h1>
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
        <Section id="expertise" number="01" title="Expertise" intro="Where I add the most value to a finance team.">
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
          <Section id="work" number="02" title="Selected work" intro="Independent projects. Each one is live: open it and work through a scenario.">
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
                      {r.points && (
                        <ul className="mt-3 space-y-2">
                          {r.points.map((pt) => (
                            <li key={pt} className="flex gap-3 text-[14.5px] leading-relaxed text-slate-600">
                              <span className="mt-[9px] h-px w-3 shrink-0 bg-gold-500" aria-hidden="true" />
                              {pt}
                            </li>
                          ))}
                        </ul>
                      )}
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
              Let’s discuss your planning, modelling or reporting needs.
            </h2>
            <p className="mt-4 max-w-xl text-[15px] text-white/75">The best way to reach me is a message on LinkedIn.</p>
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
            <a
              href={profile.links.github}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center rounded-[3px] border border-white/30 px-5 py-2.5 text-[14px] font-medium text-white hover:border-white ${focusRing}`}
            >
              GitHub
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
