import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

const ITEMS = [
  'EXECUTIVE SEARCH',
  'PERMANENT STAFFING',
  '48-HOUR SHORTLIST',
  '98.4% RETENTION',
  'CONTRACT PODS',
  'PAN-INDIA & GLOBAL',
  'SURAT HEADQUARTERS',
  '90-DAY WARRANTY',
];

// Kinetic scroll-velocity marquee with keyboard-accessible Pause/Play control (WCAG 2.2.2)
export default function VelocityMarquee() {
  const trackRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const posRef = useRef(0);
  const speedBoostRef = useRef(0);
  const dirRef = useRef(1);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPaused(true);
      pausedRef.current = true;
    }

    let lastY = window.scrollY || 0;
    const onScroll = () => {
      const y = window.scrollY || 0;
      const delta = y - lastY;
      lastY = y;
      if (Math.abs(delta) > 0.5) {
        dirRef.current = delta >= 0 ? 1 : -1;
        speedBoostRef.current = Math.min(8, Math.abs(delta) * 0.12);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId = null;
    const loop = () => {
      const track = trackRef.current;
      if (track && !pausedRef.current) {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          speedBoostRef.current *= 0.92;
          const speed = (0.75 + speedBoostRef.current) * dirRef.current;
          posRef.current -= speed;
          if (posRef.current <= -halfWidth) posRef.current += halfWidth;
          if (posRef.current > 0) posRef.current -= halfWidth;
          track.style.transform = `translate3d(${posRef.current.toFixed(2)}px, 0, 0)`;
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    if (!prefersReduced) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const repeated = [...ITEMS, ...ITEMS];

  return (
    <div className="relative bg-[#0f131b] text-white py-4 overflow-hidden border-y border-slate-800">
      <div className="flex items-center">
        <div className="flex-1 overflow-hidden">
          <div
            ref={trackRef}
            className="flex items-center whitespace-nowrap will-change-transform"
          >
            {repeated.map((label, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-6 px-6 text-xs sm:text-sm font-black tracking-[0.18em] uppercase"
              >
                <span className={idx % 2 === 0 ? 'text-white' : 'text-[#5b86f5]'}>
                  {label}
                </span>
                <span className="text-[#2057e6] text-base leading-none" aria-hidden="true">
                  +
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* Visible accessible pause/play control (WCAG 2.2.2) */}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play scrolling marquee' : 'Pause scrolling marquee'}
          className="shrink-0 mr-4 ml-2 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 transition-colors cursor-pointer"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
