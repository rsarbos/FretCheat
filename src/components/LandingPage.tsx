import React, { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Play,
  Lock,
  Repeat,
  Layers,
  Target,
  Music,
  Sliders,
  Sparkles,
  KeyRound,
  Plus,
  Minus,
  Volume2,
  AudioWaveform,
  GitCompareArrows,
  ArrowUpRight,
  Activity,
  Drum,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { midiToFreq, playGuitarPluck } from '../engine/audioSynth';
import { STRIPE_CONFIG } from '../config/billing';
import {
  ChromaticTunerStage,
  GUITAR_TUNINGS,
  TunerStringDef,
} from './ChromaticTunerModal';
import { FretCheatLogo } from './shared/FretCheatLogo';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  onStartPlaying: () => void;
  onOpenCheatSheet?: () => void;
  onOpenProUpgrade?: () => void;
  isPro?: boolean;
}

const PROBLEM_CARDS_TOP = [
  {
    Icon: Lock,
    quote: '"I\'ve been playing for years but still can\'t improvise cleanly past the 5th fret."',
    label: 'Stuck in one position',
  },
  {
    Icon: Repeat,
    quote: '"I know my pentatonic shapes, but I keep playing the same five licks over and over."',
    label: 'Pentatonic plateau',
  },
  {
    Icon: Layers,
    quote: '"YouTube theory videos are overwhelming. I just want a visual neck map I can play to."',
    label: 'Information overload',
  },
];

const PROBLEM_CARDS_BOTTOM = [
  {
    Icon: Target,
    quote: '"The chord tones make sense in my head, but I lose them the moment the harmony moves."',
    label: 'Theory vs. fingers',
  },
  {
    Icon: Music,
    quote: '"I can memorize other guitarists\' solos note-for-note, but I can\'t build my own lines."',
    label: 'Covers vs. creativity',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is the difference between Triad Pairs, Scales, and Arpeggios in the studio?',
    a: 'Triad concepts isolate compact 3-note shapes across adjacent strings—and Triad Pairs visually separate primary and secondary triads using circles vs. rounded squares. Scales and Arpeggios expand across the neck with color-coded Roots, Core chord tones, Extensions, and Chromatic passing tones.',
  },
  {
    q: 'How does local MP3 / WAV & favorite song stem separation work?',
    a: 'Everything runs locally inside your browser using the Web Audio API. Your uploaded song is decoded into chords, BPM, and Shuffle/Straight groove—and split in real time into 4 adjustable stems (Drums, Bass, Chords/Keys, and Vocals/Lead) so you can mute the lead or solo any layer, or convert the song into a clean synth backing track.',
  },
  {
    q: 'Can I sync YouTube backing tracks with the fretboard?',
    a: 'Yes. Open the right-hand Audio rail, select YouTube, and paste any link. You can use Tap-Tempo + Sync Bar 1 for automatic 12-bar looping, pin custom chords to exact timestamps, or enable Live Mic / Loopback FFT detection.',
  },
  {
    q: 'How do the numbered string sets (1–3, 2–4, 3–5, 4–6) help?',
    a: 'Instead of only practicing on the top 3 strings, isolating adjacent 3-string sets (from String 1 high e down to String 6 low E) exposes every blind spot on the neck and forces real voice-leading across octaves.',
  },
  {
    q: 'How does the Lick Generator show how a phrase is played?',
    a: 'Open Lick & Tip in the studio, click Generate New Lick to cycle through transposed 1-bar variations, and click Play on Fretboard. The modal docks into a sleek player bar while each note lights up sequentially directly on the guitar neck.',
  },
  {
    q: 'Does it work on laptops, tablets, and phones without installing anything?',
    a: 'Yes. FretCheat runs directly in any modern desktop or mobile browser with built-in Web Audio guitar and backing synthesis—no plugins, accounts, or downloads required.',
  },
];

// Interactive mini fretboard preview data (A7 Mixolydian Triad Pairs across frets 1–15)
const PREVIEW_DOTS: Array<{
  s: number;
  f: number;
  label: string;
  kind: 'root' | 'core' | 'ext';
  midi: number;
}> = [
  { s: 0, f: 5, label: 'A', kind: 'root', midi: 69 },
  { s: 0, f: 8, label: 'C', kind: 'ext', midi: 72 },
  { s: 0, f: 10, label: 'D', kind: 'ext', midi: 74 },
  { s: 0, f: 12, label: 'E', kind: 'core', midi: 76 },
  { s: 1, f: 5, label: 'E', kind: 'core', midi: 64 },
  { s: 1, f: 8, label: 'G', kind: 'ext', midi: 67 },
  { s: 1, f: 10, label: 'A', kind: 'root', midi: 69 },
  { s: 1, f: 14, label: 'C♯', kind: 'core', midi: 73 },
  { s: 2, f: 6, label: 'C♯', kind: 'core', midi: 61 },
  { s: 2, f: 7, label: 'D', kind: 'ext', midi: 62 },
  { s: 2, f: 9, label: 'E', kind: 'core', midi: 64 },
  { s: 2, f: 12, label: 'G', kind: 'ext', midi: 67 },
  { s: 3, f: 5, label: 'G', kind: 'ext', midi: 55 },
  { s: 3, f: 7, label: 'A', kind: 'root', midi: 57 },
  { s: 3, f: 11, label: 'C♯', kind: 'core', midi: 61 },
  { s: 3, f: 12, label: 'D', kind: 'ext', midi: 62 },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartPlaying,
  onOpenCheatSheet,
  onOpenProUpgrade,
  isPro = false,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [pluckedPreview, setPluckedPreview] = useState<string | null>(null);
  const [tunerFreq, setTunerFreq] = useState(110);
  const [tunerNote, setTunerNote] = useState('A');
  const [tunerCents, setTunerCents] = useState(0);
  const [tunerStrId, setTunerStrId] = useState<string | null>('s5');
  const [demoVideoError, setDemoVideoError] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const handlePreviewTunerString = (str: TunerStringDef) => {
    playGuitarPluck(str.midi, 1.1, 0.28);
    setTunerFreq(midiToFreq(str.midi));
    setTunerNote(str.label);
    setTunerCents(0);
    setTunerStrId(str.id);
  };

  useLayoutEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !rootRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      // 1. Ambient background orb gentle drift
      gsap.to('.ambient-orb-1', {
        x: 42,
        y: 26,
        scale: 1.06,
        duration: 9,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.ambient-orb-2', {
        x: -36,
        y: -28,
        scale: 1.08,
        duration: 11,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.ambient-orb-3', {
        x: 28,
        y: -22,
        duration: 13,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // 2. Hero Master Entrance Choreography
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      heroTl
        .from('.landing-header', {
          y: -18,
          opacity: 0,
          duration: 0.45,
          clearProps: 'transform,opacity',
        })
        .from(
          '.hero-eyebrow',
          {
            y: 16,
            opacity: 0,
            duration: 0.45,
            clearProps: 'transform,opacity',
          },
          '-=0.2'
        )
        .from(
          '.hero-line-1',
          {
            y: 34,
            opacity: 0,
            duration: 0.6,
            ease: 'power4.out',
            clearProps: 'transform,opacity',
          },
          '-=0.25'
        )
        .from(
          '.hero-line-2',
          {
            y: 34,
            scale: 0.94,
            opacity: 0,
            duration: 0.65,
            ease: 'back.out(1.45)',
            clearProps: 'transform,opacity',
          },
          '-=0.35'
        )
        .fromTo(
          '.hero-highlighter',
          { scaleX: 0, opacity: 0.2 },
          {
            scaleX: 1,
            opacity: 0.92,
            duration: 0.62,
            ease: 'power3.out',
            transformOrigin: 'left center',
          },
          '-=0.25'
        )
        .from(
          '.hero-sub',
          {
            y: 22,
            opacity: 0,
            duration: 0.5,
            clearProps: 'transform,opacity',
          },
          '-=0.35'
        )
        .from(
          '.hero-cta-group',
          {
            y: 20,
            scale: 0.95,
            opacity: 0,
            duration: 0.5,
            ease: 'back.out(1.5)',
            clearProps: 'transform,opacity',
          },
          '-=0.35'
        )
        .from(
          '.hero-preview-shell',
          {
            y: 52,
            opacity: 0,
            scale: 0.96,
            rotateX: 7,
            transformPerspective: 1400,
            transformOrigin: 'top center',
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          '-=0.25'
        )
        .from(
          '.preview-bar',
          {
            y: 14,
            scale: 0.9,
            opacity: 0,
            stagger: 0.03,
            duration: 0.32,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          },
          '-=0.45'
        )
        .from(
          '.preview-dot',
          {
            scale: 0,
            opacity: 0,
            stagger: { amount: 0.48, from: 'start' },
            duration: 0.36,
            ease: 'back.out(1.9)',
            transformOrigin: 'center center',
            clearProps: 'transform,opacity',
          },
          '-=0.35'
        );

      // 3. Problem Section Scroll Choreography
      gsap.from('.problem-header', {
        y: 32,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#problem',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.problem-card', {
        y: 44,
        scale: 0.95,
        opacity: 0,
        stagger: 0.09,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.problem-grid',
          start: 'top 84%',
          once: true,
        },
      });

      // 4. Features Header & Bento Grid Choreography
      gsap.from('.features-header', {
        y: 34,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#features',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.bento-row-1 .bento-card', {
        y: 48,
        scale: 0.96,
        opacity: 0,
        stagger: 0.14,
        duration: 0.72,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.bento-row-1',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.bento-chord-pill', {
        y: 16,
        scale: 0.88,
        opacity: 0,
        stagger: 0.055,
        duration: 0.42,
        ease: 'back.out(1.6)',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.bento-row-1',
          start: 'top 80%',
          once: true,
        },
      });

      // Triad Pair SVG shape drawing + node pop
      gsap.from('.bento-triad-poly', {
        strokeDashoffset: 220,
        opacity: 0,
        duration: 0.9,
        stagger: 0.18,
        ease: 'power2.out',
        clearProps: 'opacity',
        scrollTrigger: {
          trigger: '.bento-row-1',
          start: 'top 80%',
          once: true,
        },
      });

      gsap.from('.bento-triad-node', {
        scale: 0,
        opacity: 0,
        stagger: 0.07,
        duration: 0.45,
        ease: 'back.out(2)',
        transformOrigin: 'center center',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.bento-row-1',
          start: 'top 80%',
          once: true,
        },
      });

      gsap.from('.bento-row-2 .bento-card', {
        y: 48,
        scale: 0.96,
        opacity: 0,
        stagger: 0.14,
        duration: 0.72,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.bento-row-2',
          start: 'top 85%',
          once: true,
        },
      });

      gsap.from('.bento-string-tile', {
        x: -18,
        opacity: 0,
        stagger: 0.07,
        duration: 0.45,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.bento-row-2',
          start: 'top 82%',
          once: true,
        },
      });

      // Continuous Audio Chromagram Radar Sweep
      gsap.to('.chromagram-sweep', {
        rotation: 360,
        svgOrigin: '130 66',
        duration: 5.5,
        repeat: -1,
        ease: 'none',
      });

      gsap.to('.chromagram-pulse', {
        scale: 1.35,
        opacity: 0.65,
        duration: 1.4,
        stagger: 0.35,
        repeat: -1,
        yoyo: true,
        transformOrigin: 'center center',
        ease: 'sine.inOut',
      });

      gsap.from('.bento-mini-card', {
        y: 34,
        scale: 0.95,
        opacity: 0,
        stagger: 0.1,
        duration: 0.6,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.bento-row-3',
          start: 'top 86%',
          once: true,
        },
      });

      // 5b. Pricing Section Choreography
      gsap.from('.pricing-card', {
        y: 38,
        scale: 0.96,
        opacity: 0,
        stagger: 0.12,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#pricing',
          start: 'top 84%',
          once: true,
        },
      });

      // 6. FAQ Choreography
      gsap.from('.faq-header', {
        y: 30,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#faq',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.faq-item', {
        y: 26,
        opacity: 0,
        stagger: 0.07,
        duration: 0.52,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.faq-list',
          start: 'top 85%',
          once: true,
        },
      });

      // 7. Final CTA Showstopper Choreography
      const ctaTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.final-cta-section',
          start: 'top 84%',
          once: true,
        },
      });

      ctaTl
        .from('.final-cta-line-1', {
          y: 32,
          opacity: 0,
          duration: 0.6,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        })
        .from(
          '.final-cta-line-2',
          {
            y: 30,
            scale: 0.94,
            opacity: 0,
            duration: 0.62,
            ease: 'back.out(1.5)',
            clearProps: 'transform,opacity',
          },
          '-=0.35'
        )
        .fromTo(
          '.final-cta-highlighter',
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.6,
            ease: 'power3.out',
            transformOrigin: 'left center',
          },
          '-=0.25'
        )
        .from(
          '.final-cta-btn',
          {
            y: 22,
            scale: 0.92,
            opacity: 0,
            duration: 0.52,
            ease: 'back.out(1.7)',
            clearProps: 'transform,opacity',
          },
          '-=0.3'
        );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col relative text-[#181A20]">
      {/* Subtle monochrome ambient lighting matching the studio canvas */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
        <div className="ambient-orb-1 absolute -top-40 left-1/3 w-[620px] h-[620px] rounded-full bg-white/85 blur-3xl" />
        <div className="ambient-orb-2 absolute top-1/3 -right-24 w-[480px] h-[480px] rounded-full bg-[#D8D8D4]/70 blur-3xl" />
        <div className="ambient-orb-3 absolute bottom-0 left-10 w-[520px] h-[520px] rounded-full bg-[#DEDED9]/80 blur-3xl" />
      </div>

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="landing-header w-full border-b border-black/[0.08] bg-white/75 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Logo */}
          <a
            href="#hero"
            aria-label="FretCheat"
            className="inline-flex items-center shrink-0 hover:opacity-85 transition-opacity"
          >
            <FretCheatLogo size="md" />
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Landing Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525250]"
          >
            <a href="#problem" className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0">
              Problem
            </a>
            <a href="#features" className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#pricing" className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
            {onOpenCheatSheet && (
              <button
                type="button"
                onClick={onOpenCheatSheet}
                className="hover:text-[#C85A32] transition-colors whitespace-nowrap shrink-0 cursor-pointer font-semibold"
              >
                Cheat Sheet
              </button>
            )}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartPlaying}
              className="px-4 py-2 rounded-xl bg-[#181A20] text-white hover:bg-[#2C2F38] text-xs font-semibold transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              Start Playing
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. HERO SECTION */}
        <section id="hero" className="max-w-[1160px] mx-auto px-6 pt-14 md:pt-20 pb-20 text-center">
          <div className="max-w-4xl mx-auto">
            <p className="hero-eyebrow text-xs font-mono-tabular font-medium text-[#646462] mb-4">
              12 Musical Keys · 14 Soloing Concepts · Real-Time Chord Detection
            </p>

            <h1 className="text-[clamp(2.2rem,4.7vw,3.9rem)] font-bold tracking-tight leading-[1.06] text-balance">
              <span className="hero-line-1 block text-[#7A7A76] font-semibold">
                Stop Playing the Same Pentatonic Box.
              </span>
              <span className="hero-line-2 block mt-2 font-hand-script font-bold text-[clamp(2.85rem,6.4vw,5.1rem)] tracking-normal text-[#181A20] leading-[0.98]">
                <span className="relative inline-block px-2.5 -rotate-1">
                  <span
                    aria-hidden="true"
                    className="hero-highlighter absolute -inset-x-1.5 top-[18%] bottom-[6%] -z-10 rounded-[16px_8px_18px_10px] bg-[#2EFF66] -skew-x-6 shadow-[0_8px_28px_rgba(46,255,102,0.45)]"
                  />
                  <span className="relative z-10">See the Exact Chord Tones Over Any Track.</span>
                </span>
              </span>
            </h1>

            <p className="hero-sub mt-6 text-base md:text-lg text-[#525250] max-w-xl mx-auto leading-relaxed">
              Pick a key or drop a backing track. See triads, triad pairs, and arpeggios across the fretboard. Hit play.
            </p>

            <div className="hero-cta-group mt-7 flex flex-col items-center gap-3">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onStartPlaying}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#181A20] text-white hover:bg-[#2A2D37] text-sm font-semibold transition-all duration-200 cursor-pointer shadow-[0_14px_34px_rgba(24,26,32,0.22)] hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(46,255,102,0.22)] active:translate-y-0"
                >
                  <Play size={15} fill="currentColor" />
                  <span>Start Playing</span>
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('hero-demo')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl border border-black/15 bg-white/55 text-[#181A20] hover:bg-white text-sm font-semibold transition-all cursor-pointer"
                >
                  <Play size={15} />
                  <span>Watch 25s Demo</span>
                </button>
              </div>
              <span className="text-xs font-medium text-[#686864]">
                No account required · Opens the live studio instantly
              </span>
            </div>
          </div>

          <div id="hero-demo" className="mt-10 max-w-[860px] mx-auto">
            {demoVideoError ? (
              <div className="rounded-3xl border border-white/70 bg-[#151923] px-6 py-14 text-center text-[#E7EBF0] shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
                <div className="text-sm font-bold">25s Live Studio Demo — Drop /public/media/fretcheat-demo.mp4</div>
                <div className="mt-2 text-xs text-[#AAB2BE]">Real guitar over A7 Mixolydian Triad Pairs + 4-Stem Lead Mute</div>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-3xl border border-white/70 bg-[#151923] shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
                <video
                  className="block w-full aspect-video object-cover"
                  src="/media/fretcheat-demo.mp4"
                  poster="/media/fretcheat-demo-poster.jpg"
                  preload="metadata"
                  controls
                  onError={() => setDemoVideoError(true)}
                />
                <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
                  <span className="inline-flex rounded-full bg-black/72 px-4 py-2 text-xs font-bold text-white backdrop-blur">
                    Play with Sound · 0:25
                  </span>
                </div>
                <p className="px-4 py-3 text-center text-xs text-[#8F98A6] bg-[#151923]">
                  Real guitar over A7 Mixolydian Triad Pairs + 4-Stem Lead Mute
                </p>
              </div>
            )}
          </div>

          {/* Hero Browser-Frame Interactive App Preview */}
          <div className="hero-preview-shell mt-12 max-w-[1040px] mx-auto text-left bg-white/80 backdrop-blur-2xl rounded-3xl border border-white/95 shadow-[0_32px_90px_rgba(0,0,0,0.12)] overflow-hidden">
            {/* Browser Top Chrome */}
            <div className="px-4 py-2.5 bg-[#EAEAE5]/90 border-b border-black/[0.07] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C8C8C2]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C8C8C2]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C8C8C2]" />
                </div>
                <span className="ml-2 text-[11px] font-mono-tabular text-[#646462] bg-white/70 px-3 py-1 rounded-lg border border-black/[0.06]">
                  fretcheat.app/studio
                </span>
              </div>

              <button
                type="button"
                onClick={onStartPlaying}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181A20] text-white hover:bg-[#2C2F38] text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <span>Open Full Studio</span>
                <ArrowUpRight size={12} />
              </button>
            </div>

            {/* Embedded Interactive Studio Preview */}
            <div className="p-4 md:p-6 space-y-4 bg-white/45">
              {/* Mini 12-Bar Strip Preview */}
              <div className="grid grid-cols-6 md:grid-cols-12 gap-1.5">
                {['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'].map(
                  (chord, idx) => (
                    <div
                      key={idx}
                      className={`preview-bar rounded-lg px-2 py-1.5 text-center border text-xs font-bold tabular-nums transition-transform hover:-translate-y-0.5 ${
                        idx === 0
                          ? 'bg-[#181A20] text-white border-[#181A20]'
                          : 'bg-white/75 text-[#424240] border-black/[0.07]'
                      }`}
                    >
                      <div className="text-[9px] font-mono-tabular opacity-60">
                        {(idx + 1).toString().padStart(2, '0')}
                      </div>
                      {chord}
                    </div>
                  )
                )}
              </div>

              {/* Mini Interactive SVG Fretboard (clickable notes!) */}
              <div className="bg-[#EAEAE5] rounded-2xl p-4 border border-[#D4D4CE] overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-[#181A20]">A7</span>
                    <span className="text-xs text-[#525250]">
                      Mixolydian Triad Pairs (A Maj ● + G Maj ■)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-[#646462] flex items-center gap-1.5">
                    <Volume2 size={13} />
                    {pluckedPreview ? `Auditioned: ${pluckedPreview}` : 'Click any marker to hear pitch'}
                  </span>
                </div>

                <svg viewBox="0 0 920 175" className="w-full min-w-[680px] h-auto select-none">
                  {/* Nut & Frets 1..15 */}
                  <rect x={44} y={18} width={5} height={124} rx={2} fill="#181A20" />
                  {Array.from({ length: 15 }, (_, i) => {
                    const x = 44 + ((i + 1) / 15) * 856;
                    return (
                      <g key={i}>
                        <line x1={x} y1={18} x2={x} y2={142} stroke="#B8B8B0" strokeWidth={1.4} />
                        {[3, 5, 7, 9, 12, 15].includes(i + 1) && (
                          <text
                            x={x - 856 / 30}
                            y={162}
                            textAnchor="middle"
                            fontSize={10}
                            fontWeight={700}
                            fill="#525250"
                            fontFamily="var(--font-mono)"
                          >
                            {i + 1}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Strings 1..6 */}
                  {['1 e', '2 B', '3 G', '4 D', '5 A', '6 E'].map((lbl, idx) => {
                    const y = 26 + idx * 21.5;
                    return (
                      <g key={lbl}>
                        <text
                          x={8}
                          y={y + 4}
                          fontSize={10}
                          fontWeight={600}
                          fill="#525250"
                          fontFamily="var(--font-mono)"
                        >
                          {lbl}
                        </text>
                        <line
                          x1={44}
                          y1={y}
                          x2={900}
                          y2={y}
                          stroke="#686862"
                          strokeWidth={1 + idx * 0.35}
                          opacity={0.78}
                        />
                      </g>
                    );
                  })}

                  {/* Inlay Dots */}
                  {[3, 5, 7, 9, 15].map((f) => (
                    <circle
                      key={`dot-${f}`}
                      cx={44 + ((f - 0.5) / 15) * 856}
                      cy={80}
                      r={4.5}
                      fill="#B8B8B0"
                      opacity={0.55}
                    />
                  ))}

                  {/* Interactive Preview Markers */}
                  {PREVIEW_DOTS.map((d, idx) => {
                    const cx = 44 + ((d.f - 0.5) / 15) * 856;
                    const cy = 26 + d.s * 21.5;
                    const fill =
                      d.kind === 'root' ? '#DC2626' : d.kind === 'core' ? '#C26107' : '#0891B2';
                    return (
                      <g
                        key={idx}
                        className="preview-dot cursor-pointer"
                        onClick={(e) => {
                          playGuitarPluck(d.midi, 0.75, 0.24);
                          setPluckedPreview(`${d.label} (Fret ${d.f})`);
                          gsap.fromTo(
                            e.currentTarget,
                            { scale: 1.32 },
                            {
                              scale: 1,
                              duration: 0.4,
                              ease: 'elastic.out(1.2, 0.45)',
                              transformOrigin: 'center center',
                            }
                          );
                        }}
                      >
                        {d.kind === 'ext' ? (
                          <rect
                            x={cx - 11}
                            y={cy - 11}
                            width={22}
                            height={22}
                            rx={5}
                            fill={fill}
                            stroke="#FFFFFF"
                            strokeWidth={1.5}
                          />
                        ) : (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={d.kind === 'root' ? 12.5 : 11}
                            fill={fill}
                            stroke="#FFFFFF"
                            strokeWidth={1.5}
                          />
                        )}
                        <text
                          x={cx}
                          y={cy + 3.5}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize={9.5}
                          fontWeight={700}
                          fontFamily="var(--font-mono)"
                          pointerEvents="none"
                        >
                          {d.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Mini Bottom Studio Dock Mirror */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white/75 rounded-xl border border-black/[0.06] text-[11px] font-semibold text-[#424240]">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#EDEDEA] text-[#181A20]">Key: A</span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#181A20] text-white">
                    Mixolydian Pairs
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#EDEDEA] text-[#181A20] font-mono-tabular">
                    Strings 1–6
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onStartPlaying}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#181A20] text-white hover:bg-[#2C2F38] cursor-pointer"
                >
                  <Sparkles size={11} />
                  <span>Try Live Studio</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. PROBLEM SECTION ("Sound familiar?") */}
        <section id="problem" className="max-w-[1040px] mx-auto px-6 py-20 text-center">
          <div className="problem-header">
            <p className="text-xs font-mono-tabular font-semibold text-[#646462] uppercase tracking-wider mb-3">
              The Problem
            </p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#181A20] text-balance">
              Sound familiar?
            </h2>
            <p className="mt-3 text-sm md:text-base text-[#525250] max-w-md mx-auto">
              You&apos;ve watched YouTube lessons. You&apos;ve memorized CAGED shapes. You still hesitate over real changes.
            </p>
          </div>

          <div className="problem-grid">
            {/* Top Row: 3 Cards */}
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
              {PROBLEM_CARDS_TOP.map(({ Icon, quote, label }) => (
                <article
                  key={label}
                  className="problem-card bg-white/70 backdrop-blur-xl rounded-2xl p-6 border border-white/90 shadow-[0_10px_30px_rgba(0,0,0,0.05)] hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col items-center text-center"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EAEAE4] text-[#181A20] flex items-center justify-center mb-4">
                    <Icon size={18} />
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-[#181A20] flex-1">{quote}</p>
                  <span className="mt-4 text-xs text-[#646462] font-medium">{label}</span>
                </article>
              ))}
            </div>

            {/* Bottom Row: 2 Centered Cards */}
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[688px] mx-auto">
              {PROBLEM_CARDS_BOTTOM.map(({ Icon, quote, label }) => (
                <article
                  key={label}
                  className="problem-card bg-white/70 backdrop-blur-xl rounded-2xl p-6 border border-white/90 shadow-[0_10px_30px_rgba(0,0,0,0.05)] hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col items-center text-center"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EAEAE4] text-[#181A20] flex items-center justify-center mb-4">
                    <Icon size={18} />
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-[#181A20] flex-1">{quote}</p>
                  <span className="mt-4 text-xs text-[#646462] font-medium">{label}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. FEATURES BENTO GRID ("Everything you need. Nothing You Don't") */}
        <section id="features" className="max-w-[1080px] mx-auto px-6 py-20">
          <div className="features-header text-center max-w-2xl mx-auto">
            <p className="text-xs font-mono-tabular font-semibold text-[#646462] uppercase tracking-wider mb-3">
              What It Does
            </p>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-[#181A20] leading-[1.08] text-balance">
              <span className="block">Everything You Need.</span>
              <span className="block font-hand-script font-bold text-4xl md:text-6xl tracking-normal text-[#181A20] -rotate-1 mt-1">
                Nothing You Don&apos;t
              </span>
            </h2>
            <p className="mt-4 text-sm md:text-base text-[#525250] max-w-md mx-auto">
              A focused soloing and chord-tracking workspace—not another video library. Just interactive neck geometry over real music.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onStartPlaying}
                className="px-6 py-2.5 rounded-xl bg-[#181A20] text-white hover:bg-[#2C2F38] text-xs font-semibold transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
              >
                Start Playing
              </button>
            </div>
          </div>

          {/* Bento Row 1: Two Large Feature Cards */}
          <div className="bento-row-1 mt-12 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Card 1: Progressions & Chord Lock */}
            <article className="bento-card bg-white/72 backdrop-blur-xl rounded-3xl p-6 border border-white/90 shadow-[0_14px_40px_rgba(0,0,0,0.05)] hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#424240] mb-5">
                <GitCompareArrows size={14} />
                <span>Live Chord Progressions</span>
              </div>

              <div className="bg-[#ECECE7] rounded-2xl p-5 border border-black/[0.06] space-y-3 my-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {['12-Bar', 'Quick', 'Jazz', 'Detected'].map((m, i) => (
                    <span
                      key={m}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        i === 2 ? 'bg-[#181A20] text-white' : 'bg-white/80 text-[#525250]'
                      }`}
                    >
                      {m}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {[
                    { r: 'I7', c: 'A7' },
                    { r: 'IV7', c: 'D7' },
                    { r: '#IV°', c: 'D♯°7' },
                    { r: 'iim7', c: 'Bm7' },
                    { r: 'V7', c: 'E7' },
                    { r: 'I7', c: 'A7' },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className={`bento-chord-pill rounded-lg px-2 py-2 text-center border ${
                        i === 3
                          ? 'bg-[#181A20] text-white border-[#181A20]'
                          : 'bg-white/75 text-[#181A20] border-black/[0.06]'
                      }`}
                    >
                      <div className="text-[9px] font-mono-tabular opacity-65">{item.r}</div>
                      <div className="text-xs font-bold">{item.c}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-base font-bold text-[#181A20]">Practice changes in context</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                  Drill 12-bar blues, quick-change, jazz-blues, or auto-detected MP3 timelines. Lock any single chord when you want focused reps.
                </p>
              </div>
            </article>

            {/* Card 2: Triad Pairs & Soloing Lenses */}
            <article className="bento-card bg-white/72 backdrop-blur-xl rounded-3xl p-6 border border-white/90 shadow-[0_14px_40px_rgba(0,0,0,0.05)] hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#424240] mb-5">
                <Sparkles size={14} />
                <span>14 Dynamic Soloing Concepts</span>
              </div>

              <div className="bg-[#ECECE7] rounded-2xl p-5 border border-black/[0.06] my-2">
                <svg viewBox="0 0 380 116" className="w-full h-auto">
                  {[0, 1, 2, 3].map((s) => (
                    <line
                      key={s}
                      x1={16}
                      y1={20 + s * 24}
                      x2={364}
                      y2={20 + s * 24}
                      stroke="#989892"
                      strokeWidth={1.2 + s * 0.25}
                    />
                  ))}
                  {[1, 2, 3, 4, 5, 6].map((f) => (
                    <line
                      key={f}
                      x1={16 + f * 55}
                      y1={14}
                      x2={16 + f * 55}
                      y2={98}
                      stroke="#C6C6BE"
                      strokeWidth={1.2}
                    />
                  ))}
                  {/* Triad 1 polygon */}
                  <polygon
                    className="bento-triad-poly"
                    points="126,20 126,44 181,68"
                    fill="rgba(194,97,7,0.12)"
                    stroke="rgba(194,97,7,0.55)"
                    strokeDasharray="220"
                    strokeWidth={1.6}
                  />
                  {/* Triad 2 polygon */}
                  <polygon
                    className="bento-triad-poly"
                    points="236,20 291,44 236,68"
                    fill="rgba(8,145,178,0.12)"
                    stroke="rgba(8,145,178,0.55)"
                    strokeDasharray="220"
                    strokeWidth={1.6}
                  />
                  <circle className="bento-triad-node" cx={126} cy={20} r={10} fill="#DC2626" stroke="#fff" strokeWidth={1.5} />
                  <circle className="bento-triad-node" cx={126} cy={44} r={9.5} fill="#C26107" stroke="#fff" strokeWidth={1.5} />
                  <circle className="bento-triad-node" cx={181} cy={68} r={9.5} fill="#C26107" stroke="#fff" strokeWidth={1.5} />
                  <rect className="bento-triad-node" x={227} y={11} width={18} height={18} rx={4} fill="#0891B2" stroke="#fff" strokeWidth={1.5} />
                  <rect className="bento-triad-node" x={282} y={35} width={18} height={18} rx={4} fill="#0891B2" stroke="#fff" strokeWidth={1.5} />
                  <rect className="bento-triad-node" x={227} y={59} width={18} height={18} rx={4} fill="#0891B2" stroke="#fff" strokeWidth={1.5} />
                </svg>
              </div>

              <div className="mt-5">
                <h3 className="text-base font-bold text-[#181A20]">Every shape at your fingertips</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                  Separate Triad Pairs visually with circles vs. rounded squares and polygons, or switch to Bebop, Lydian Dominant, 7alt, and m7♭5 lines.
                </p>
              </div>
            </article>
          </div>

          {/* Bento Row 2: Two Large Cards (Numbered String Sets + Audio Chromagram Sync) */}
          <div className="bento-row-2 mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Card 3: Numbered String Sets */}
            <article className="bento-card bg-white/72 backdrop-blur-xl rounded-3xl p-6 border border-white/90 shadow-[0_14px_40px_rgba(0,0,0,0.05)] hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#424240] mb-5">
                <Layers size={14} />
                <span>Numbered String Sets</span>
              </div>

              <div className="bg-[#ECECE7] rounded-2xl p-5 border border-black/[0.06] grid grid-cols-2 gap-3 my-2">
                {[
                  { num: '1–3', desc: 'Top strings (e · B · G)', active: true },
                  { num: '2–4', desc: 'Upper-mid (B · G · D)', active: false },
                  { num: '3–5', desc: 'Lower-mid (G · D · A)', active: false },
                  { num: '4–6', desc: 'Bass strings (D · A · E)', active: false },
                ].map((s) => (
                  <div
                    key={s.num}
                    className={`bento-string-tile rounded-xl p-3 border ${
                      s.active
                        ? 'bg-[#181A20] text-white border-[#181A20]'
                        : 'bg-white/80 text-[#181A20] border-black/[0.06]'
                    }`}
                  >
                    <div className="text-xs font-mono-tabular font-bold">Strings {s.num}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        s.active ? 'text-[#C8C7C2]' : 'text-[#646462]'
                      }`}
                    >
                      {s.desc}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5">
                <h3 className="text-base font-bold text-[#181A20]">Top strings aren&apos;t enough</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                  Isolate strings 1–3, 2–4, 3–5, or 4–6 by number—or focus inside CAGED boxes 1–5 to eliminate blind spots across the neck.
                </p>
              </div>
            </article>

            {/* Card 4: Audio Chromagram + 4-Stem Song Transformer */}
            <article className="bento-card bg-white/72 backdrop-blur-xl rounded-3xl p-6 border border-white/90 shadow-[0_14px_40px_rgba(0,0,0,0.05)] hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#424240] mb-5">
                <AudioWaveform size={14} />
                <span>Songs, 4-Stem Mixer &amp; YouTube Sync</span>
              </div>

              <div className="bg-[#ECECE7] rounded-2xl p-4 border border-black/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3 items-center my-2">
                <svg viewBox="0 0 220 120" className="w-full max-w-[180px] mx-auto h-auto">
                  <circle cx={110} cy={60} r={48} fill="none" stroke="#C8C8C2" strokeWidth={1.2} />
                  <circle cx={110} cy={60} r={32} fill="none" stroke="#C8C8C2" strokeWidth={1.2} />
                  <circle cx={110} cy={60} r={16} fill="none" stroke="#C8C8C2" strokeWidth={1.2} />
                  <g className="chromagram-sweep">
                    <line x1={110} y1={60} x2={144} y2={26} stroke="#0891B2" strokeWidth={2.2} strokeLinecap="round" />
                    <circle cx={144} cy={26} r={4} fill="#0891B2" />
                  </g>
                  <circle cx={110} cy={60} r={4.5} fill="#181A20" />
                  <circle className="chromagram-pulse" cx={80} cy={42} r={4} fill="#C26107" />
                  <circle className="chromagram-pulse" cx={130} cy={84} r={4} fill="#DC2626" />
                </svg>

                <div className="space-y-2">
                  {[
                    { name: 'Drums', pct: 100, muted: false },
                    { name: 'Bass', pct: 100, muted: false },
                    { name: 'Chords / Keys', pct: 100, muted: false },
                    { name: 'Vocals / Lead', pct: 0, muted: true },
                  ].map((stem) => (
                    <div key={stem.name} className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-semibold">
                        <span className={stem.muted ? 'text-[#7A7A76] line-through' : 'text-[#181A20]'}>
                          {stem.name}
                        </span>
                        <span className="font-mono-tabular text-[#525250]">
                          {stem.muted ? 'Muted' : `${stem.pct}%`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2EFF66]"
                          style={{ width: `${stem.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-base font-bold text-[#181A20]">
                  Turn favorite songs into 4-stem backing tracks
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                  Upload any song to extract chords, BPM, and groove—then adjust Drums, Bass, Harmony, and Lead/Vocals stems live or switch to clean Synth backing.
                </p>
              </div>
            </article>
          </div>

          {/* Bento Row 3: Featured Interactive Chromatic Tuner + 4 Compact Capabilities */}
          <div className="bento-row-3 mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Featured Card: Chromatic Guitar Tuner */}
            <article className="bento-mini-card lg:col-span-5 bg-white/75 backdrop-blur-xl rounded-3xl p-5 border border-white/90 shadow-[0_14px_40px_rgba(0,0,0,0.06)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#424240] mb-3">
                <span className="inline-flex items-center gap-2">
                  <Activity size={14} className="text-[#181A20]" />
                  <span>Precision Chromatic Tuner</span>
                </span>
                <span className="text-[11px] font-mono-tabular text-[#646462]">Click pegs to hear</span>
              </div>

              <ChromaticTunerStage
                compact
                freqHz={tunerFreq}
                noteName={tunerNote}
                cents={tunerCents}
                activeStringId={tunerStrId}
                tuning={GUITAR_TUNINGS[0]}
                onSelectString={handlePreviewTunerString}
              />

              <div className="mt-4">
                <h3 className="text-base font-bold text-[#181A20]">
                  Zero-latency Chromatic Tuner built right in
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#525250]">
                  Track live microphone pitch with sub-cent accuracy or pluck D, A, E, G, B, and E around the headstock—supporting Standard, Drop D, E♭, and Open G.
                </p>
              </div>
            </article>

            {/* Right 2x2 Grid of Studio Capabilities */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <article className="bento-mini-card bg-white/72 backdrop-blur-xl rounded-2xl p-6 border border-white/90 shadow-[0_10px_28px_rgba(0,0,0,0.04)] hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#EAEAE4] text-[#181A20] flex items-center justify-center mb-4">
                    <Sliders size={17} />
                  </div>
                  <h3 className="text-sm font-bold text-[#181A20]">Built-in Synth Band &amp; Stems</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                    Warm electric organ, walking bass, and brush drums from 60–160 BPM in Shuffle or Straight feel with adjustable band stem volumes.
                  </p>
                </div>
              </article>

              <article className="bento-mini-card bg-white/72 backdrop-blur-xl rounded-2xl p-6 border border-white/90 shadow-[0_10px_28px_rgba(0,0,0,0.04)] hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#EAEAE4] text-[#181A20] flex items-center justify-center mb-4">
                    <Drum size={17} />
                  </div>
                  <h3 className="text-sm font-bold text-[#181A20]">Adjustable Audio Stems</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                    Solo drums or bass, mute center lead vocals &amp; guitar in one click, and slow down any uploaded track to 0.75× or 0.9× without losing groove.
                  </p>
                </div>
              </article>

              <article className="bento-mini-card bg-white/72 backdrop-blur-xl rounded-2xl p-6 border border-white/90 shadow-[0_10px_28px_rgba(0,0,0,0.04)] hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#EAEAE4] text-[#181A20] flex items-center justify-center mb-4">
                    <Sparkles size={17} />
                  </div>
                  <h3 className="text-sm font-bold text-[#181A20]">Lick Generator &amp; Neck Path</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                    Generate transposed 1-bar tab licks, isolate notes cleanly on the fretboard, and watch every step pulse in neon green as it plays.
                  </p>
                </div>
              </article>

              <article className="bento-mini-card bg-white/72 backdrop-blur-xl rounded-2xl p-6 border border-white/90 shadow-[0_10px_28px_rgba(0,0,0,0.04)] hover:-translate-y-1 transition-transform duration-300 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#EAEAE4] text-[#181A20] flex items-center justify-center mb-4">
                    <KeyRound size={17} />
                  </div>
                  <h3 className="text-sm font-bold text-[#181A20]">All 12 Musical Keys</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#525250]">
                    Instant transposition across all 12 keys, 0–15 or 0–22 frets, CAGED boxes 1–5, and Note Name or Chord Degree labels.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 4b. PRICING ("Less than a pack of strings") */}
        <section id="pricing" className="max-w-[960px] mx-auto px-6 py-20">
          <div className="text-center max-w-xl mx-auto">
            <p className="text-xs font-mono-tabular font-semibold text-[#646462] uppercase tracking-wider mb-3">
              Simple Pricing
            </p>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-[#181A20] leading-[1.08] text-balance">
              <span className="block">Less Than a Pack of Strings.</span>
              <span className="block font-hand-script font-bold text-4xl md:text-6xl tracking-normal text-[#181A20] -rotate-1 mt-1">
                Play Anytime.
              </span>
            </h2>
            <p className="mt-4 text-sm text-[#525250]">
              Start jamming free inside the studio—upgrade only when you want full song uploads, 12/24-bar stem compaction, and advanced jazz-blues lenses.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {/* Free Starter Tier */}
            <article className="pricing-card bg-white/75 backdrop-blur-xl rounded-3xl p-7 border border-white/90 shadow-[0_12px_36px_rgba(0,0,0,0.05)] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#181A20]">Starter Studio</span>
                  <span className="text-[11px] font-mono-tabular font-semibold px-2.5 py-1 rounded-full bg-[#EDEDEA] text-[#525250]">
                    No card required
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold font-mono-tabular text-[#181A20]">$0</span>
                  <span className="text-xs text-[#646462]">forever</span>
                </div>
                <p className="mt-2 text-xs text-[#525250]">
                  Everything needed to lock in triad pairs and jam over 12-bar progressions right now.
                </p>

                <ul className="mt-6 space-y-2.5 text-xs text-[#424240]">
                  {[
                    'Interactive 15 & 22-fret fretboard + guitar audio pluck',
                    '5 essential keys (A, E, G, C, D) & 6 core soloing concepts',
                    'Built-in 12-bar Synth Band + Chromatic Guitar Tuner',
                    'Test Free Sample WAV with 4-stem mixer & 12-bar compaction',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check size={14} className="text-[#181A20] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={onStartPlaying}
                className="mt-7 w-full py-3 rounded-2xl bg-[#EDEDEA] hover:bg-[#E2E2DC] text-[#181A20] text-xs font-bold transition-colors cursor-pointer"
              >
                Start Playing Free
              </button>
            </article>

            {/* Pro No-Brainer Tier */}
            <article className="pricing-card bg-[#14161B] text-white rounded-3xl p-7 border border-[#2EFF66]/40 shadow-[0_24px_70px_rgba(20,22,27,0.22)] flex flex-col justify-between relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-[#2EFF66]/15 blur-3xl"
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">FretCheat Pro</span>
                  <span className="text-[10px] font-mono-tabular font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#2EFF66] text-[#181A20]">
                    Founding Price
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-4xl font-bold font-mono-tabular text-[#2EFF66]">
                    {STRIPE_CONFIG.monthlyPriceLabel}
                  </span>
                  <span className="text-xs text-[#A4A8A4]">
                    {STRIPE_CONFIG.monthlyCadence} · or {STRIPE_CONFIG.annualPriceLabel}
                    {STRIPE_CONFIG.annualCadence}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#B8BCB8]">
                  Drop any real song, strip the lead guitar/vocals, compact the groove, and master the whole neck.
                </p>

                <ul className="mt-6 space-y-2.5 text-xs text-[#E8EAE6]">
                  {[
                    'Upload any MP3 / WAV / OGG → 4-Stem Audio Mixer',
                    'Harmonic Compaction into clean 8, 12, 16, or 24-Bar Synth Stems',
                    'All 14 Soloing Lenses (Bebop, 7alt, Lydian ♯11, Rootless 9ths)',
                    'All 12 Musical Keys + Unlimited Lick Variations, Loop & 0.5× Speed',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check size={14} className="text-[#2EFF66] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {isPro ? (
                <button
                  type="button"
                  onClick={onStartPlaying}
                  className="relative mt-7 w-full py-3 rounded-2xl bg-[#2EFF66] text-[#181A20] text-xs font-bold transition-all cursor-pointer"
                >
                  Pro Unlocked — Open Studio
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenProUpgrade ?? onStartPlaying}
                  className="relative mt-7 w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#2EFF66] text-[#181A20] hover:brightness-95 text-xs font-bold shadow-[0_8px_24px_rgba(46,255,102,0.35)] transition-all cursor-pointer"
                >
                  <span>Go Pro — {STRIPE_CONFIG.monthlyPriceLabel}/mo</span>
                  <ArrowUpRight size={14} />
                </button>
              )}
            </article>
          </div>
        </section>

        {/* 5. FAQ ACCORDION */}
        <section id="faq" className="max-w-[880px] mx-auto px-6 py-20">
          <div className="faq-header text-center max-w-xl mx-auto">
            <p className="text-xs font-mono-tabular font-semibold text-[#646462] uppercase tracking-wider mb-3">
              FAQ
            </p>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-[#181A20] leading-[1.08] text-balance">
              <span className="block">Have Questions?</span>
              <span className="block font-hand-script font-bold text-4xl md:text-6xl tracking-normal text-[#181A20] -rotate-1 mt-1">
                We&apos;ve Got Answers.
              </span>
            </h2>
            <p className="mt-4 text-sm text-[#525250]">
              Everything you need to know before launching the studio. Questions? Write us at{' '}
              <a
                href="mailto:hello@fretcheat.app"
                className="font-semibold text-[#181A20] underline underline-offset-4"
              >
                hello@fretcheat.app
              </a>
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onStartPlaying}
                className="px-6 py-2.5 rounded-xl bg-[#181A20] text-white hover:bg-[#2C2F38] text-xs font-semibold transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
              >
                Start Playing
              </button>
            </div>
          </div>

          <div className="faq-list mt-10 max-w-2xl mx-auto space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="faq-item bg-white/75 backdrop-blur-xl rounded-2xl border border-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.04)] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/60 transition-colors"
                  >
                    <span className="text-xs md:text-sm font-semibold text-[#181A20]">{item.q}</span>
                    <span className="shrink-0 text-[#525250]">
                      {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-xs md:text-sm leading-relaxed text-[#525250] border-t border-black/[0.05] pt-3">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. FINAL CTA */}
        <section className="final-cta-section max-w-[900px] mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-[#181A20] leading-[1.1] text-balance">
            <span className="final-cta-line-1 block">Stop Guessing Confusing Concepts.</span>
            <span className="final-cta-line-2 block font-hand-script font-bold text-4xl md:text-6xl tracking-normal text-[#181A20] -rotate-1 mt-2">
              <span className="relative inline-block px-2">
                <span
                  aria-hidden="true"
                  className="final-cta-highlighter absolute inset-x-0 bottom-[6%] h-[28%] -z-10 rounded-full bg-[#2EFF66]/85 -skew-x-6"
                />
                <span className="relative z-10">Start Playing Like the Pros</span>
              </span>
            </span>
          </h2>
          <div className="final-cta-btn mt-8">
            <button
              type="button"
              onClick={onStartPlaying}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#181A20] text-white hover:bg-[#2C2F38] text-sm font-semibold transition-all cursor-pointer shadow-[0_14px_34px_rgba(24,26,32,0.2)] hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(46,255,102,0.22)] active:translate-y-0"
            >
              <Play size={15} fill="currentColor" />
              <span>Start Playing</span>
            </button>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer
        id="contact"
        className="border-t border-black/[0.08] bg-white/60 backdrop-blur-lg py-7 px-6"
      >
        <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-6 text-xs text-[#646462]">
          <a
            href="#hero"
            aria-label="FretCheat"
            className="inline-flex items-center shrink-0 hover:opacity-85 transition-opacity"
          >
            <FretCheatLogo size="sm" />
          </a>

          <div className="flex flex-wrap items-center gap-6">
            <a href="#problem" className="hover:text-[#181A20] transition-colors">
              Problem
            </a>
            <a href="#features" className="hover:text-[#181A20] transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-[#181A20] transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#181A20] transition-colors">
              FAQ
            </a>
            {onOpenCheatSheet && (
              <button
                type="button"
                onClick={onOpenCheatSheet}
                className="hover:text-[#C85A32] transition-colors cursor-pointer font-semibold"
              >
                Cheat Sheet
              </button>
            )}
            <a
              href="mailto:hello@fretcheat.app"
              className="hover:text-[#181A20] transition-colors font-medium text-[#181A20]"
            >
              hello@fretcheat.app
            </a>
          </div>

          <span className="font-mono-tabular">Copyright © 2026 FretCheat</span>
        </div>
      </footer>
    </div>
  );
};
