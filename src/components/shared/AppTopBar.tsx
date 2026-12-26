import { useState } from 'react';
import { Activity } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ChromaticTunerModal } from '../ChromaticTunerModal';
import { FretCheatLogo } from './FretCheatLogo';

const tools = [
  { to: '/fretsolo', label: 'FretSolo' },
  { to: '/fretsheet', label: 'FretSheet' },
  { to: '/fretwalk', label: 'FretWalk' },
];

export function AppTopBar() {
  const [tunerOpen, setTunerOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
        <NavLink to="/" aria-label="FretCheat home">
          <FretCheatLogo size="md" />
        </NavLink>
        <nav className="flex items-center gap-1 text-xs font-semibold text-[#5A5A57] sm:gap-2 sm:text-sm" aria-label="FretCheat tools">
          {tools.map((tool) => (
            <NavLink
              key={tool.to}
              to={tool.to}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-2 py-2 transition-colors sm:px-3 ${
                  isActive ? 'bg-[#181A20] text-[#2EFF66]' : 'hover:bg-[#EDEDEA] hover:text-[#181A20]'
                }`
              }
            >
              {tool.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setTunerOpen(true)}
            className="ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2EFF66]/35 bg-[#181A20] px-3 py-2 text-xs font-bold text-[#2EFF66] shadow-[0_0_18px_rgba(46,255,102,0.24)] transition-all hover:border-[#2EFF66]/65 hover:shadow-[0_0_24px_rgba(46,255,102,0.38)] sm:ml-2 sm:gap-2 sm:px-4 sm:text-sm"
            aria-haspopup="dialog"
          >
            <Activity size={15} className="drop-shadow-[0_0_5px_rgba(46,255,102,0.8)]" />
            Tuner
          </button>
        </nav>
      </div>
      <ChromaticTunerModal isOpen={tunerOpen} onClose={() => setTunerOpen(false)} />
    </header>
  );
}
