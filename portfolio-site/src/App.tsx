/**
 * The projects showcase: one page, built from content.ts.
 * Sections: intro, projects (one card per entry in `projects`),
 * experience, skills and certifications, education, contact.
 */
import type { ReactNode } from 'react';
import { certifications, education, experience, profile, projects, skills, type Project } from './content';

const NAV = [
  { href: '#projects', label: 'Projects' },
  { href: '#experience', label: 'Experience' },
  { href: '#skills', label: 'Skills' },
  { href: '#contact', label: 'Contact' },
];

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 py-12 md:py-16">
      <h2 id={`${id}-title`} className="text-[13px] font-semibold tracking-wide text-moss-600">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-2xl text-[15px] text-moss-700">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

const buttonPrimary =
  'inline-flex items-center gap-2 rounded-md bg-moss-800 px-4 py-2 text-[14px] font-medium text-white hover:bg-moss-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss-600';
const buttonSecondary =
  'inline-flex items-center gap-2 rounded-md border border-moss-300 bg-white px-4 py-2 text-[14px] font-medium text-moss-800 hover:border-moss-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss-600';

/** A screenshot in a simple browser frame, linking to the live project. */
function Screenshot({ p }: { p: Project }) {
  const frame = (
    <div className="overflow-hidden rounded-[10px] border border-moss-300 bg-white shadow-[0_12px_32px_-12px_rgba(26,33,18,0.35)] transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
      <div className="flex items-center gap-1.5 border-b border-moss-200 bg-moss-100 px-3 py-2" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-moss-300" />
        <span className="size-2.5 rounded-full bg-moss-300" />
        <span className="size-2.5 rounded-full bg-moss-300" />
        {p.liveUrl && (
          <span className="ml-2 truncate rounded bg-white px-2 py-0.5 text-[11px] text-moss-500">
            {p.liveUrl.replace('https://', '')}
          </span>
        )}
      </div>
      <img src={p.image} alt={p.imageAlt} width={1280} height={800} loading="lazy" className="block aspect-[16/10] w-full object-cover object-top" />
    </div>
  );
  return p.liveUrl ? (
    <a href={p.liveUrl} target="_blank" rel="noreferrer" className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-moss-600" aria-label={`${p.liveLabel ?? 'Open'}: ${p.name}`}>
      {frame}
    </a>
  ) : (
    frame
  );
}

function ProjectCard({ p, index }: { p: Project; index: number }) {
  const flip = index % 2 === 1;
  return (
    <article id={p.slug} aria-labelledby={`${p.slug}-title`} className="scroll-mt-20 rounded-[16px] border border-moss-200 bg-white p-5 md:p-8">
      <div className={`grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] ${flip ? 'lg:[&>*:first-child]:order-2' : ''}`}>
        <Screenshot p={p} />
        <div>
          <p className="text-[13px] font-medium text-moss-500">
            <span className="tabular-nums">{String(index + 1).padStart(2, '0')}</span> · {p.year}
          </p>
          <h3 id={`${p.slug}-title`} className="mt-1 text-[26px] leading-tight font-semibold tracking-tight text-moss-900">
            {p.name}
          </h3>
          <p className="mt-1 text-[15px] font-medium text-moss-600">{p.tagline}</p>
          <p className="mt-4 text-[15px] leading-relaxed text-moss-800">{p.summary}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {p.liveUrl && (
              <a href={p.liveUrl} target="_blank" rel="noreferrer" className={buttonPrimary}>
                {p.liveLabel ?? 'Open it'}
                <span aria-hidden="true">↗</span>
              </a>
            )}
            {p.codeUrl && (
              <a href={p.codeUrl} target="_blank" rel="noreferrer" className={buttonSecondary}>
                View the code
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 border-t border-moss-200 pt-6 md:grid-cols-[1fr_220px]">
        <div>
          <h4 className="text-[13px] font-semibold text-moss-600">What it does</h4>
          <ul className="mt-3 space-y-2.5">
            {p.highlights.map((h) => (
              <li key={h} className="flex gap-3 text-[14.5px] leading-relaxed text-moss-800">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-moss-600" aria-hidden="true" />
                {h}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-[13px] font-semibold text-moss-600">Built with</h4>
          <ul className="mt-3 flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <li key={s} className="rounded-full bg-sage-100 px-2.5 py-0.5 text-[12px] font-medium text-moss-800">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {p.note && <p className="mt-5 text-[13px] text-moss-500">{p.note}</p>}
    </article>
  );
}

export default function App() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-20 border-b border-moss-200 bg-moss-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 md:px-6">
          <a href="#top" className="text-[16px] font-semibold tracking-tight">
            Marc Fuentes
          </a>
          <nav aria-label="Sections">
            <ul className="flex gap-4 text-[14px] text-moss-700 sm:gap-6">
              {NAV.map((n) => (
                <li key={n.href} className={n.href === '#skills' ? 'hidden sm:block' : ''}>
                  <a href={n.href} className="hover:text-moss-900 hover:underline">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 md:px-6">
        {/* Intro */}
        <section id="top" className="pt-14 pb-6 md:pt-20">
          <p className="text-[14px] text-moss-600">{profile.location}</p>
          <h1 className="mt-2 text-[36px] leading-tight font-semibold tracking-tight md:text-[48px]">{profile.name}</h1>
          <p className="mt-2 text-[18px] font-medium text-moss-700 md:text-[20px]">{profile.headline}</p>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-moss-800">{profile.intro}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#projects" className={buttonPrimary}>
              See my projects
            </a>
            <a href={profile.links.linkedin} target="_blank" rel="noreferrer" className={buttonSecondary}>
              LinkedIn
            </a>
            <a href={profile.links.github} target="_blank" rel="noreferrer" className={buttonSecondary}>
              GitHub
            </a>
          </div>
          <nav aria-label="Projects" className="mt-10 border-t border-moss-200 pt-5">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
              {projects.map((p, i) => (
                <li key={p.slug}>
                  <a href={`#${p.slug}`} className="text-moss-700 hover:text-moss-900 hover:underline">
                    <span className="text-moss-500 tabular-nums">{String(i + 1).padStart(2, '0')}</span> {p.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </section>

        {/* Projects */}
        <Section id="projects" title="Projects" intro="Things I’ve built outside the day job. Each one is live: open it and click around.">
          <div className="space-y-8">
            {projects.map((p, i) => (
              <ProjectCard key={p.slug} p={p} index={i} />
            ))}
            <div className="rounded-[16px] border border-dashed border-moss-300 px-6 py-6 text-[14px] text-moss-600">
              More on the way. Follow along on{' '}
              <a href={profile.links.github} target="_blank" rel="noreferrer" className="font-medium text-moss-800 underline hover:text-moss-900">
                GitHub
              </a>
              .
            </div>
          </div>
        </Section>

        {/* Experience */}
        <Section id="experience" title="Experience">
          <ol className="space-y-8">
            {experience.map((job) => (
              <li key={job.company} className="grid gap-x-8 gap-y-2 md:grid-cols-[200px_1fr]">
                <h3 className="text-[16px] font-semibold text-moss-900">{job.company}</h3>
                <ol className="space-y-5">
                  {job.roles.map((r) => (
                    <li key={r.title}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <p className="text-[15px] font-medium text-moss-900">{r.title}</p>
                        <p className="text-[13px] text-moss-500">{r.dates}</p>
                      </div>
                      <p className="text-[13px] text-moss-500">{r.place}</p>
                      {r.points && (
                        <ul className="mt-2 space-y-1.5">
                          {r.points.map((pt) => (
                            <li key={pt} className="flex gap-3 text-[14px] leading-relaxed text-moss-800">
                              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-moss-500" aria-hidden="true" />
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

        {/* Skills, certifications, education */}
        <Section id="skills" title="Skills, certifications and education">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-[10px] border border-moss-200 bg-white p-5">
              <h3 className="text-[15px] font-semibold">Skills</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {skills.map((s) => (
                  <li key={s} className="rounded-full bg-sage-100 px-2.5 py-0.5 text-[13px] text-moss-800">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[10px] border border-moss-200 bg-white p-5">
              <h3 className="text-[15px] font-semibold">Certifications</h3>
              <ul className="mt-3 space-y-1.5 text-[14px] text-moss-800">
                {certifications.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[10px] border border-moss-200 bg-white p-5">
              <h3 className="text-[15px] font-semibold">Education</h3>
              <ul className="mt-3 space-y-2 text-[14px] text-moss-800">
                {education.map((e) => (
                  <li key={e.school}>
                    <p className="font-medium">{e.school}</p>
                    <p>{e.degree}</p>
                    <p className="text-[13px] text-moss-500">{e.dates}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        {/* Contact */}
        <Section id="contact" title="Contact">
          <div className="rounded-[14px] bg-moss-800 px-6 py-8 text-white">
            <p className="text-[22px] font-semibold tracking-tight">Want to talk about a project, or one you’d like built?</p>
            <p className="mt-2 max-w-xl text-[15px] text-sage-200">The best way to reach me is a message on LinkedIn.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={profile.links.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-md bg-sage-100 px-4 py-2 text-[14px] font-medium text-moss-900 hover:bg-white"
              >
                Message me on LinkedIn
              </a>
              <a
                href={profile.links.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-md border border-moss-600 px-4 py-2 text-[14px] font-medium text-sage-100 hover:bg-moss-700"
              >
                GitHub
              </a>
            </div>
          </div>
        </Section>
      </main>

      <footer className="border-t border-moss-200 py-6 text-center text-[13px] text-moss-500">
        © {new Date().getFullYear()} {profile.name} · {profile.location}
      </footer>
    </>
  );
}
