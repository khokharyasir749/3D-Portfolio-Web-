import React, { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { pairs, program } from './gl';

const COUNT = 260;
const LINE = /* glsl */ `
  layout(location = 0) in vec2 aAt; // which streak, which end of it
  uniform vec2 uLens;
  uniform float uGo, uFast;
  out vec4 vColor;
  void main() {
    vec3 h = fract(sin(aAt.x * vec3(12.9898, 78.233, 37.719) + 1.7) * 43758.5453);
    float turn = h.x * 6.28318, far = 0.42 + h.y * 1.5;
    float z = mod(h.z * 4.0 - uGo, 4.0) + 0.06;
    float fade = smoothstep(4.0, 2.4, z) * smoothstep(0.06, 0.4, z);
    z += aAt.y * (0.02 + uFast);
    vec3 tone = fract(aAt.x * 0.0769) < 0.07 ? vec3(1.0, 0.353, 0.212) : vec3(0.8, 0.86, 0.96);
    vColor = vec4(tone, 1.0) * fade * (1.0 - aAt.y * 0.9) * 0.62;
    gl_Position = vec4(vec2(cos(turn), sin(turn)) * far * uLens / z, 0.0, 1.0);
  }
`;
const INK = /* glsl */ `
  in vec4 vColor;
  out vec4 color;
  void main() { color = vColor; }
`;

/** Specks that rush past as the journey moves, drawn out into lines by the speed of the scroll. Still when the page is. */
export const Streaks: React.FC<{ p: MotionValue<number>; travel: number }> = ({ p, travel }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const gl = cv.getContext('webgl2', { antialias: true, alpha: true });
    if (!gl) return; // decoration only
    let at: ReturnType<typeof program>['at'];
    let [raf, fast, last, before] = [0, 0, p.get(), 0];
    let near = false;
    const init = () => {
      const made = program(gl, LINE, INK);
      at = made.at;
      gl.useProgram(made.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const ends = new Float32Array(COUNT * 4);
      for (let i = 0; i < COUNT; i++) ends.set([i, 0, i, 1], i * 4);
      pairs(gl, ends);
    };
    const draw = (now: number) => {
      raf = 0;
      if (!near || gl.isContextLost()) return;
      const dt = Math.min(0.05, before ? (now - before) / 1000 : 0.016);
      before = now;
      const v = p.get();
      const speed = (Math.abs(v - last) * travel) / 1000 / dt;
      last = v;
      fast += (Math.min(0.9, speed * 0.09) - fast) * (1 - Math.exp(-9 * dt));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at('uLens'), 2000 / cv.clientWidth, 2000 / cv.clientHeight); // the same 1000px perspective as the pictures
      gl.uniform1f(at('uGo'), (v * travel) / 1000);
      gl.uniform1f(at('uFast'), fast);
      gl.drawArrays(gl.LINES, 0, COUNT * 2);
      if (fast > 0.002) wake();
      else before = 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const lost = (e: Event) => e.preventDefault();
    const back = () => {
      init();
      wake();
    };
    init();
    // the drawing surface only takes up graphics memory while the section is around
    const size = () => {
      const dpr = near ? Math.min(window.devicePixelRatio, 1.5) : 0;
      cv.width = cv.clientWidth * dpr;
      cv.height = cv.clientHeight * dpr;
      gl.viewport(0, 0, cv.width, cv.height);
      cancelAnimationFrame(raf);
      draw(performance.now());
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      size();
    }, { rootMargin: '30% 0px' });
    io.observe(cv);
    const off = p.on('change', wake);
    cv.addEventListener('webglcontextlost', lost);
    cv.addEventListener('webglcontextrestored', back);
    return () => {
      off();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      cv.removeEventListener('webglcontextlost', lost);
      cv.removeEventListener('webglcontextrestored', back);
    };
  }, [p, travel]);
  return <canvas ref={ref} className="streaks" aria-hidden="true" />;
};
