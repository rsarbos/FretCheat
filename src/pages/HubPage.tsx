import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Activity, ArrowRight, ChevronLeft, ChevronRight, FileMusic, Music, Waves } from 'lucide-react';
import { AppTopBar } from '../components/shared/AppTopBar';

const tools = [
  {
    to: '/fretsolo',
    name: 'FretSolo',
    eyebrow: 'Explore the neck',
    description: 'See scales, triads, and soloing concepts mapped across the fretboard.',
    Icon: Activity,
    tag: 'SOLOING CONCEPTS',
  },
  {
    to: '/fretsheet',
    name: 'FretSheet',
    eyebrow: 'Learn from songs',
    description: 'Turn a YouTube song into a visual triad and fretboard practice sheet.',
    Icon: FileMusic,
    tag: 'SONG TO SHEET',
  },
  {
    to: '/frettuner',
    name: 'FretTuner',
    eyebrow: 'Get in tune',
    description: 'Quickly tune your guitar with a responsive chromatic tuner.',
    Icon: Waves,
    tag: 'CHROMATIC TUNER',
  },
  {
    to: '/fretwalk',
    name: 'FretWalk',
    eyebrow: 'Coming soon',
    description: 'Build minimalist chord walks and discover smooth voice-leading.',
    Icon: Music,
    tag: 'CHORD WALK STUDIO',
    badge: 'Ready to Mount',
  },
];

export function HubPage() {
  const [activeIndex, setActiveIndex] = useState(0);

  const move = (direction: -1 | 1) => {
    setActiveIndex((current) => (current + direction + tools.length) % tools.length);
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#ECECE8] text-[#181A20]">
      <AppTopBar />
      <main className="mx-auto max-w-6xl px-5 pb-10 pt-10 md:px-8 md:pb-14 md:pt-14">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#4A7654]">
            FretCheat tools
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">
            Unfairly simple guitar tools.
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#666660] md:text-base">
            Pick a tool and get straight to playing.
          </p>
        </div>

        <section className="mt-5" aria-label="FretCheat tool carousel">
          <div
            className="relative mx-auto h-[450px] max-w-6xl sm:h-[480px]"
            style={{ perspective: '1500px', transformStyle: 'preserve-3d' }}
          >
            {tools.map(({ to, name, eyebrow, description, Icon, tag, badge }, index) => {
              const relative = (index - activeIndex + tools.length) % tools.length;
              const offset = relative === tools.length - 1 ? -1 : relative;
              const isActive = offset === 0;
              const farCard = Math.abs(offset) === 2;
              const scale = isActive ? 1 : farCard ? 0.68 : 0.84;

              return (
                <motion.article
                  key={to}
                  initial={false}
                  animate={{
                    x: `${offset * 53}%`,
                    z: -Math.abs(offset) * 145,
                    rotateY: -offset * 23,
                    scale,
                    opacity: farCard ? 0.72 : isActive ? 1 : 0.9,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 105,
                    damping: 22,
                    mass: 0.85,
                  }}
                  style={{
                    left: '50%',
                    top: '50%',
                    translateX: '-50%',
                    translateY: '-50%',
                    transformStyle: 'preserve-3d',
                    zIndex: isActive ? 30 : farCard ? 5 : 15,
                  }}
                  className={`absolute flex h-[390px] w-[min(78vw,370px)] flex-col justify-between rounded-[30px] bg-[#F7F1E4] p-5 shadow-[0_26px_65px_rgba(24,26,32,0.22)] sm:h-[410px] sm:p-6 ${
                    isActive
                      ? 'border-[7px] border-[#E6B93F] shadow-[0_30px_75px_rgba(100,72,16,0.3)]'
                      : 'border border-white/80'
                  }`}
                  aria-current={isActive ? 'true' : undefined}
                  aria-label={`${name}${isActive ? ', selected tool' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full border border-black/10 bg-white/70 px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-[#5F5B50]">
                      FC — 0{index + 1}
                    </span>
                    {badge && (
                      <span className="rounded-full bg-[#DDF8E4] px-3 py-1 text-[10px] font-bold text-[#24733A]">
                        {badge}
                      </span>
                    )}
                  </div>

                  <div className="relative flex flex-1 flex-col items-center justify-center">
                    <div className="absolute h-44 w-44 rounded-full border border-[#C7B98F]/40 bg-[radial-gradient(circle,#FFF8E8_0%,#E9DFCA_68%,transparent_69%)]" />
                    <div className="absolute h-32 w-32 rounded-full border border-dashed border-[#BDAA72]/60" />
                    <div className="relative grid h-24 w-24 place-items-center rounded-[28px] border border-[#CFC3A5] bg-[#FDF9EF] text-[#273128] shadow-[inset_0_2px_8px_rgba(70,58,33,0.08),0_8px_18px_rgba(70,58,33,0.12)]">
                      <Icon size={42} strokeWidth={1.6} />
                    </div>
                    <span className="relative mt-4 text-[10px] font-bold tracking-[0.2em] text-[#82754E]">
                      {tag}
                    </span>
                  </div>

                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#4A7654]">
                      {eyebrow}
                    </p>
                    <h2 className="text-3xl font-bold tracking-tight">{name}</h2>
                    <p className="mt-2 min-h-10 text-sm leading-relaxed text-[#666357]">
                      {description}
                    </p>
                    {isActive ? (
                      <Link
                        to={to}
                        className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#20241F] px-4 py-2 text-xs font-bold text-[#F7D66B] transition-colors hover:bg-[#343A32]"
                      >
                        Open tool
                        <ArrowRight size={14} />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        className="mt-4 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/65 px-4 py-2 text-xs font-bold text-[#424240] transition-colors hover:bg-white"
                        aria-label={`Select ${name}`}
                      >
                        Select
                      </button>
                    )}
                  </div>

                  {isActive && (
                    <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-[#C79A24] bg-[#E6B93F] px-4 py-1 text-[10px] font-extrabold tracking-[0.16em] text-[#35290D] shadow-md">
                      {name.toUpperCase()}
                    </span>
                  )}
                </motion.article>
              );
            })}
          </div>

          <div className="relative z-40 -mt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => move(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/80 px-5 py-2.5 text-xs font-bold text-[#424240] shadow-sm transition-colors hover:bg-white"
              aria-label="Previous tool"
            >
              <ChevronLeft size={16} />
              Prev
            </button>
            <span className="min-w-[58px] text-center font-mono-tabular text-xs font-bold text-[#77715F]" aria-live="polite">
              0{activeIndex + 1} / 0{tools.length}
            </span>
            <button
              type="button"
              onClick={() => move(1)}
              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/80 px-5 py-2.5 text-xs font-bold text-[#424240] shadow-sm transition-colors hover:bg-white"
              aria-label="Next tool"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
