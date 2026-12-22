import React, { useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import { all, mid, otherTools, tools, type OpenWork } from './content';
import { toBox } from './helixLayout';

const used = tools.map((name) => ({ name, works: all.filter((w) => w.stack.includes(name)) }));

/** Every tool next to the projects that use it. Scrolling walks through them; pointing or tapping picks one. */
export const Tools: React.FC<{ still: boolean; onOpen: OpenWork }> = ({ still, onOpen }) => {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (!still && v > 0 && v < 1) setOn(Math.min(used.length - 1, Math.floor(v * used.length)));
  });
  const { name, works } = used[on];
  return (
    <section ref={ref} className="tools mist" aria-labelledby="tools-title">
      <div className="tools-stage">
        <div>
          <h2 id="tools-title">Tools, and where I used them</h2>
          <ul className="tools-list">
            {used.map((t, i) => (
              <li key={t.name}>
                <button
                  aria-pressed={i === on}
                  onClick={() => setOn(i)}
                  onFocus={() => setOn(i)}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(i)}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
          <p>Also part of my kit: {otherTools.join(', ')}.</p>
        </div>
        <div className="tools-proof">
          <div className="tools-pile">
            {all.map((w) => {
              const n = works.indexOf(w);
              const shown = n >= 0 && n < 4;
              return (
                <button
                  key={w.id}
                  data-on={shown}
                  tabIndex={n === 0 ? 0 : -1}
                  aria-hidden={n !== 0}
                  aria-label={`Open ${w.name}`}
                  style={{ '--n': shown ? n : 3, zIndex: shown ? 9 - n : 0 } as React.CSSProperties}
                  onClick={(e) => onOpen(w, toBox(e.currentTarget))}
                >
                  <img src={mid(w.image)} alt="" loading="lazy" decoding="async" />
                </button>
              );
            })}
          </div>
          <p>
            <strong>{name}</strong> in {works.slice(0, 5).map((w) => w.name).join(', ')}
            {works.length > 5 && ` and ${works.length - 5} more`}
          </p>
        </div>
      </div>
    </section>
  );
};
