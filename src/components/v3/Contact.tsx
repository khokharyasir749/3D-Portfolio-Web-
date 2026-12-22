import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll } from 'framer-motion';
import { Btn } from './Btn';
import { links } from './content';
import { LiveLetters, useScrub } from './motion';
import { navLinks } from './Nav';

/** Rolling ground of points running to the horizon; the pointer lifts and lights it. */
const Terrain: React.FC<{ still: boolean }> = ({ still }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const cx = cv.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio, 1.25);
    let [w, h, raf, mx, my, on] = [0, 0, 0, -9999, -9999, false];
    const dot = (color: string) => {
      const d = document.createElement('canvas');
      d.width = d.height = 16;
      const c = d.getContext('2d')!;
      c.fillStyle = color;
      c.arc(8, 8, 8, 0, 6.283);
      c.fill();
      return d;
    };
    const [cold, warm] = [dot('#b9c8e6'), dot('#ff5a36')];
    const draw = (t: number) => {
      cx.clearRect(0, 0, w, h);
      const cols = w < 700 ? 48 : 100;
      for (let r = 0; r < 26; r++) {
        const depth = 1 + (r / 26) ** 1.45 * 4.4; // 1 at the front edge
        const k = 1 / depth;
        for (let c = 0; c < cols; c++) {
          const gx = (c / (cols - 1) - 0.5) * 4.4;
          const X = w / 2 + gx * w * 0.62 * k;
          if (X < -8 || X > w + 8) continue;
          const wave = Math.sin(gx * 2.4 + t * 0.0006) * 0.5 + Math.sin(depth * 2.1 - t * 0.0008 + gx) * 0.5;
          let Y = h * 0.1 + h * 0.86 * k - wave * h * 0.09 * k;
          const near = Math.max(0, 1 - Math.hypot(X - mx, (Y - my) * 1.6) / 190);
          Y -= near * near * 54 * k;
          const foot = Math.min(1, Math.max(0.16, (h - Y - 50) / 110)); // quiet behind the footer line
          cx.globalAlpha = Math.min(1, (0.1 + k * 0.85) * foot + near * 0.6);
          const s = 4.6 * k + 0.5 + near * 3;
          cx.drawImage(near > 0.28 ? warm : cold, X - s / 2, Y - s / 2, s, s);
        }
      }
    };
    const loop = (t: number) => {
      draw(t);
      raf = on && !still ? requestAnimationFrame(loop) : 0;
    };
    const ro = new ResizeObserver(() => {
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(0);
    });
    ro.observe(cv);
    const io = new IntersectionObserver(([x]) => {
      on = x.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);
    const move = (e: PointerEvent) => {
      if (!on || e.pointerType !== 'mouse') return;
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, [still]);
  return <canvas ref={ref} className="terrain" aria-hidden="true" />;
};

const Arrow = () => (
  <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M5 15 15 5M7 5h8v8" />
  </svg>
);

const rows = [
  ['WhatsApp', '+92 328 0790704', links.whatsapp],
  ['LinkedIn', 'yasirkhokhar', links.linkedin],
  ['GitHub', 'khokharyasir749', links.github],
];

export const Contact: React.FC<{ still: boolean }> = ({ still }) => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const clipPath = useScrub(p, [0, 0.7], ['inset(0% 4% 0% 4% round 56px)', 'inset(0% 0% 0% 0% round 0px)']);
  const y = useScrub(p, [0, 1], [-80, 0]);
  // a transform, not font-stretch: re-cutting the letters every frame made this section stutter
  const scaleX = useScrub(p, [0.2, 0.95], [0.72, 1]);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(links.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${links.email}`;
    }
  };
  return (
    <motion.section id="contact" ref={ref} className="contact" style={still ? undefined : { clipPath }}>
      <Terrain still={still} />
      <motion.div className="contact-in" style={still ? undefined : { y }}>
        <div className="contact-lead">
          <motion.h2 aria-label="Let’s build it" style={still ? undefined : { scaleX }}>
            <LiveLetters text="Let’s" />
            <LiveLetters text="build it" />
          </motion.h2>
          <p>Tell me what you are making. I reply within 24 hours.</p>
          <div className="contact-actions">
              <Btn kind="hot" href={`mailto:${links.email}`}>
                Write to me
              </Btn>
              <Btn kind="line" href={links.resume}>
                Request my resume
              </Btn>
          </div>
        </div>
        <ul className="contact-card">
          <li>
            <button onClick={copy}>
              <span>Email</span>
              <strong>{links.email}</strong>
              <em aria-live="polite">{copied ? 'Copied' : 'Copy'}</em>
            </button>
          </li>
          {rows.map(([name, value, href]) => (
            <li key={name}>
              <a href={href} target="_blank" rel="noreferrer">
                <span>{name}</span>
                <strong>{value}</strong>
                <em>
                  <Arrow />
                </em>
              </a>
            </li>
          ))}
        </ul>
      </motion.div>
      <footer>
        <p>
          Yasir Khokhar, Lahore, Pakistan
        </p>
        <nav aria-label="Footer">
          {navLinks.map(([label, id]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
          <a href="#home">Back to top</a>
        </nav>
      </footer>
    </motion.section>
  );
};
