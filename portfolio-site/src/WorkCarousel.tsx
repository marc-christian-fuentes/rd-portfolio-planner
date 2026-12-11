/**
 * Selected work as a carousel: three cards at a time on a wide screen
 * (two on a tablet, one on a phone). Paging with the arrows, the bar,
 * a swipe, a sideways trackpad scroll or the arrow keys flips the current
 * cards away like sheets of paper, in the direction you're going, and lays
 * the next ones down on the page.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { Project } from './content';
import { buttonPrimary, focusRing } from './ui';

type Dir = 1 | -1; // 1 = forward (cards leave to the left), -1 = back

const canHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Cards per page: 3 on a wide screen, 2 on a tablet, 1 on a phone. */
function usePageSize() {
  const get = () => {
    if (typeof window === 'undefined') return 3;
    if (window.matchMedia('(min-width: 1024px)').matches) return 3;
    if (window.matchMedia('(min-width: 640px)').matches) return 2;
    return 1;
  };
  const [size, setSize] = useState(get);
  useEffect(() => {
    const queries = ['(min-width: 1024px)', '(min-width: 640px)'].map((q) => window.matchMedia(q));
    const update = () => setSize(get());
    queries.forEach((q) => q.addEventListener('change', update));
    return () => queries.forEach((q) => q.removeEventListener('change', update));
  }, []);
  return size;
}

/* ---------- The paper motion ---------- */

const P = 'perspective(1600px)';
const EXIT_MS = 640;
const ENTER_MS = 820;
const STAGGER_MS = 80;
const ENTER_AFTER = 0.6; // the new cards start landing as the old ones are mostly gone
const EXIT_EASE = 'cubic-bezier(.45,0,.75,.4)';
const ENTER_EASE = 'cubic-bezier(.16,.84,.3,1)'; // a long, soft landing
const REST_SHADOW = 'drop-shadow(0 0 0 rgba(10,24,48,0))';

/** A card lifting from its trailing edge and flipping over, away in the direction of travel. */
function exitFrames(dir: Dir): Keyframe[] {
  const s = -dir; // which way it travels on screen
  return [
    { transform: `${P} translate3d(0,0,0) rotateY(0deg) rotateZ(0deg)`, filter: REST_SHADOW, opacity: 1 },
    {
      transform: `${P} translate3d(${s * 2}%,-8px,40px) rotateY(${s * 30}deg) rotateZ(${s * 1.2}deg)`,
      filter: 'drop-shadow(0 18px 22px rgba(10,24,48,0.22))',
      opacity: 1,
      offset: 0.4,
    },
    {
      transform: `${P} translate3d(${s * 24}%,-14px,70px) rotateY(${s * 92}deg) rotateZ(${s * 3}deg)`,
      filter: 'drop-shadow(0 26px 30px rgba(10,24,48,0.18))',
      opacity: 0,
    },
  ];
}

/** A card floating in from the side it's coming from and settling flat on the page. */
function enterFrames(dir: Dir): Keyframe[] {
  const s = dir; // forward: arrives from the right
  return [
    {
      transform: `${P} translate3d(${s * 14}%,-26px,110px) rotateX(14deg) rotateY(${-s * 12}deg) rotateZ(${s * 2.2}deg)`,
      filter: 'drop-shadow(0 40px 36px rgba(10,24,48,0.10))',
      opacity: 0,
    },
    { opacity: 1, offset: 0.22 },
    {
      transform: `${P} translate3d(${s * 0.6}%,-3px,10px) rotateX(2deg) rotateY(${-s * 1.5}deg) rotateZ(${s * 0.25}deg)`,
      filter: 'drop-shadow(0 10px 12px rgba(10,24,48,0.16))',
      offset: 0.72,
    },
    { transform: `${P} translate3d(0,0,0) rotateX(0deg) rotateY(0deg) rotateZ(0deg)`, filter: REST_SHADOW, opacity: 1 },
  ];
}

/** The shading that sweeps across a sheet as it turns. */
const sheenExit: Keyframe[] = [{ opacity: 0 }, { opacity: 0.12, offset: 0.4 }, { opacity: 0.45 }];
const sheenEnter: Keyframe[] = [{ opacity: 0.3 }, { opacity: 0.06, offset: 0.6 }, { opacity: 0 }];

/* ---------- One project card ---------- */

/**
 * Name, hook and description up front. Hovering the card (or tapping
 * "Preview the summary" on a phone) opens the full summary below it:
 * screenshot, what it does and what it's built with.
 */
function ProjectCard({ p, hidden }: { p: Project; hidden?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;
  const panelId = `${p.slug}-summary`;

  return (
    <article
      id={hidden ? undefined : p.slug}
      data-card
      aria-labelledby={hidden ? undefined : `${p.slug}-title`}
      onMouseEnter={() => canHover() && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      // The card and its summary share two rows with its neighbours, so the
      // buttons line up across the row and an open summary hangs below.
      className="row-span-2 grid scroll-mt-24 grid-rows-subgrid gap-0 [backface-visibility:hidden] will-change-transform"
    >
      <div
        className={`relative flex flex-col border bg-white p-6 transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none md:p-7 ${
          open ? 'border-navy-900/30 shadow-[0_24px_48px_-28px_rgba(10,24,48,0.45)]' : 'border-rule'
        }`}
      >
        <p className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">
          {p.kind} · {p.year}
        </p>
        <h3 id={hidden ? undefined : `${p.slug}-title`} className="mt-2 font-serif text-[25px] leading-tight font-semibold text-navy-900 xl:text-[27px]">
          {p.name}
        </h3>
        <p className="mt-2 font-serif text-[18.5px] leading-snug text-gold-600 italic">{p.tagline}</p>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-600">{p.summary}</p>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-6">
          {p.liveUrl && (
            <a href={p.liveUrl} target="_blank" rel="noreferrer" className={buttonPrimary} tabIndex={hidden ? -1 : undefined}>
              {p.liveLabel ?? 'Open it'} <span aria-hidden="true">→</span>
            </a>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            tabIndex={hidden ? -1 : undefined}
            onClick={() => {
              setPinned(!open);
              setHovered(false);
            }}
            className={`inline-flex items-center gap-2 rounded-[3px] px-0 py-2.5 text-[14px] font-medium text-navy-900 hover:text-navy-800 ${focusRing}`}
          >
            {open ? 'Hide the summary' : 'Preview the summary'}
            <span aria-hidden="true" className={`inline-block transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}>
              ▾
            </span>
          </button>
        </div>

        {/* Shading that sweeps across the sheet while it turns */}
        <span data-sheen aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0" />
      </div>

      {/* The summary: slides open on hover, or when the button is pressed. */}
      <div
        id={hidden ? undefined : panelId}
        className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="border-x border-b border-rule bg-[#f3f5f8] p-6">
            <a
              href={p.liveUrl}
              target="_blank"
              rel="noreferrer"
              className={`group block ${focusRing}`}
              aria-label={`${p.liveLabel ?? 'Open'}: ${p.name}`}
            >
              <img
                src={p.image}
                alt={p.imageAlt}
                width={1280}
                height={800}
                loading="lazy"
                className="block aspect-[16/10] w-full border border-rule object-cover object-top shadow-[0_14px_30px_-18px_rgba(10,24,48,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
              />
            </a>
            <h4 className="mt-6 text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">What it does</h4>
            <ul className="mt-3 space-y-3">
              {p.highlights.map((h) => (
                <li key={h} className="border-l-2 border-gold-500 pl-4 text-[14px] leading-relaxed text-ink">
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
    </article>
  );
}

const pageGrid = 'grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3';

/* ---------- The carousel ---------- */

export default function WorkCarousel({ projects }: { projects: Project[] }) {
  const size = usePageSize();
  const pageCount = Math.max(1, Math.ceil(projects.length / size));

  // Remember the first card on screen, so resizing the window keeps your place.
  const [first, setFirst] = useState(() => {
    const i = projects.findIndex((p) => `#${p.slug}` === (typeof window !== 'undefined' ? window.location.hash : ''));
    return Math.max(0, i);
  });
  const page = Math.min(Math.floor(first / size), pageCount - 1);
  const shown = projects.slice(page * size, page * size + size);

  // The page being flipped away (only while it animates).
  const [leaving, setLeaving] = useState<{ items: Project[]; key: string; dir: Dir } | null>(null);
  const busy = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);
  const leavingRef = useRef<HTMLDivElement>(null);
  const heightBefore = useRef<number | null>(null);

  const goTo = useCallback(
    (to: number, dir?: Dir) => {
      if (busy.current || to === page || to < 0 || to >= pageCount) return;
      const d: Dir = dir ?? (to > page ? 1 : -1);
      if (reducedMotion()) {
        setFirst(to * size);
        return;
      }
      busy.current = true;
      setLeaving({ items: shown, key: `${size}-${page}`, dir: d });
      setFirst(to * size);
    },
    [page, pageCount, shown, size],
  );
  const next = useCallback(() => goTo(page + 1, 1), [goTo, page]);
  const prev = useCallback(() => goTo(page - 1, -1), [goTo, page]);

  // Run the flip: old sheets turn away, new ones are laid down.
  useLayoutEffect(() => {
    if (!leaving) return;
    const out = Array.from(leavingRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? []);
    const inn = Array.from(currentRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? []);
    const { dir } = leaving;
    // The card at the leading edge moves first.
    const order = (i: number, n: number) => (dir === 1 ? i : n - 1 - i);
    const anims: Animation[] = [];

    out.forEach((el, i) => {
      const delay = order(i, out.length) * STAGGER_MS;
      el.style.transformOrigin = dir === 1 ? 'left center' : 'right center';
      anims.push(el.animate(exitFrames(dir), { duration: EXIT_MS, delay, easing: EXIT_EASE, fill: 'both' }));
      const sheen = el.querySelector<HTMLElement>('[data-sheen]');
      // darkest at the edge that lifts, lightest at the hinge
      if (sheen) sheen.style.background = `linear-gradient(to ${dir === 1 ? 'right' : 'left'}, rgba(14,34,64,0) 0%, rgba(14,34,64,0.55) 100%)`;
      if (sheen) anims.push(sheen.animate(sheenExit, { duration: EXIT_MS, delay, easing: EXIT_EASE, fill: 'both' }));
    });
    const enterStart = EXIT_MS * ENTER_AFTER;
    inn.forEach((el, i) => {
      const delay = enterStart + order(i, inn.length) * STAGGER_MS;
      el.style.transformOrigin = 'center 30%';
      anims.push(el.animate(enterFrames(dir), { duration: ENTER_MS, delay, easing: ENTER_EASE, fill: 'backwards' }));
      const sheen = el.querySelector<HTMLElement>('[data-sheen]');
      if (sheen) sheen.style.background = 'linear-gradient(180deg, rgba(14,34,64,0.35), rgba(14,34,64,0.1))';
      if (sheen) anims.push(sheen.animate(sheenEnter, { duration: ENTER_MS, delay, easing: ENTER_EASE, fill: 'backwards' }));
    });

    let cancelled = false;
    Promise.all(anims.map((a) => a.finished)).then(
      () => {
        if (cancelled) return;
        heightBefore.current = stage.current?.offsetHeight ?? null;
        setLeaving(null);
        busy.current = false;
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      anims.forEach((a) => a.cancel());
      busy.current = false;
    };
  }, [leaving]);

  // If the new page is shorter, ease the space closed instead of jumping.
  useLayoutEffect(() => {
    if (leaving || heightBefore.current == null || !stage.current) return;
    const from = heightBefore.current;
    const to = stage.current.offsetHeight;
    heightBefore.current = null;
    if (Math.abs(from - to) > 2) {
      stage.current.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 380, easing: 'cubic-bezier(.3,.7,.3,1)' });
    }
  }, [leaving]);

  // Sideways trackpad / mouse-wheel scroll flips pages too.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let acc = 0;
    let quietTimer = 0;
    let locked = false;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); // don't let the browser treat it as "back"
      window.clearTimeout(quietTimer);
      // Wait for the trackpad's momentum to die down before the next flip.
      quietTimer = window.setTimeout(() => {
        locked = false;
        acc = 0;
      }, 220);
      if (locked) return;
      acc += e.deltaX;
      if (Math.abs(acc) > 40) {
        locked = true;
        if (acc > 0) next();
        else prev();
        acc = 0;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.clearTimeout(quietTimer);
    };
  }, [next, prev]);

  // Swipe on a phone or tablet.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next();
      else prev();
    }
  };

  const from = page * size + 1;
  const to = Math.min(projects.length, page * size + size);
  const label = from === to ? `${from}` : `${from}–${to}`;
  const many = pageCount > 1;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Selected work"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next();
        if (e.key === 'ArrowLeft') prev();
      }}
    >
      {/* overflow-x-clip: the flipping cards may swing past the edge without adding a sideways scrollbar */}
      <div className="-mx-5 overflow-x-clip px-5 md:-mx-8 md:px-8">
        <div
          ref={stage}
          className={`grid ${many ? 'touch-pan-y' : ''}`}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (touch.current = null)}
        >
          <div ref={currentRef} key={`${size}-${page}`} className={`${pageGrid} [grid-area:1/1]`}>
            {shown.map((p) => (
              <ProjectCard key={p.slug} p={p} />
            ))}
          </div>
          {leaving && (
            <div ref={leavingRef} key={`leaving-${leaving.key}`} aria-hidden="true" inert className={`${pageGrid} pointer-events-none z-10 [grid-area:1/1]`}>
              {leaving.items.map((p) => (
                <ProjectCard key={p.slug} p={p} hidden />
              ))}
            </div>
          )}
        </div>
      </div>

      {many && (
        <div className="mt-8 flex items-center gap-5">
          <p className="min-w-[8.5rem] text-[13px] text-slate-500 tabular-nums" aria-live="polite">
            Projects <span className="text-ink">{label}</span> of {projects.length}
          </p>

          {/* The bar: one segment per page; click one to jump there */}
          <div className="flex flex-1 items-center gap-1.5">
            {Array.from({ length: pageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Page ${i + 1} of ${pageCount}`}
                aria-current={i === page ? 'true' : undefined}
                className={`group flex h-6 flex-1 items-center ${focusRing}`}
              >
                <span
                  className={`block h-[3px] w-full rounded-full transition-colors duration-500 motion-reduce:transition-none ${
                    i === page ? 'bg-gold-500' : 'bg-rule group-hover:bg-navy-900/25'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            {[
              { onClick: prev, disabled: page === 0, label: 'Previous projects', glyph: '←' },
              { onClick: next, disabled: page === pageCount - 1, label: 'Next projects', glyph: '→' },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={b.onClick}
                disabled={b.disabled}
                aria-label={b.label}
                className={`grid size-11 place-items-center rounded-full border text-[18px] transition-colors duration-200 ${focusRing} ${
                  b.disabled ? 'cursor-default border-rule text-slate-500/40' : 'border-navy-900/25 bg-white text-navy-900 hover:border-navy-900 hover:bg-navy-900 hover:text-white'
                }`}
              >
                <span aria-hidden="true">{b.glyph}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
