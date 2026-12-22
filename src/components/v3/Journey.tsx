import React, { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { journey } from './content';

/** Distance between two years, in px of depth. */
const GAP = 3000;
const LEAD = 500;
const TRAVEL = GAP * (journey.length - 1) + LEAD;
const PLACES = [
  { x: 40, y: -25, z: 800 },
  { x: -46, y: -27, z: 1250 },
  { x: 48, y: 22, z: 1750 },
  { x: -50, y: 8, z: 2200 },
];

const Plane: React.FC<{ p: MotionValue<number>; at: number; x?: number; y?: number; className: string; children: React.ReactNode }> = ({
  p,
  at,
  x = 0,
  y = 0,
  className,
  children,
}) => {
  const depth = useTransform(p, (v) => at - v * TRAVEL);
  const tf = useTransform(depth, (d) => `translate(-50%, -50%) translate3d(${x}vw, ${y}svh, ${-d}px)`);
  const opacity = useTransform(depth, (d) => {
    const far = Math.min(1, Math.max(0, (3300 - d) / 1500));
    const near = Math.min(1, Math.max(0, (d + 760) / 480));
    return far * near;
  });
  const visibility = useTransform(opacity, (o) => (o < 0.01 ? 'hidden' : 'visible'));
  return (
    <motion.div className={className} style={{ transform: tf, opacity, visibility }}>
      {children}
    </motion.div>
  );
};

const Tunnel: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [active, setActive] = useState(0);
  useMotionValueEvent(p, 'change', (v) =>
    setActive(Math.min(journey.length - 1, Math.max(0, Math.round((v * TRAVEL - LEAD * 0.4) / GAP)))),
  );
  return (
    <div ref={ref} className="tunnel">
      <div className="tunnel-stage">
        <div className="tunnel-space" aria-hidden="true">
          {journey.map((j, i) => (
            <React.Fragment key={j.year}>
              <Plane p={p} at={i * GAP + LEAD} className="tunnel-year">
                {j.year}
              </Plane>
              {j.shots.map((src, k) => (
                <Plane key={src} p={p} at={i * GAP + PLACES[k].z - (i === journey.length - 1 ? 300 : 0)} x={PLACES[k].x} y={PLACES[k].y} className="tunnel-shot">
                  <img src={src} alt="" loading="lazy" decoding="async" />
                </Plane>
              ))}
            </React.Fragment>
          ))}
        </div>
        <div className="tunnel-text">
          {journey.map((j, i) => (
            <article key={j.year} data-on={i === active}>
              <h3>{j.title}</h3>
              <p>{j.text}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export const Journey: React.FC<{ still: boolean }> = ({ still }) => (
  <section id="journey" className="journey">
    <h2 className="sr-only">Journey</h2>
    {still ? (
      <div className="band journey-list">
        {journey.map((j) => (
          <article key={j.year}>
            <b>{j.year}</b>
            <div>
              <h3>{j.title}</h3>
              <p>{j.text}</p>
            </div>
          </article>
        ))}
      </div>
    ) : (
      <Tunnel />
    )}
  </section>
);
