/**
 * APP LAYOUT
 * ----------
 * Navy banner with a gold rule and the role switcher, a white side menu that
 * only lists the pages the current role may see, and the page on the right.
 */
import { Fragment } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ROLES, type Role } from '../data/types';
import { ROLE_SUMMARY, SECTIONS, canSee, peopleForRole } from '../data/access';
import { useApp, useInbox } from '../store';
import { usePhaseTab, withPhase } from './PhaseTabs';
import { APP_NAME, APP_TAGLINE } from '../config';
import { Logo } from './Logo';

/** Carries the ?pm= product manager filter onto menu links. */
function keepFilters(search: string): string {
  const pm = new URLSearchParams(search).get('pm');
  return pm ? `${search.includes('phase=') ? '&' : '?'}pm=${pm}` : '';
}

const selectClass =
  'rounded border border-white/30 bg-navy-700 px-2 py-1 text-[13px] text-white focus:outline focus:outline-2 focus:outline-gold-2';

export default function Layout() {
  const { data, role, actingAsId, setRole, setActingAs, resetDemo } = useApp();
  const navigate = useNavigate();
  const actors = peopleForRole(data, role);
  // Keep the open phase tab and the product manager filter when moving between pages.
  const [phase] = usePhaseTab();
  const { search } = useLocation();
  const unreadCount = useInbox().unread.length;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b-[3px] border-gold bg-navy-800 text-white">
        <div className="flex min-h-12 flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2">
          <div className="mr-auto flex items-center gap-3">
            <Logo />
            <span className="font-serif text-[20px] font-semibold tracking-[-.01em]" aria-label={`${APP_NAME}.`}>
              {APP_NAME}
              <span className="text-gold-2">.</span>
            </span>
            <span className="hidden text-[13px] text-mist-200 sm:inline">{APP_TAGLINE}</span>
            <span className="rounded border border-gold-2/60 px-2 py-0.5 text-[10.5px] font-bold tracking-[.14em] text-gold-2 uppercase">Demo data</span>
          </div>

          <label className="flex items-center gap-2 text-[13px] text-mist-200">
            View as
            <select className={selectClass} value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>

          <button
            onClick={() => {
              if (window.confirm('Reset the demo? Every change made in this browser goes back to the original demo data.')) {
                resetDemo();
                navigate('/');
              }
            }}
            className="order-last rounded border border-white/35 px-2.5 py-1 text-[12px] text-mist-200 hover:border-white hover:text-white"
          >
            Reset demo
          </button>

          {actors.length > 1 ? (
            <label className="flex items-center gap-2 text-[13px] text-mist-200">
              Person
              <select className={selectClass} value={actingAsId} onChange={(e) => setActingAs(e.target.value)}>
                {actors.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="text-[13px] text-mist-200">{actors[0]?.name}</span>
          )}
        </div>
      </header>

      <div className="md:flex">
        <aside className="border-b border-navy-200 bg-white md:sticky md:top-[51px] md:flex md:h-[calc(100vh-51px)] md:w-56 md:shrink-0 md:flex-col md:border-r md:border-b-0">
          <nav className="flex gap-1 overflow-x-auto px-2 py-2 md:flex-col md:gap-0.5 md:overflow-y-auto md:py-4">
            {SECTIONS.filter((s) => canSee(role, s.id)).map((s, i, list) => {
              const startsGroup = s.group && s.group !== list[i - 1]?.group;
              return (
                <Fragment key={s.id}>
                  {startsGroup && (
                    <div className="hidden px-3 pt-4 pb-1 text-[10.5px] font-bold tracking-[.14em] text-[#5b6b82] uppercase md:block">{s.group}</div>
                  )}
                  <NavLink
                    to={withPhase(s.path, phase) + keepFilters(search)}
                    end={s.path === '/'}
                    className={({ isActive }) =>
                      `whitespace-nowrap rounded-r border-l-[3px] px-3 py-1.5 text-[13px] ${s.group ? 'md:ml-2' : ''} ${
                        isActive
                          ? 'border-gold bg-mist-100 font-bold text-navy-900'
                          : 'border-transparent text-navy-600 hover:bg-mist-100 hover:text-navy-900'
                      }`
                    }
                  >
                    {s.group && <span className="md:hidden">{s.group}: </span>}
                    {s.label}
                    {s.id === 'inbox' && unreadCount > 0 && (
                      <span className="num ml-2 rounded-full bg-gold px-1.5 py-px text-[11px] font-medium text-white" aria-label={`${unreadCount} unread`}>
                        {unreadCount}
                      </span>
                    )}
                  </NavLink>
                </Fragment>
              );
            })}
          </nav>
          <p className="mt-auto hidden border-t border-navy-200 px-4 py-3 text-[12px] leading-snug text-navy-600 md:block">
            <span className="font-semibold text-navy-800">{role}</span>
            <br />
            {ROLE_SUMMARY[role]}
          </p>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 md:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
