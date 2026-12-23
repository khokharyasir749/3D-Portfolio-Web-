import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent } from 'framer-motion';
import { Btn } from './Btn';
import { pageY as scrollY } from './progress';

export const navLinks = [
  ['Work', 'work'],
  ['Services', 'services'],
  ['Journey', 'journey'],
  ['About', 'about'],
];

export const Nav: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  const [here, setHere] = useState('');
  const [over, setOver] = useState('');
  const turn = useRef(0); // where the scroll last changed direction
  const down = useRef(false);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const last = scrollY.getPrevious() ?? 0;
    if (y === last) return;
    if (y > last !== down.current) {
      down.current = y > last;
      turn.current = last;
    }
    // a few pixels of travel first, so a trembling finger does not flicker the bar
    if (y < 80) setAway(false);
    else if (Math.abs(y - turn.current) > 12) {
      setAway(down.current);
      if (down.current) setOpen(false);
    }
  });

  useEffect(() => {
    // sections overlap while one slides over another: the later one is on top
    const ids = ['home', ...navLinks.map((l) => l[1]), 'contact'];
    const inView = new Set<string>();
    const seen = new IntersectionObserver(
      (es) => {
        es.forEach((e) => (e.isIntersecting ? inView.add(e.target.id) : inView.delete(e.target.id)));
        const top = ids.filter((id) => inView.has(id)).pop();
        if (top) setHere(top);
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) seen.observe(el);
    });
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  const lit = over || here;
  return (
    <motion.header layoutRoot className="nav" data-open={open} data-away={away && !open}>
      <a className="nav-name" href="#home" onClick={() => setOpen(false)}>
        Yasir Khokhar
      </a>
      <nav id="nav-links" aria-label="Main" onPointerLeave={() => setOver('')}>
        {navLinks.map(([label, id]) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={here === id ? 'location' : undefined}
            onClick={() => setOpen(false)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(id)}
          >
            {lit === id && (
              <motion.i layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />
            )}
            <span>{label}</span>
          </a>
        ))}
      </nav>
      <Btn kind="hot" className="nav-cta" href="#contact" onClick={() => setOpen(false)}>
        Get in touch
      </Btn>
      <button className="nav-menu" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
    </motion.header>
  );
};
