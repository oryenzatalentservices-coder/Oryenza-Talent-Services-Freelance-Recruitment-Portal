import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Smooth scroll-triggered numeric count-up preserving prefix, decimals & suffix
export default function ScrollCounter({ value, className = '' }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }

    const match = String(value).match(/^([^\d]*)([\d.]+)(.*)$/);
    if (!match) {
      setDisplay(value);
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const target = parseFloat(numStr);
    const decimals = (numStr.split('.')[1] || '').length;
    const obj = { val: 0 };

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          val: target,
          duration: 1.45,
          ease: 'power3.out',
          onUpdate: () => {
            setDisplay(`${prefix}${obj.val.toFixed(decimals)}${suffix}`);
          },
          onComplete: () => setDisplay(value),
        });
      },
    });

    return () => st.kill();
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
