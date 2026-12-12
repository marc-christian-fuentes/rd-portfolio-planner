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

const P = 'perspective(1800px)';
const FLIP_MS = 900; // one sheet turning over
const STAGGER_MS = 130; // gap between sheets
const FLIP_EASE = 'cubic-bezier(.45,.05,.25,1)'; // slow lift, quick turn, soft landing
const PILE_MAX = 4; // sheets drawn in a pile, however many cards it holds
const PILE_STEP = 5; // px each sheet peeks out from the one above
const BACK = '#f6f3ec'; // the back of a sheet

/**
 * A sheet turning over and travelling `dx` px sideways: it lifts at the
 * trailing edge, rises off the page as it turns, and comes down flat
 * on the other side. Angles: 0 is face up, 180 or -180 face down (the
 * sign keeps every sheet turning the same way, like pages in a book).
 */
function flipFrames(dx: number, dir: Dir, from: number, to: number): Keyframe[] {
  // Turning over to the left spins one way, to the right the other.
  const turn = (t: number) => -dir * (from + (to - from) * t);
  const lift = (z: number, y: number, t: number, tilt: number) =>
    `${P} translate3d(${dx * t}px,${y}px,${z}px) rotateY(${turn(t)}deg) rotateZ(${-dir * tilt}deg)`;
  return [
    { transform: lift(0, 0, 0, 0) },
    { transform: lift(30, -6, 0.06, 1), offset: 0.14 },
    { transform: lift(150, -28, 0.5, 2.5), offset: 0.52 },
    { transform: lift(24, -5, 0.95, 0.6), offset: 0.86 },
    { transform: lift(0, 0, 1, 0) },
  ];
}

/** The sheet's shadow on the page: grows as it rises, tightens as it lands. (A filter would flatten the 3D turn, so it's a box-shadow on the sheet.) */
const shadowFrames: Keyframe[] = [
  { boxShadow: '0 0 0 rgba(10,24,48,0)' },
  { boxShadow: '0 8px 14px -6px rgba(10,24,48,0.22)', offset: 0.14 },
  { boxShadow: '0 30px 40px -18px rgba(10,24,48,0.28)', offset: 0.52 },
  { boxShadow: '0 8px 14px -6px rgba(10,24,48,0.22)', offset: 0.86 },
  { boxShadow: '0 0 0 rgba(10,24,48,0)' },
];

/** Shading as the sheet tips away from the light. */
const shadeFrames: Keyframe[] = [{ opacity: 0 }, { opacity: 0.22, offset: 0.4 }, { opacity: 0.06, offset: 0.6 }, { opacity: 0 }];

/** A pile of paper beside the cards: the projects before (left) or after (right) this page. */
function Pile({ side, count, height }: { side: 'left' | 'right'; count: number; height: number }) {
  const sheets = Math.min(count, PILE_MAX);
  const out = side === 'left' ? -1 : 1;
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute top-0 ${side === 'left' ? 'left-0' : 'right-0'} z-0`} style={{ height, width: 'var(--card-w)' }}>
      {Array.from({ length: sheets }, (_, i) => {
        const depth = sheets - i; // 1 = top sheet
        return (
          <span
            key={i}
            className="absolute inset-0 border border-rule transition-transform duration-300 ease-out"
            style={{
              background: BACK,
              transform: `translate(${out * depth * PILE_STEP}px, ${(depth - 1) * 2}px) rotate(${out * (depth - 1) * 0.35}deg)`,
              boxShadow: depth === sheets ? '0 10px 18px -12px rgba(10,24,48,0.35)' : '0 1px 2px rgba(10,24,48,0.06)',
            }}
          />
        );
      })}
    </div>
  );
}

/* ---------- The phone motion: a deck of cards ---------- */

// On a phone there's one card on top of a deck. Going forward, the top card
// slides out to the left and is tucked in at the back of the deck, which
// reveals the next card under it. Going back, the card at the back of the
// deck is pulled out on the same side (the left) and laid on top. A slow
// swipe moves the card with your finger; let go and it finishes (or, if it
// hasn't gone far enough, slides back).
const SHUFFLE_MS = 820; // one card being tucked under or pulled out
const SHUFFLE_EASE = 'cubic-bezier(.45,.05,.3,1)';
const DECK_MAX = 3; // sheets drawn peeking out under the top card
const DECK_STEP = 7; // px each sheet peeks out below the one above
const DECK_SHRINK = 0.03; // each sheet is a little narrower, so its sides show too
const PULL_SIDE = -1; // going back, the card comes out on the left, the same side forward uses (1 = right)
const SWING = 0.78; // how far out to the side the moving card swings, as a share of its width
const DRAG_COMMIT = 0.3; // let go past this share of the way to the side and the swap completes
const FLICK = 0.45; // px per ms: a quick flick completes the swap however short it was

/** Where a sheet `depth` down the deck sits (0 = the top card). */
const deckAt = (depth: number) => `translate3d(0,${depth * DECK_STEP}px,0) scale(${1 - depth * DECK_SHRINK})`;

/** The deck under the phone's card: the backs of the other projects' cards. */
function Deck({ count, height }: { count: number; height: number }) {
  const sheets = Math.min(count, DECK_MAX);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-0" style={{ height }}>
      {Array.from({ length: sheets }, (_, i) => {
        const depth = sheets - i; // deepest first, so the shallower ones sit on top
        return (
          <span
            key={i}
            className="absolute inset-0 border border-rule"
            style={{
              background: BACK,
              transform: deckAt(depth),
              transformOrigin: 'center bottom',
              boxShadow: depth === sheets ? '0 10px 18px -12px rgba(10,24,48,0.35)' : '0 1px 2px rgba(10,24,48,0.06)',
            }}
          />
        );
      })}
    </div>
  );
}

/* ---------- The summary ---------- */

type SummaryControl = { open: boolean; hover: (on: boolean) => void; toggle: () => void };

function SummaryImage({ p }: { p: Project }) {
  return (
    <a href={p.liveUrl} target="_blank" rel="noreferrer" className={`group block ${focusRing}`} aria-label={`${p.liveLabel ?? 'Open'}: ${p.name}`}>
      <img
        src={p.image}
        alt={p.imageAlt}
        width={1280}
        height={800}
        loading="lazy"
        className="block aspect-[16/10] w-full border border-rule object-cover object-top shadow-[0_14px_30px_-18px_rgba(10,24,48,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
      />
    </a>
  );
}

function WhatItDoes({ p, compact }: { p: Project; compact?: boolean }) {
  return (
    <>
      <h4 className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">What it does</h4>
      <ul className={compact ? 'mt-3 space-y-2.5' : 'mt-3 space-y-3'}>
        {p.highlights.map((h) => (
          <li key={h} className={`border-l-2 border-gold-500 pl-4 text-ink ${compact ? 'text-[13.5px] leading-snug' : 'text-[14px] leading-relaxed'}`}>
            {h}
          </li>
        ))}
      </ul>
    </>
  );
}

function BuiltWith({ p }: { p: Project }) {
  return (
    <>
      <h4 className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">Built with</h4>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-500">
        {p.stack.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {p.note && <p className="mt-4 text-[12.5px] text-slate-500">{p.note}</p>}
    </>
  );
}

/** Screenshot with "Built with" underneath it. */
function ImageAndStack({ p }: { p: Project }) {
  return (
    <>
      <SummaryImage p={p} />
      <div className="mt-6">
        <BuiltWith p={p} />
      </div>
    </>
  );
}

const GAP = 24; // px between cards (gap-x-6)

/**
 * The summary as a pop-up laid over the other cards on the page, so the
 * card itself keeps its size. With three across: beside an outer card it's
 * one wide panel (screenshot | details) over the other two; for the middle
 * card the screenshot sits over the left card and the details over the right.
 * With two across it covers the other card. It's exactly as tall as the
 * cards, so it sits neatly on top of them.
 */
function SummaryPopup({ p, col, size, open, hover }: { p: Project; col: number; size: number; open: boolean; hover: (on: boolean) => void }) {
  const colW = `((100% - ${(size - 1) * GAP}px) / ${size})`;
  const place = (start: number, span: number) => ({
    left: `calc(${start} * (${colW} + ${GAP}px))`,
    width: `calc(${span} * ${colW} + ${(span - 1) * GAP}px)`,
  });
  const others = Array.from({ length: size }, (_, i) => i).filter((i) => i !== col);
  type Box = { start: number; span: number; parts: ('image' | 'details')[]; split?: boolean };
  let boxes: Box[];
  if (others.length === 1) boxes = [{ start: others[0], span: 1, parts: ['image', 'details'] }];
  else if (others[1] - others[0] === 1) boxes = [{ start: others[0], span: 2, parts: ['image', 'details'], split: true }];
  else boxes = [
    { start: others[0], span: 1, parts: ['image'] },
    { start: others[1], span: 1, parts: ['details'] },
  ];
  // The panel grows out from the side nearest the card.
  const origin = (b: Box) => (b.start > col ? 'left center' : 'right center');

  return (
    <>
      {boxes.map((b, i) => (
        <div
          key={i}
          id={i === 0 ? `${p.slug}-summary` : undefined}
          role={i === 0 ? 'region' : undefined}
          aria-label={i === 0 ? `${p.name}: summary` : undefined}
          inert={!open}
          onMouseEnter={() => canHover() && hover(true)}
          onMouseLeave={() => hover(false)}
          className={`absolute inset-y-0 z-30 overflow-y-auto overscroll-contain border border-navy-900/25 bg-white p-6 shadow-[0_30px_60px_-24px_rgba(10,24,48,0.5)] transition-[opacity,transform,visibility] duration-300 ease-out motion-reduce:transition-none md:p-7 ${
            open ? 'visible scale-100 opacity-100' : 'invisible scale-[.96] opacity-0'
          }`}
          style={{ ...place(b.start, b.span), transformOrigin: origin(b), transitionDelay: open ? `${i * 60}ms` : '0ms' }}
        >
          <p className="text-[12px] font-semibold tracking-[0.14em] text-gold-600 uppercase">{p.name}</p>
          <div className={`mt-4 ${b.split ? 'grid grid-cols-2 gap-7' : 'space-y-6'}`}>
            {b.parts.includes('image') && (
              <div>
                <ImageAndStack p={p} />
              </div>
            )}
            {b.parts.includes('details') && (
              <div>
                <WhatItDoes p={p} compact />
              </div>
            )}
          </div>
        </div>
      ))}
    </>
  );
}

/* ---------- One project card ---------- */

/**
 * Name, hook and description up front. Hovering (or tapping)
 * "Preview the summary" opens the full summary: screenshot, what it does
 * and what it's built with. On a laptop or tablet it pops up in front of
 * the neighbouring cards; on a phone it slides open below the card.
 */
function ProjectCard({ p, hidden, ctl }: { p: Project; hidden?: boolean; ctl?: SummaryControl }) {
  const [hoveredSelf, setHoveredSelf] = useState(false);
  const [pinnedSelf, setPinnedSelf] = useState(false);
  const open = ctl ? ctl.open : hoveredSelf || pinnedSelf;
  const setHovered = (on: boolean) => (ctl ? ctl.hover(on) : setHoveredSelf(on));
  const panelId = `${p.slug}-summary`;

  return (
    <article
      id={hidden ? undefined : p.slug}
      data-card
      aria-labelledby={hidden ? undefined : `${p.slug}-title`}
      // The card and its summary share two rows with its neighbours, so the
      // buttons line up across the row and an open summary hangs below.
      className="row-span-2 grid scroll-mt-24 grid-rows-subgrid gap-0 [transform-style:preserve-3d]"
    >
      <div data-top className="relative [transform-style:preserve-3d]">
      <div
        className={`relative flex h-full flex-col border bg-white p-6 [backface-visibility:hidden] transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none md:p-7 ${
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
            // Hovering this button (not the whole card) previews the summary.
            onMouseEnter={() => canHover() && setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onClick={() => {
              if (ctl) return ctl.toggle();
              setPinnedSelf(!open);
              setHoveredSelf(false);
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
        <span data-sheen aria-hidden="true" className="pointer-events-none absolute inset-0 bg-navy-950 opacity-0" />
      </div>
      {/* The back of the sheet, seen while it's turned over */}
      <div aria-hidden="true" className="absolute inset-0 border border-rule [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ background: BACK }} />
      </div>

      {/* On a phone the summary slides open below the card. (Wider screens show it over the neighbouring cards: see SummaryPopup.) */}
      {!ctl && (
        <div
          data-drawer
          id={hidden ? undefined : panelId}
          className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
          inert={!open}
        >
          <div className="overflow-hidden">
            <div className="border-x border-b border-rule bg-[#f3f5f8] p-6">
              <SummaryImage p={p} />
              <div className="mt-6">
                <WhatItDoes p={p} />
              </div>
              <div className="mt-6">
                <BuiltWith p={p} />
              </div>
            </div>
          </div>
        </div>
      )}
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

  // Which summary is open: hovered (laptop) or pinned with the button (touch).
  // Only one at a time; paging closes it.
  const popups = size > 1;
  const [hoverSlug, setHoverSlug] = useState<string | null>(null);
  const [pinSlug, setPinSlug] = useState<string | null>(null);
  const hoverTimer = useRef(0);
  const openSlug = hoverSlug ?? pinSlug;
  const controlFor = (slug: string): SummaryControl => ({
    open: openSlug === slug,
    hover: (on) => {
      window.clearTimeout(hoverTimer.current);
      if (on) setHoverSlug(slug);
      // a short grace period to move the mouse from the card onto the pop-up
      else hoverTimer.current = window.setTimeout(() => setHoverSlug((h) => (h === slug ? null : h)), 300);
    },
    toggle: () => {
      setHoverSlug(null);
      setPinSlug(openSlug === slug ? null : slug);
    },
  });
  useEffect(() => {
    setHoverSlug(null);
    setPinSlug(null);
  }, [page, size]);
  useEffect(() => {
    if (!openSlug) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHoverSlug(null);
        setPinSlug(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSlug]);

  // The page being flipped away (only while it animates).
  const [leaving, setLeaving] = useState<{ items: Project[]; key: string; dir: Dir; phone: boolean; scrub: boolean; fromFirst: number } | null>(null);
  const busy = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);
  const leavingRef = useRef<HTMLDivElement>(null);
  const heightBefore = useRef<number | null>(null);

  const goTo = useCallback(
    (to: number, dir?: Dir, scrub = false) => {
      if (busy.current || to === page || to < 0 || to >= pageCount) return false;
      const d: Dir = dir ?? (to > page ? 1 : -1);
      if (reducedMotion()) {
        setFirst(to * size);
        return true;
      }
      busy.current = true;
      setLeaving({ items: shown, key: `${size}-${page}`, dir: d, phone: size === 1, scrub, fromFirst: page * size });
      setFirst(to * size);
      return true;
    },
    [page, pageCount, shown, size],
  );
  const next = useCallback(() => goTo(page + 1, 1), [goTo, page]);
  const prev = useCallback(() => goTo(page - 1, -1), [goTo, page]);

  // Piles: how many cards sit to the left and right of this page.
  // While a flip runs, `adj` holds the cards still in the air.
  const [adj, setAdj] = useState({ left: 0, right: 0 });
  const [pileH, setPileH] = useState(0);
  const leftCount = page * size + adj.left;
  const rightCount = Math.max(0, projects.length - (page * size + shown.length)) + adj.right;

  // Keep the piles as tall as the cards and as wide as one card.
  useLayoutEffect(() => {
    const top = currentRef.current?.querySelector<HTMLElement>('[data-top]');
    if (!top || !stage.current) return;
    const measure = () => {
      setPileH(top.offsetHeight);
      stage.current?.style.setProperty('--card-w', `${top.offsetWidth}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(top);
    return () => ro.disconnect();
  }, [page, size]);

  // Phone: tuck the top card in at the back of the deck (forward), or pull the
  // back card out and lay it on top (back). Which card is in front is set on
  // the two layers holding the old and new card, swapped halfway through.
  // While a finger drags the phone card: the running animations (paused, and
  // moved along with the finger), how far along it is, and how to let go.
  const scrub = useRef<{ progress: number; set?: (p: number) => void; release?: (commit: boolean) => void } | null>(null);

  const shuffle = (out: HTMLElement | undefined, inn: HTMLElement | undefined, dir: Dir, dragged: boolean, fromFirst: number) => {
    const outLayer = leavingRef.current;
    const innLayer = currentRef.current;
    const done = () => {
      setLeaving(null);
      busy.current = false;
    };
    if (!out || !inn || !outLayer || !innLayer) {
      done();
      return;
    }
    const back = deckAt(Math.min(projects.length - 1, DECK_MAX));
    const lift = '0 30px 40px -18px rgba(10,24,48,0.3)';
    const flat = '0 0 0 rgba(10,24,48,0)';
    const anims: Animation[] = [];
    // A tap eases the whole move. A drag runs at an even pace so the card
    // stays under the finger, easing only the part after you let go.
    const play = (el: HTMLElement, frames: Keyframe[], fill: FillMode = 'both') => {
      // (when dragged, only the step from the swing into the deck is eased)
      const fs = dragged ? frames.map((f, i) => ({ ...f, easing: i === frames.length - 2 ? 'cubic-bezier(.4,0,.2,1)' : 'linear' })) : frames;
      anims.push(el.animate(fs, { duration: SHUFFLE_MS, easing: dragged ? 'linear' : SHUFFLE_EASE, fill }));
    };
    [out, inn].forEach((el) => (el.style.transformOrigin = 'center bottom'));
    const outTop = out.querySelector<HTMLElement>('[data-top]');
    const innTop = inn.querySelector<HTMLElement>('[data-top]');
    const drawer = out.querySelector<HTMLElement>('[data-drawer]');
    if (drawer) drawer.style.visibility = 'hidden';

    // The moving card swings out to one side, then back in at its new depth.
    const swing = (side: number) => `translate3d(${side * SWING * 100}%,-14px,0) rotate(${side * 5}deg) scale(1.01)`;
    if (dir === 1) {
      // Old card: out to the left, behind everything, into the back of the deck.
      play(out, [{ transform: deckAt(0) }, { transform: swing(-1), offset: 0.45 }, { transform: back }]);
      if (outTop) play(outTop, [{ boxShadow: flat }, { boxShadow: lift, offset: 0.45 }, { boxShadow: flat }]);
      play(outLayer, [{ zIndex: 10 }, { zIndex: 10, offset: 0.5 }, { zIndex: -1, offset: 0.5 }, { zIndex: -1 }]);
      // New card: it was the next one down, and settles into the top spot.
      play(inn, [{ transform: deckAt(1) }, { transform: deckAt(1), offset: 0.2 }, { transform: deckAt(0) }], 'backwards');
    } else {
      // New card: out from the back of the deck on the other side, then on top.
      play(inn, [{ transform: back }, { transform: swing(PULL_SIDE), offset: 0.5 }, { transform: deckAt(0) }], 'backwards');
      if (innTop) play(innTop, [{ boxShadow: flat }, { boxShadow: lift, offset: 0.5 }, { boxShadow: flat }], 'backwards');
      play(innLayer, [{ zIndex: -1 }, { zIndex: -1, offset: 0.48 }, { zIndex: 20, offset: 0.48 }, { zIndex: 20 }]);
      // Old card: sinks one place down the deck as the other is laid on it.
      play(out, [{ transform: deckAt(0) }, { transform: deckAt(0), offset: 0.45 }, { transform: deckAt(1) }]);
    }

    let cancelled = false;
    let goingBack = false; // a drag let go too early: undo the swap
    Promise.all(anims.map((a) => a.finished)).then(
      () => {
        if (cancelled) return;
        if (goingBack) setFirst(fromFirst); // the old card is back where it started
        else out.style.visibility = 'hidden';
        scrub.current = null;
        done();
      },
      () => undefined,
    );

    if (dragged && scrub.current) {
      const s = scrub.current;
      const set = (p: number) => anims.forEach((a) => (a.currentTime = p * SHUFFLE_MS));
      anims.forEach((a) => a.pause());
      set(s.progress);
      s.set = set;
      s.release = (commit) => {
        s.set = undefined;
        s.release = undefined;
        goingBack = !commit;
        anims.forEach((a) => {
          a.playbackRate = commit ? 1 : -1.4;
          a.play();
        });
      };
    }

    return () => {
      cancelled = true;
      anims.forEach((a) => a.cancel());
      scrub.current = null;
      busy.current = false;
    };
  };

  // Run the flip: each sheet on the page turns over onto the pile on the
  // side you're heading away from; then the next sheets come off the other
  // pile, turn face up and are laid down in their places.
  useLayoutEffect(() => {
    if (!leaving || !stage.current) return;
    const out = Array.from(leavingRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? []);
    const inn = Array.from(currentRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? []);
    const { dir } = leaving;
    if (leaving.phone) return shuffle(out[0], inn[0], dir, leaving.scrub, leaving.fromFirst);
    const box = stage.current.getBoundingClientRect();
    const cardW = inn[0]?.getBoundingClientRect().width ?? out[0]?.getBoundingClientRect().width ?? 0;
    // The top sheet of each pile peeks one step out from under the outer card.
    const leftX = box.left - PILE_STEP;
    const rightX = box.right - cardW + PILE_STEP;
    // Forward: old sheets go onto the left pile, new ones come off the right pile.
    const dropX = dir === 1 ? leftX : rightX;
    const takeX = dir === 1 ? rightX : leftX;
    const dropSide = dir === 1 ? 'left' : 'right';
    const takeSide = dir === 1 ? 'right' : 'left';

    // Cards in the air don't count toward the piles yet.
    setAdj({ [dropSide]: -out.length, [takeSide]: inn.length } as { left: number; right: number });

    const anims: Animation[] = [];
    const run = (el: HTMLElement, frames: Keyframe[], delay: number, fill: FillMode) => {
      const a = el.animate(frames, { duration: FLIP_MS, delay, easing: FLIP_EASE, fill });
      anims.push(a);
      const shade = el.querySelector<HTMLElement>('[data-sheen]');
      if (shade) anims.push(shade.animate(shadeFrames, { duration: FLIP_MS, delay, easing: FLIP_EASE, fill }));
      const top = el.querySelector<HTMLElement>('[data-top]');
      if (top) anims.push(top.animate(shadowFrames, { duration: FLIP_MS, delay, easing: FLIP_EASE, fill }));
      return a;
    };

    // Old sheets: the one nearest the pile goes first; each lands on top of the last.
    const outOrder = dir === 1 ? out : [...out].reverse();
    outOrder.forEach((el, k) => {
      const dx = dropX - el.getBoundingClientRect().left;
      el.style.transformOrigin = 'center center';
      el.style.zIndex = String(10 + k);
      const drawer = el.querySelector<HTMLElement>('[data-drawer]');
      if (drawer) drawer.style.visibility = 'hidden';
      const a = run(el, flipFrames(dx, dir, 0, 180), k * STAGGER_MS, 'both');
      a.finished.then(
        () => {
          el.style.visibility = 'hidden'; // it's now the top sheet of the pile
          setAdj((p) => ({ ...p, [dropSide]: p[dropSide] + 1 }));
        },
        () => undefined,
      );
    });

    // New sheets: the top of the other pile goes to the far slot first.
    const outDone = Math.max(0, out.length - 1) * STAGGER_MS + FLIP_MS * 0.55;
    const innOrder = dir === 1 ? inn : [...inn].reverse();
    innOrder.forEach((el, k) => {
      const dx = takeX - el.getBoundingClientRect().left; // where it starts, relative to its slot
      el.style.transformOrigin = 'center center';
      el.style.zIndex = String(30 - k);
      const frames = flipFrames(-dx, dir, -180, 0).map((f) => ({
        ...f,
        transform: (f.transform as string).replace(/translate3d\(([-\d.]+)px/, (_m, x) => `translate3d(${Number(x) + dx}px`),
      }));
      const delay = outDone + k * STAGGER_MS;
      run(el, frames, delay, 'backwards');
      // It leaves the pile as soon as it lifts.
      window.setTimeout(() => setAdj((p) => ({ ...p, [takeSide]: p[takeSide] - 1 })), delay + FLIP_MS * 0.1);
    });

    let cancelled = false;
    Promise.all(anims.map((a) => a.finished)).then(
      () => {
        if (cancelled) return;
        inn.forEach((el) => (el.style.zIndex = ''));
        heightBefore.current = stage.current?.offsetHeight ?? null;
        setAdj({ left: 0, right: 0 });
        setLeaving(null);
        busy.current = false;
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
      anims.forEach((a) => a.cancel());
      setAdj({ left: 0, right: 0 });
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

  // Swipe on a phone or tablet. On a phone the card follows the finger.
  const touch = useRef<{ x: number; y: number; lastX: number; lastT: number; v: number; dir?: Dir } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
  };
  const onPointerMove = (e: PointerEvent) => {
    const t = touch.current;
    if (!t || size !== 1 || reducedMotion()) return;
    const dt = e.timeStamp - t.lastT;
    if (dt > 0) t.v = (e.clientX - t.lastX) / dt;
    t.lastX = e.clientX;
    t.lastT = e.timeStamp;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    if (!t.dir) {
      // Start once the finger is clearly moving sideways.
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const d: Dir = dx < 0 ? 1 : -1;
      scrub.current = { progress: 0 };
      if (!goTo(page + d, d, true)) {
        scrub.current = null;
        touch.current = null;
        return;
      }
      t.dir = d;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    }
    const s = scrub.current;
    if (!s) return;
    // The finger's distance maps onto the swing out to the side (the first
    // ~half of the move); the rest plays out when you let go.
    const w = stage.current?.offsetWidth || 1;
    const swingAt = t.dir === 1 ? 0.45 : 0.5;
    s.progress = Math.max(0, Math.min(swingAt, (Math.abs(dx) / (w * SWING)) * swingAt));
    s.set?.(s.progress);
  };
  const onPointerUp = (e: PointerEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    if (t.dir) {
      const s = scrub.current;
      if (!s) return;
      const w = stage.current?.offsetWidth || 1;
      const flicked = t.dir === 1 ? t.v < -FLICK : t.v > FLICK;
      const commit = flicked || Math.abs(dx) / (w * SWING) > DRAG_COMMIT;
      if (s.release) s.release(commit);
      else scrub.current = null; // let go before the animation was built: it just plays through
      return;
    }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next();
      else prev();
    }
  };
  const onPointerCancel = () => {
    const t = touch.current;
    touch.current = null;
    if (t?.dir) scrub.current?.release?.(false);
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
      <div className="-mx-5 overflow-x-clip px-5 py-2 md:-mx-8 md:px-8">
        <div
          ref={stage}
          className={`grid ${many ? 'touch-pan-y' : ''} ${size === 1 ? 'isolate' : ''}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          {/* The piles sit under the outer cards, their edges peeking out */}
          <div className="relative [grid-area:1/1]">
            {size === 1 ? (
              <Deck count={projects.length - 1} height={pileH} />
            ) : (
              <>
                <Pile side="left" count={leftCount} height={pileH} />
                <Pile side="right" count={rightCount} height={pileH} />
              </>
            )}
          </div>
          <div ref={currentRef} key={`${size}-${page}`} className={`${pageGrid} relative z-[1] [grid-area:1/1]`}>
            {shown.map((p) => (
              <ProjectCard key={p.slug} p={p} ctl={popups ? controlFor(p.slug) : undefined} />
            ))}
            {popups &&
              shown.map((p, i) => (
                <SummaryPopup key={`pop-${p.slug}`} p={p} col={i} size={size} open={openSlug === p.slug} hover={controlFor(p.slug).hover} />
              ))}
          </div>
          {leaving && (
            <div ref={leavingRef} key={`leaving-${leaving.key}`} aria-hidden="true" inert className={`${pageGrid} pointer-events-none relative z-10 [grid-area:1/1]`}>
              {leaving.items.map((p) => (
                <ProjectCard key={p.slug} p={p} hidden ctl={popups ? { open: false, hover: () => undefined, toggle: () => undefined } : undefined} />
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
