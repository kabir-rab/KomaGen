import { useEffect, useRef, useState } from 'react';
import Sheet from '../modals/Sheet.jsx';
import { SafetyInfo, DataInfo, AboutInfo } from '../modals/InfoPanels.jsx';
import { openSettings } from '../../features/settings.js';
import { toggleConsole } from '../../features/console.js';
import { LOG_EVENT } from '../../features/uiEvents.js';
import { state } from '../../features/state.js';

const PANELS = {
  safety: { title: 'Safety and privacy', Body: SafetyInfo },
  data: { title: 'Your images and data', Body: DataInfo },
  about: { title: 'About KomaGen', Body: AboutInfo },
};

/** Counts errors logged since the console was last opened. */
function useUnreadErrors() {
  const [count, setCount] = useState(0);
  const seen = useRef(new WeakSet());
  useEffect(() => {
    const update = () => {
      const consoleOpen = !document.getElementById('consoleDrawer')?.classList.contains('hidden');
      const errors = state.logs.filter((l) => l.level === 'error');
      if (consoleOpen) errors.forEach((l) => seen.current.add(l));
      setCount(errors.filter((l) => !seen.current.has(l)).length);
    };
    update();
    window.addEventListener(LOG_EVENT, update);
    return () => window.removeEventListener(LOG_EVENT, update);
  }, []);
  const markRead = () => {
    state.logs.forEach((l) => seen.current.add(l));
    setCount(0);
  };
  return [count, markRead];
}

const Badge = ({ count }) =>
  count > 0 && (
    <span aria-label={`${count} unread errors`} className="min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
      {count > 99 ? '99+' : count}
    </span>
  );

export default function SettingsMenu() {
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState(null);
  const [errors, markRead] = useUnreadErrors();
  const choose = (action) => () => { setMenu(false); action(); };

  const items = [
    ['API key and models', openSettings],
    ['Console', () => { markRead(); toggleConsole(); }, errors],
    ['Safety and privacy', () => setPanel('safety')],
    ['Your images and data', () => setPanel('data')],
    ['About', () => setPanel('about')],
  ];
  const active = panel && PANELS[panel];

  return (
    <div className="relative" onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>
      <button type="button" onClick={() => setMenu(!menu)} aria-label="Settings" aria-expanded={menu} title="Settings" className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <circle cx="12" cy="12" r="7" />
          <path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1m0-14.2L17 7M7 17l-2.1 2.1" />
        </svg>
      </button>
      <span className="absolute -top-1.5 -right-1.5 pointer-events-none"><Badge count={errors} /></span>

      {menu && (
        <>
          <div className="fixed inset-0 h-screen" onClick={() => setMenu(false)} />
          <div className="absolute right-0 top-10 w-56 rounded-xl bg-[#141418] border border-white/10 shadow-xl py-1">
            {items.map(([label, action, count]) => (
              <button key={label} type="button" onClick={choose(action)} className="w-full px-3 py-2.5 text-left text-sm text-zinc-200 hover:bg-white/10 flex items-center justify-between">
                {label}
                <Badge count={count} />
              </button>
            ))}
          </div>
        </>
      )}

      {active && (
        <Sheet title={active.title} onClose={() => setPanel(null)}>
          <active.Body />
        </Sheet>
      )}
    </div>
  );
}
