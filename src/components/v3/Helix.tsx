import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import type { MotionValue } from 'framer-motion';
import * as THREE from 'three';
import { featured } from './content';
import { FOV, helixLayout, RADIUS, WIDTH } from './helixLayout';

const STEP = 1.26; // radians between neighbours
const DROP = 1.95; // vertical distance between neighbours

const vertexShader = /* glsl */ `
  uniform float uHover, uSpeed;
  uniform vec2 uPoint;
  varying vec2 vUv;
  varying float vDist;
  void main() {
    vUv = uv;
    vec3 p = position;
    float d = distance(uv, uPoint);
    p += normalize(vec3(position.x, 0.0, position.z)) * exp(-d * d * 7.0) * uHover * 0.32;
    p.y += sin(uv.x * 3.14159) * uSpeed * 0.35;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHover, uSpeed, uTime, uNear, uFar, uRatio;
  uniform vec2 uPoint;
  varying vec2 vUv;
  varying float vDist;
  void main() {
    vec2 away = (vUv - uPoint) * vec2(uRatio, 1.0);
    float d = length(away);
    float wave = sin(d * 34.0 - uTime * 5.0) * exp(-d * 5.0) * uHover;
    vec2 uv = vUv - normalize(away + 0.0001) * wave * 0.006;
    float split = uSpeed * 0.012 + wave * 0.003;
    vec3 c = vec3(
      texture2D(uMap, uv + vec2(split, 0.0)).r,
      texture2D(uMap, uv).g,
      texture2D(uMap, uv - vec2(split, 0.0)).b
    );
    c += wave * 0.05;
    if (!gl_FrontFacing) c *= 0.3;
    gl_FragColor = vec4(c, 1.0 - smoothstep(uNear, uFar, vDist));
    #include <colorspace_fragment>
  }
`;

/** A plane wrapped around the helix axis, so every board is truly curved. */
function curvedBoard(ratio: number) {
  const g = new THREE.PlaneGeometry(WIDTH, WIDTH / ratio, 40, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) / RADIUS;
    pos.setX(i, Math.sin(a) * RADIUS);
    pos.setZ(i, Math.cos(a) * RADIUS);
  }
  g.computeBoundingSphere();
  return g;
}

interface SceneProps {
  progress: MotionValue<number>;
  onOpen: (i: number) => void;
}

const Boards: React.FC<SceneProps & { speed: React.MutableRefObject<number>; distance: number }> = ({
  progress,
  onOpen,
  speed,
  distance,
}) => {
  const textures = useTexture(featured.map((w) => w.image));
  const { gl, scene, camera } = useThree();
  const hovered = useRef(-1);
  const geometries = useMemo(() => featured.map((w) => curvedBoard(w.ratio)), []);
  const materials = useMemo(
    () =>
      featured.map(
        (w, i) =>
          new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            transparent: true,
            side: THREE.DoubleSide,
            uniforms: {
              uMap: { value: textures[i] },
              uRatio: { value: w.ratio },
              uPoint: { value: new THREE.Vector2(0.5, 0.5) },
              uHover: { value: 0 },
              uSpeed: { value: 0 },
              uTime: { value: 0 },
              uNear: { value: 0 },
              uFar: { value: 1 },
            },
          }),
      ),
    [textures],
  );

  useEffect(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
    });
    // hand the pictures to the graphics card one at a time, ahead of the first frame
    let i = 0;
    let id = 0;
    const next = () => {
      if (i < textures.length) gl.initTexture(textures[i++]);
      else gl.compile(scene, camera);
      if (i <= textures.length && !done) id = window.setTimeout(next, 90);
      if (i === textures.length) done = true;
    };
    let done = false;
    id = window.setTimeout(next, 90);
    return () => clearTimeout(id);
  }, [textures, gl, scene, camera]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  const setHover = (i: number) => {
    hovered.current = i;
    document.body.style.cursor = i < 0 ? '' : 'pointer';
    if (i < 0) delete document.body.dataset.cursor;
    else document.body.dataset.cursor = 'Open';
  };
  useEffect(() => () => setHover(-1), []);

  useFrame(({ clock }, dt) => {
    const front = Math.round(progress.get());
    if (hovered.current >= 0 && hovered.current !== front) setHover(-1);
    materials.forEach((m, i) => {
      const u = m.uniforms;
      u.uHover.value = THREE.MathUtils.damp(u.uHover.value, hovered.current === i ? 1 : 0, 5, dt);
      u.uSpeed.value = speed.current;
      u.uTime.value = clock.elapsedTime;
      u.uNear.value = distance + 0.5;
      u.uFar.value = distance + RADIUS * 1.7;
    });
  });

  return (
    <>
      {featured.map((w, i) => (
        <mesh
          key={w.id}
          geometry={geometries[i]}
          material={materials[i]}
          position={[0, -i * DROP, 0]}
          rotation={[0, i * STEP, 0]}
          onClick={(e) => {
            e.stopPropagation();
            if (Math.round(progress.get()) === i) onOpen(i);
          }}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (Math.round(progress.get()) !== i) return;
            if (e.uv) (materials[i].uniforms.uPoint.value as THREE.Vector2).lerp(e.uv, 0.35);
            if (hovered.current !== i) setHover(i);
          }}
          onPointerOut={() => setHover(-1)}
        />
      ))}
    </>
  );
};

const Rig: React.FC<SceneProps> = (props) => {
  const tilt = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const { size, camera } = useThree();
  const last = useRef(props.progress.get());
  const lean = useRef(0);

  const { wide, distance, x, y } = helixLayout(size.width / size.height);

  useEffect(() => {
    camera.position.set(0, 0, RADIUS + distance);
  }, [camera, distance]);

  useFrame(({ pointer }, dt) => {
    if (!tilt.current || !spin.current) return;
    const p = props.progress.get();
    const speed = (p - last.current) / Math.max(dt, 0.001);
    last.current = p;
    lean.current = THREE.MathUtils.damp(lean.current, THREE.MathUtils.clamp(speed * 0.07, -0.2, 0.2), 5, dt);

    spin.current.rotation.y = -p * STEP;
    spin.current.position.y = p * DROP;
    tilt.current.rotation.z = (wide ? 0.07 : 0.05) + lean.current;
    tilt.current.rotation.x = THREE.MathUtils.damp(tilt.current.rotation.x, -pointer.y * 0.04, 4, dt);
    tilt.current.rotation.y = THREE.MathUtils.damp(tilt.current.rotation.y, pointer.x * 0.06, 4, dt);
  });

  return (
    <group position={[x, y, 0]}>
      <group ref={tilt}>
        <group ref={spin}>
          <Boards {...props} speed={lean} distance={distance} />
        </group>
      </group>
    </group>
  );
};

const Helix: React.FC<SceneProps & { active: boolean }> = ({
  progress,
  active,
  onOpen,
}) => (
  <Canvas
    dpr={[1, 1.5]}
    frameloop={active ? 'always' : 'never'}
    camera={{ fov: FOV, near: 0.1, far: 60 }}
    gl={{ antialias: true, alpha: true }}
    aria-hidden="true"
  >
    <Suspense fallback={null}>
      <Rig progress={progress} onOpen={onOpen} />
    </Suspense>
  </Canvas>
);

export default Helix;
