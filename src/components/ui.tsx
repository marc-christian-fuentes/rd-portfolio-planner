/**
 * Small reusable building blocks, in the navy-and-gold style shared with the
 * other models: flat white cards, navy rules, serif figures, aligned numbers.
 */
import type { ReactNode } from 'react';
import type { Phase } from '../data/types';

/** Each phase gets a marker colour. Early = muted, active = olive, done = dark. */
export const PHASE_COLOR: Record<Phase, string> = {
  Scoping: 'bg-navy-300',
  Proposed: 'bg-plum',
  Approved: 'bg-slateblue',
  'In Development': 'bg-navy-600',
  'Testing / Validation': 'bg-ochre',
  Completed: 'bg-navy-900',
};

/** A small coloured square followed by the phase name. */
export function PhaseMarker({ phase }: { phase: Phase }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`inline-block size-2 rounded-full ${PHASE_COLOR[phase]}`} aria-hidden="true" />
      {phase}
    </span>
  );
}

/** A square outlined tag, e.g. "Launched" or "View only". */
export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'solid' }) {
  const tones = {
    neutral: 'border-navy-300 text-navy-700',
    solid: 'border-navy-800 bg-navy-800 text-navy-50',
  };
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-px text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** A white panel with a hairline border and an optional title strip. */
export function Panel({ title, aside, children }: { title?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-md border border-navy-200 bg-white shadow-[0_1px_2px_rgba(11,37,69,.05)]">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-200 px-4 py-2.5">
          <h2 className="text-[17px] font-semibold text-navy-900">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * Page title, subtitle and (optionally) the page's filters.
 * On desktop it stays pinned under the top bar while the page scrolls,
 * so you always know where you are and can change filters.
 */
export function PageHeader({
  title,
  subtitle,
  aside,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Shown to the right of the title, e.g. the selected project. */
  aside?: ReactNode;
  /** Filters, shown under the subtitle. */
  children?: ReactNode;
}) {
  return (
    <div className="z-[5] mb-5 rounded-md border border-t-[3px] border-navy-200 border-t-navy-800 bg-white px-5 pt-3 pb-4 shadow-[0_1px_2px_rgba(11,37,69,.05)] md:sticky md:top-14 md:shadow-[0_-8px_0_var(--color-navy-50),0_1px_2px_rgba(11,37,69,.05)]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-.005em] text-navy-900">{title}</h1>
        {aside}
      </div>
      {subtitle && <p className="mt-1 max-w-3xl text-[13px] text-navy-500">{subtitle}</p>}
      {children && <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">{children}</div>}
    </div>
  );
}

/** A row of headline figures, each in its own small card. */
export function KpiStrip({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="mb-5 grid grid-cols-2 overflow-hidden rounded-md border border-t-[3px] border-navy-200 border-t-navy-800 bg-white shadow-[0_1px_2px_rgba(11,37,69,.05)] lg:grid-cols-4">
      {items.map((k) => (
        <div key={k.label} className="-mr-px -mb-px border-r border-b border-navy-200 px-5 py-3.5">
          <div className="text-[10.5px] font-bold tracking-[.14em] text-[#5b6b82] uppercase">{k.label}</div>
          <div className="num mt-1 font-serif text-[26px] leading-tight font-semibold tracking-[-.01em] text-navy-900">{k.value}</div>
        </div>
      ))}
    </div>
  );
}

/**
 * A row of tabs with a count on each, e.g. "Completed 4".
 * The active tab has a thick olive underline; the row scrolls sideways on phones.
 */
export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
}: {
  tabs: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--color-navy-200)]"
    >
      {tabs.map((t) => {
        const selected = t.id === active;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(t.id)}
            className={`flex shrink-0 items-center gap-2 border-b-[3px] px-4 py-2.5 text-[13px] whitespace-nowrap ${
              selected
                ? 'border-gold bg-white font-semibold text-navy-900'
                : 'border-transparent text-navy-600 hover:border-navy-300 hover:text-navy-900'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={`num min-w-5 rounded-full px-1.5 text-center text-[11px] ${
                  selected ? 'bg-navy-800 text-navy-50' : 'bg-navy-100 text-navy-700'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Shared table styles: dense rows, shaded header, hairline dividers. */
export const table = 'w-full border-collapse text-[13px]';
export const th = 'whitespace-nowrap bg-navy-800 px-3 py-2 text-left text-[10.5px] font-semibold tracking-[.1em] text-white uppercase';
export const td = 'border-t border-navy-100 px-3 py-1.5 align-top';
export const right = 'text-right';
