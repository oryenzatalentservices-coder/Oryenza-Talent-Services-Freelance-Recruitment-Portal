import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

export default function SheryScrollEffects() {
  const location = useLocation();
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [lenisInstance, setLenisInstance] = useState(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Initialize Lenis Smooth Scrolling synced with GSAP ScrollTrigger
    let lenis;
    let tickerFn;

    const updateProgress = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const current = window.scrollY || 0;
      const pct = total > 0 ? (current / total) * 100 : 0;

      const progressBar = document.getElementById('scroll-progress-bar');
      if (progressBar) {
        progressBar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
      }

      setShowScrollTop(current > 450);
    };

    try {
      if (!prefersReduced) {
        lenis = new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: 'vertical',
          smoothWheel: true,
          wheelMultiplier: 1.0,
          touchMultiplier: 1.4,
          // Never hijack mouse-wheel / touch scroll inside modals, drawers, or inner scrollable containers
          prevent: (node) => {
            if (!node || typeof node.closest !== 'function') return false;
            if (node.closest('[data-lenis-prevent], .fixed.inset-0, [role="dialog"]')) return true;
            let el = node;
            while (el && el !== document.body && el !== document.documentElement) {
              const style = window.getComputedStyle(el);
              if (
                (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
                el.scrollHeight > el.clientHeight + 2
              ) {
                return true;
              }
              el = el.parentElement;
            }
            return false;
          },
        });

        setLenisInstance(lenis);

        lenis.on('scroll', () => {
          ScrollTrigger.update();
          updateProgress();
        });

        tickerFn = (time) => {
          lenis.raf(time * 1000);
        };
        gsap.ticker.add(tickerFn);
        gsap.ticker.lagSmoothing(0);
      } else {
        window.addEventListener('scroll', updateProgress, { passive: true });
      }
    } catch (err) {
      console.warn('[Lenis Smooth Scroll Notice]:', err);
      window.addEventListener('scroll', updateProgress, { passive: true });
    }

    // Clean up any leftover custom cursor nodes from prior builds
    document.querySelectorAll('.mousefollower, #behindmouse').forEach((el) => el.remove());

    return () => {
      if (tickerFn) gsap.ticker.remove(tickerFn);
      if (lenis) lenis.destroy();
      window.removeEventListener('scroll', updateProgress);
    };
  }, []);

  // Refresh ScrollTrigger on route change
  useEffect(() => {
    const t = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 180);

    return () => clearTimeout(t);
  }, [location.pathname]);

  // 3. Shery Magnet Pull Physics
  useEffect(() => {
    const isTouch =
      typeof window !== 'undefined' &&
      (('ontouchstart' in window) ||
        (navigator.maxTouchPoints > 0) ||
        window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isTouch || prefersReduced) return;

    const timer = setTimeout(() => {
      const elements = document.querySelectorAll('.magnet-target');
      elements.forEach((elem) => {
        const onMouseMove = (dets) => {
          const bcr = elem.getBoundingClientRect();
          const zeroonex = gsap.utils.mapRange(0, bcr.width, 0, 1, dets.clientX - bcr.left);
          const zerooney = gsap.utils.mapRange(0, bcr.height, 0, 1, dets.clientY - bcr.top);

          gsap.to(elem, {
            x: (zeroonex - 0.5) * 20,
            y: (zerooney - 0.5) * 20,
            duration: 0.5,
            ease: 'power3.out',
          });
        };

        const onMouseLeave = () => {
          gsap.to(elem, {
            x: 0,
            y: 0,
            duration: 0.65,
            ease: 'elastic.out(1, 0.45)',
          });
        };

        elem.addEventListener('mousemove', onMouseMove);
        elem.addEventListener('mouseleave', onMouseLeave);

        elem._magnetCleanup = () => {
          elem.removeEventListener('mousemove', onMouseMove);
          elem.removeEventListener('mouseleave', onMouseLeave);
        };
      });
    }, 250);

    return () => {
      clearTimeout(timer);
      document.querySelectorAll('.magnet-target').forEach((el) => {
        if (el._magnetCleanup) el._magnetCleanup();
      });
    };
  }, [location.pathname]);

  const scrollToTop = () => {
    if (lenisInstance) {
      lenisInstance.scrollTo(0, { duration: 1.1 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <div
        id="scroll-progress-bar"
        aria-hidden="true"
        className="fixed top-0 left-0 h-[3px] z-[9999999] pointer-events-none transition-all duration-75"
        style={{
          background: 'linear-gradient(90deg, #2057e6 0%, #38bdf8 50%, #2057e6 100%)',
          boxShadow: '0 0 12px rgba(32, 87, 230, 0.7)',
        }}
      />

      <button
        onClick={scrollToTop}
        className={`magnet-target fixed bottom-6 right-6 z-40 p-3 rounded-full bg-[#2057e6] text-white shadow-xl shadow-blue-500/25 hover:bg-blue-700 transition-all duration-300 transform cursor-pointer ${
          showScrollTop
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-6 scale-90 pointer-events-none'
        }`}
        title="Scroll to Top"
        aria-label="Scroll to Top"
      >
        <ArrowUp className="w-5 h-5" />
      </button>
    </>
  );
}
