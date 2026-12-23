'use client';

// The 3D film. One smoothed number, the scroll progress, drives every object.
import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import type { RefObject } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { assembled, imprinted, range, smooth, stampHeight, track, type Times } from '../../lib/film';
import { createArt, onSheet, PAPER, type Art } from './textures';

const ORANGE = '#f97316';

// position x y z, rotation x y z, scale
const SHEET = [
  { at: 0, to: [1.8, -0.22, 0, 0.05, -0.4, 0.035, 0.96] },
  { at: 0.09, to: [1.8, -0.22, 0, 0.05, -0.4, 0.035, 0.96] },
  { at: 0.19, to: [0.1, 0, -0.9, 0.2, 0.7, -0.08, 0.9] },
  { at: 0.27, to: [1.95, -0.25, 0.2, -0.05, -0.2, 0.01, 1.02] },
  { at: 0.39, to: [1.95, -0.05, 0.2, -0.05, -0.16, 0.01, 1.02] },
  { at: 0.47, to: [-1.75, -0.1, 0, 0.02, 0.36, 0, 0.98] },
  { at: 0.58, to: [-1.75, -0.05, 0, 0.02, 0.3, 0, 0.98] },
  { at: 0.66, to: [0.85, -0.1, 0, -0.1, -0.3, 0.02, 0.94] },
  { at: 0.75, to: [0.85, -0.1, 0, -0.1, -0.26, 0.02, 0.94] },
  { at: 0.82, to: [0, 0.2, 0, -0.5, 0.14, -0.04, 0.92] },
  { at: 1, to: [0, 0.82, -0.3, -0.36, 0.08, -0.03, 0.74] },
];

// camera position, then the point it looks at
const CAMERA = [
  { at: 0, to: [0, 0, 9.4, 0, 0, 0] },
  { at: 0.19, to: [0, 0.4, 9, 0, 0, 0] },
  { at: 0.28, to: [0.3, 0.45, 8.2, 0.4, 0.2, 0] },
  { at: 0.39, to: [0.5, 0, 8.1, 0.4, -0.05, 0] },
  { at: 0.47, to: [-0.3, 0.1, 8.4, 0, 0, 0] },
  { at: 0.62, to: [0.2, -0.2, 8.6, 0, -0.1, 0] },
  { at: 0.82, to: [0, 1.1, 8.8, 0, 0, 0] },
  { at: 1, to: [0, 0.6, 9.4, 0, -0.2, 0] },
];

const ROWS: { y: number; away: number[]; spin: number[]; times: Times }[] = [
  { y: 765, away: [-1.5, 2.7, -1.4], spin: [0.9, -0.7, 0.5], times: { leave: [0.1, 0.19], back: [0.43, 0.49] } },
  { y: 885, away: [2.5, 0.9, -0.9], spin: [-0.6, 0.9, -0.4], times: { leave: [0.11, 0.2], back: [0.47, 0.53] } },
  { y: 1005, away: [1.6, -2.7, 0.9], spin: [0.5, 0.6, 0.8], times: { leave: [0.12, 0.21], back: [0.51, 0.57] } },
];
const TOTAL = { away: [-2.2, -2.8, -0.8], times: { leave: [0.12, 0.21], back: [0.62, 0.69] } as Times };
const STAMP = onSheet(262, 1296);

interface Film { p: number; target: RefObject<number>; pointer: { x: number; y: number }; impactAt: number; caret: { x: number; y: number } }

const random = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Runs before everything else in a frame: smooths the scroll, moves the camera, notes the impact.
function Director({ film }: { film: Film }) {
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, delta) => {
    const before = film.p;
    film.p = THREE.MathUtils.damp(film.p, film.target.current, 5, Math.min(delta, 0.05));
    if (!imprinted(before) && imprinted(film.p)) film.impactAt = clock.elapsedTime;

    const portrait = size.width / size.height < 0.9;
    const [x, y, z, lx, ly, lz] = track(CAMERA, film.p);
    const since = clock.elapsedTime - film.impactAt;
    const shake = since >= 0 && since < 0.45 ? (1 - since / 0.45) * 0.09 : 0;
    camera.position.set(
      (portrait ? x * 0.2 : x) + film.pointer.x * 0.35 + Math.sin(since * 90) * shake,
      y - film.pointer.y * 0.25 + Math.cos(since * 75) * shake,
      z + (portrait ? 2.2 : 0),
    );
    look.set(portrait ? 0 : lx, ly, lz);
    camera.lookAt(look);
  }, -1);
  return null;
}

function Pen({ film }: { film: Film }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const writing = smooth(range(film.p, 0.21, 0.27)) * (1 - smooth(range(film.p, 0.4, 0.45)));
    const gone = smooth(range(film.p, 0.56, 0.64));
    const [cx, cy] = onSheet(film.caret.x, film.caret.y);
    const t = clock.elapsedTime;
    const scribble = writing * Math.sin(t * 28) * 0.025;
    group.current!.position.set(
      mix(1.9, cx + 0.02, writing) + scribble + gone * 2,
      mix(-1.6, cy - 0.02, writing) + Math.sin(t * 1.4) * 0.05 * (1 - writing) - gone * 5,
      mix(0.75, 0.09, writing),
    );
    group.current!.rotation.set(mix(0.5, -0.65, writing), 0, mix(-0.3, -2.35, writing) + scribble);
  });

  const body = <meshStandardMaterial color="#1f1b18" metalness={0.85} roughness={0.28} />;
  const trim = <meshStandardMaterial color={ORANGE} metalness={0.9} roughness={0.22} />;
  return (
    <group ref={group} scale={0.74}>
      <mesh position={[0, 0.13, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.085, 0.26, 32]} />
        <meshStandardMaterial color="#d6d3d1" metalness={1} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.095, 0.095, 0.09, 32]} />{trim}</mesh>
      <mesh position={[0, 1.18, 0]} castShadow><cylinderGeometry args={[0.092, 0.085, 1.68, 32]} />{body}</mesh>
      <mesh position={[0, 2.06, 0]} castShadow><sphereGeometry args={[0.092, 32, 16]} />{trim}</mesh>
      <mesh position={[0, 1.68, 0.11]} castShadow><boxGeometry args={[0.045, 0.66, 0.03]} />{trim}</mesh>
    </group>
  );
}

// The rubber stamp: it comes down on the sheet, then steps aside.
function Stamp({ film }: { film: Film }) {
  const group = useRef<THREE.Group>(null);
  const knob = useMemo(() => [
    [0, 0], [0.34, 0], [0.34, 0.08], [0.16, 0.16], [0.13, 0.5], [0.17, 0.72], [0.31, 0.88], [0.33, 1.04], [0.24, 1.18], [0, 1.22],
  ].map(([x, y]) => new THREE.Vector2(x, y)), []);

  useFrame(() => {
    const height = stampHeight(film.p);
    const visible = range(film.p, 0.77, 0.8);
    const aside = smooth(range(film.p, 0.9, 0.97));
    group.current!.visible = visible > 0;
    group.current!.position.set(STAMP[0] + aside * 2.1 + height * 1.7, STAMP[1] - aside * 0.3 + height * 1.1, 0.17 + height * 1.5);
    group.current!.rotation.set(-height * 0.25 - aside * 0.4, height * 0.3 + aside * 0.5, 0.21);
    const squash = film.p > 0.872 && film.p < 0.9 ? 0.92 : 1;
    group.current!.scale.set(0.74 * visible * (2 - squash), 0.74 * visible * (2 - squash), 0.74 * visible * squash);
  });

  return (
    <group ref={group}>
      <RoundedBox args={[1.92, 0.8, 0.14]} radius={0.04} position={[0, 0, -0.07]} castShadow>
        <meshStandardMaterial color="#14532d" roughness={0.7} />
      </RoundedBox>
      <RoundedBox args={[1.98, 0.86, 0.22]} radius={0.07} position={[0, 0, 0.1]} castShadow>
        <meshStandardMaterial color="#2a211b" metalness={0.35} roughness={0.4} />
      </RoundedBox>
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.2]}>
        <mesh castShadow>
          <latheGeometry args={[knob, 48]} />
          <meshStandardMaterial color="#8a4b23" metalness={0.25} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <torusGeometry args={[0.2, 0.045, 16, 48]} />
          <meshStandardMaterial color="#f7b955" metalness={1} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

// A printed face in its true colours, plus a layer that only shows the shadows falling on it.
function Printed({ map, size, z }: { map: THREE.Texture; size: [number, number]; z: number }) {
  return (
    <>
      <mesh position={[0, 0, z]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={map} color="#f1ede7" transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, z + 0.002]} receiveShadow>
        <planeGeometry args={size} />
        <shadowMaterial transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </>
  );
}

// The quote: a slab of paper with the lines and the total as separate solid pieces.
function Sheet({ art, film, group }: { art: Art; film: Film; group: RefObject<THREE.Group | null> }) {
  const rows = useRef<(THREE.Group | null)[]>([]);
  const total = useRef<THREE.Group>(null);
  const imprint = useRef<THREE.MeshBasicMaterial>(null);
  const ring = useRef<THREE.Mesh>(null);
  const size = useThree((state) => state.size);

  useFrame(({ clock }) => {
    const p = film.p;
    const t = clock.elapsedTime;
    const portrait = size.width / size.height < 0.9;
    const wide = Math.min(1.12, size.width / size.height / 1.6);
    const [x, y, z, rx, ry, rz, scale] = track(SHEET, p);
    const node = group.current!;
    const fit = portrait ? 0.62 : Math.min(1, Math.max(0.72, wide));
    node.position.set(portrait ? 0 : x * wide, (portrait ? y * 0.15 + 0.92 : y) + Math.sin(t * 0.9) * 0.05, z);
    node.rotation.set(rx + Math.sin(t * 0.7) * 0.015 - film.pointer.y * 0.04, ry + film.pointer.x * 0.07, rz);
    node.scale.setScalar((portrait ? Math.max(scale, 0.94) : scale) * fit);

    // The header is wiped while the pieces fly apart, then typed again.
    const reveal = p < 0.13 ? 1 : p < 0.21 ? 1 - range(p, 0.13, 0.21) : range(p, 0.24, 0.41);
    const caret = art.paper.paint(reveal);
    film.caret.x = caret.x;
    film.caret.y = caret.y;

    ROWS.forEach((row, index) => {
      const piece = rows.current[index]!;
      const here = assembled(p, row.times);
      const [, homeY] = onSheet(PAPER.px / 2, row.y);
      const drift = Math.sin(t * 0.8 + index * 2) * 0.12 * (1 - here);
      piece.position.set(mix(row.away[0], 0, here), mix(row.away[1] + drift, homeY, here), mix(row.away[2], 0.07, here) + Math.sin(here * Math.PI) * 0.9);
      piece.rotation.set(row.spin[0] * (1 - here), row.spin[1] * (1 - here) + drift, row.spin[2] * (1 - here));
    });

    const here = assembled(p, TOTAL.times);
    const [homeX, homeY] = onSheet(722, 1152);
    const raised = smooth(range(p, 0.69, 0.73)) * (1 - smooth(range(p, 0.76, 0.8)));
    total.current!.position.set(mix(TOTAL.away[0], homeX, here), mix(TOTAL.away[1], homeY, here), mix(TOTAL.away[2], 0.09, here) + Math.sin(here * Math.PI) * 1.1 + raised * 0.55);
    total.current!.rotation.set((1 - here) * 0.8, (1 - here) * -0.9, (1 - here) * 0.4);
    total.current!.scale.setScalar(1 + raised * 0.22);

    imprint.current!.opacity = imprinted(p) ? 0.94 : 0;

    const since = t - film.impactAt;
    const ringNode = ring.current!;
    ringNode.visible = imprinted(p) && since >= 0 && since < 0.8;
    if (ringNode.visible) {
      ringNode.scale.setScalar(0.4 + since * 4.5);
      (ringNode.material as THREE.MeshBasicMaterial).opacity = 1 - since / 0.8;
    }
  });

  return (
    <group ref={group}>
      <RoundedBox args={[PAPER.width, PAPER.height, 0.07]} radius={0.03} castShadow receiveShadow>
        <meshStandardMaterial color="#e9e4dc" roughness={0.8} envMapIntensity={0.15} />
      </RoundedBox>
      <Printed map={art.paper.map} size={[PAPER.width - 0.04, PAPER.height - 0.04]} z={0.037} />

      {ROWS.map((row, index) => (
        <group key={row.y} ref={(node) => { rows.current[index] = node; }}>
          <RoundedBox args={[2.62, 0.33, 0.07]} radius={0.028} castShadow receiveShadow>
            <meshStandardMaterial color="#f2eee8" roughness={0.6} envMapIntensity={0.2} />
          </RoundedBox>
          <Printed map={art.rows[index]} size={[2.58, 0.32]} z={0.037} />
        </group>
      ))}

      <group ref={total}>
        <RoundedBox args={[1.38, 0.38, 0.12]} radius={0.05} castShadow>
          <meshStandardMaterial color="#c2560a" metalness={0.3} roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0, 0.062]}>
          <planeGeometry args={[1.34, 0.363]} />
          <meshBasicMaterial map={art.total} transparent toneMapped={false} />
        </mesh>
      </group>

      <mesh position={[STAMP[0], STAMP[1], 0.172]} rotation={[0, 0, 0.21]}>
        <planeGeometry args={[1.44, 0.57]} />
        <meshBasicMaterial ref={imprint} map={art.imprint} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={[STAMP[0], STAMP[1], 0.19]} visible={false}>
        <ringGeometry args={[0.42, 0.47, 64]} />
        <meshBasicMaterial color={[3, 1.4, 0.4]} transparent depthWrite={false} toneMapped={false} />
      </mesh>

      <Pen film={film} />
      <Stamp film={film} />
    </group>
  );
}

// Coins drift around, pile up into a small chart when the totals are counted, then scatter.
function Coins({ art, film, count }: { art: Art; film: Film; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const size = useThree((state) => state.size);
  const helpers = useMemo(() => ({ dummy: new THREE.Object3D(), tumble: new THREE.Quaternion(), flat: new THREE.Quaternion(), euler: new THREE.Euler() }), []);
  const coins = useMemo(() => {
    const columns = [5, 9, 14];
    const slots = columns.flatMap((height, column) => Array.from({ length: height }, (_, level) => ({ column, level })));
    return Array.from({ length: count }, (_, i) => {
      const angle = i * 2.39996;
      const radius = 3 + random(i) * 2.8;
      return {
        home: [Math.cos(angle) * radius * 1.3, Math.sin(angle) * radius * 0.72, -4.6 + random(i + 50) * 3.6],
        speed: 0.25 + random(i + 100) * 0.6,
        phase: random(i + 150) * 6.28,
        size: 0.55 + random(i + 200) * 0.55,
        slot: slots[i],
      };
    });
  }, [count]);
  const materials = useMemo(() => {
    const face = new THREE.MeshStandardMaterial({ map: art.coin, metalness: 0.75, roughness: 0.28 });
    const side = new THREE.MeshStandardMaterial({ color: '#d9821f', metalness: 0.95, roughness: 0.3 });
    return [side, face, face];
  }, [art]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const portrait = size.width / size.height < 0.9;
    const wide = Math.min(1.15, size.width / size.height / 1.6);
    const stacking = range(film.p, 0.61, 0.73);
    const leaving = smooth(range(film.p, 0.77, 0.83));
    const spread = 1 + smooth(range(film.p, 0.12, 0.22)) * 0.35 - smooth(range(film.p, 0.4, 0.5)) * 0.35;

    coins.forEach((coin, i) => {
      const { dummy, tumble, flat, euler } = helpers;
      let [x, y, z] = coin.home;
      x = x * spread * (portrait ? 0.45 : 1) + Math.sin(t * coin.speed + coin.phase) * 0.18;
      y = y * spread + Math.cos(t * coin.speed * 0.8 + coin.phase) * 0.25;
      tumble.setFromEuler(euler.set(t * coin.speed + coin.phase, t * coin.speed * 1.4, coin.phase));

      let pile = 0;
      let scale = coin.size;
      if (coin.slot) {
        const { column, level } = coin.slot;
        // Coins land one after another, from the bottom of each column.
        pile = smooth(range(stacking, level * 0.045, level * 0.045 + 0.35)) * (1 - leaving);
        const stackX = portrait ? (column - 1) * 0.55 : (2.75 + column * 0.56) * Math.min(1, wide);
        x = mix(x, stackX, pile);
        y = mix(y, (portrait ? -1.35 : -1.75) + level * 0.125, pile) + Math.sin(pile * Math.PI) * 0.6;
        z = mix(z, portrait ? 1.4 : 0.5, pile);
        scale = mix(coin.size, portrait ? 0.75 : 1.15, pile);
      }
      dummy.position.set(x, y, z);
      dummy.quaternion.copy(tumble).slerp(flat.set(0, 0, 0, 1), pile);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} material={materials} castShadow frustumCulled={false}>
      <cylinderGeometry args={[0.24, 0.24, 0.085, 48]} />
    </instancedMesh>
  );
}

// Confetti thrown from the stamp at the moment it hits.
function Confetti({ film, sheet, count }: { film: Film; sheet: RefObject<THREE.Group | null>; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const helpers = useMemo(() => ({ dummy: new THREE.Object3D(), origin: new THREE.Vector3() }), []);

  useEffect(() => {
    const colors = ['#f97316', '#fdba74', '#22c55e', '#ffffff', '#fbbf24'];
    const color = new THREE.Color();
    for (let i = 0; i < count; i += 1) mesh.current!.setColorAt(i, color.set(colors[i % colors.length]));
    mesh.current!.instanceColor!.needsUpdate = true;
  }, [count]);

  useFrame(({ clock }) => {
    const since = clock.elapsedTime - film.impactAt;
    const flying = imprinted(film.p) && since >= 0 && since < 4;
    mesh.current!.visible = flying;
    if (!flying || !sheet.current) return;
    const { dummy, origin } = helpers;
    sheet.current.localToWorld(origin.set(STAMP[0], STAMP[1], 0.3));
    for (let i = 0; i < count; i += 1) {
      const angle = random(i) * Math.PI * 2;
      const push = 2 + random(i + 300) * 4.5;
      const drag = 1 - Math.exp(-since * 1.6);
      dummy.position.set(
        origin.x + Math.cos(angle) * push * drag * 0.75,
        origin.y + Math.sin(angle) * push * drag * 0.6 + drag * 1.6 - since * since * 0.45,
        origin.z + (random(i + 600) - 0.25) * push * drag * 0.5,
      );
      dummy.rotation.set(since * (3 + random(i + 1) * 6), since * (2 + random(i + 2) * 5), angle);
      dummy.scale.setScalar(Math.max(0, 1 - since / 4) * (0.6 + random(i + 3)));
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    }
    mesh.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} visible={false}>
      <planeGeometry args={[0.11, 0.06]} />
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}

function Dust({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) data.set([(random(i) - 0.5) * 22, (random(i + 1000) - 0.5) * 12, -7 + random(i + 2000) * 10], i * 3);
    return data;
  }, [count]);
  useFrame(({ clock }) => {
    points.current!.rotation.y = Math.sin(clock.elapsedTime * 0.05) * 0.18;
    points.current!.position.y = Math.sin(clock.elapsedTime * 0.12) * 0.3;
  });
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={[2.2, 1, 0.3]} size={0.022} sizeAttenuation transparent opacity={0.8} depthWrite={false} toneMapped={false} />
    </points>
  );
}

// Two little labels that keep the sheet company at the start and at the end.
function Chips({ art, film, sheet }: { art: Art; film: Film; sheet: RefObject<THREE.Group | null> }) {
  const chips = useRef<(THREE.Mesh | null)[]>([]);
  const spot = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock, size }) => {
    if (!sheet.current) return;
    const show = size.width / size.height < 0.9 ? 0 : 1 - smooth(range(film.p, 0.08, 0.15));
    [[1.55, 1.9, 0.7], [1.45, -0.75, 0.9]].forEach(([x, y, z], index) => {
      const chip = chips.current[index]!;
      sheet.current!.localToWorld(spot.set(x, y, z));
      chip.position.copy(spot);
      chip.position.y += Math.sin(clock.elapsedTime * 1.3 + index * 3) * 0.09;
      chip.scale.setScalar(show);
      chip.visible = show > 0.01;
    });
  });
  return (
    <>
      {[art.pdf, art.number].map((map, index) => (
        <mesh key={index} ref={(node) => { chips.current[index] = node; }}>
          <planeGeometry args={[index ? 1.02 : 0.78, index ? 0.34 : 0.26]} />
          <meshBasicMaterial map={map} transparent toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function World({ progress, font, small }: { progress: RefObject<number>; font: string; small: boolean }) {
  const [art, setArt] = useState<Art | null>(null);
  const sheet = useRef<THREE.Group>(null);
  const film = useMemo<Film>(() => ({ p: progress.current, target: progress, pointer: { x: 0, y: 0 }, impactAt: -100, caret: { x: 72, y: 250 } }), [progress]);

  useEffect(() => {
    let alive = true;
    document.fonts.load(`800 40px ${font}`).catch(() => []).then(() => { if (alive) setArt(createArt(font)); });
    const move = (event: PointerEvent) => {
      film.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      film.pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { alive = false; window.removeEventListener('pointermove', move); };
  }, [font, film]);

  if (!art) return null;
  return (
    <>
      <Director film={film} />
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[-4, 5, 7]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <pointLight position={[4.5, -1, 2.5]} color={ORANGE} intensity={11} distance={13} />
      <pointLight position={[-5, 2, -1]} color="#ffb375" intensity={7} distance={13} />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.2} position={[0, 4, 3]} scale={[9, 2.5, 1]} />
        <Lightformer color={ORANGE} intensity={3} position={[6, 0, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 7, 1]} />
        <Lightformer color="#ffd2a8" intensity={1.6} position={[-6, -1, 2]} rotation={[0, Math.PI / 2, 0]} scale={[3, 6, 1]} />
        <Lightformer intensity={0.8} position={[0, -4, 4]} rotation={[-Math.PI / 2.5, 0, 0]} scale={[8, 3, 1]} />
      </Environment>

      <mesh position={[1.5, 0, -7]} scale={[16, 12, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={art.glow} transparent opacity={0.28} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>

      <Sheet art={art} film={film} group={sheet} />
      <Chips art={art} film={film} sheet={sheet} />
      <Coins art={art} film={film} count={small ? 30 : 52} />
      <Confetti film={film} sheet={sheet} count={small ? 80 : 180} />
      <Dust count={small ? 220 : 520} />
    </>
  );
}

export default function Scene({ progress, font, active }: { progress: RefObject<number>; font: string; active: boolean }) {
  // Phones get fewer pieces and no post-processing.
  const [small] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  return (
    <Canvas
      className="film-canvas"
      flat
      shadows="percentage"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, small ? 1.5 : 1.75]}
      camera={{ fov: 35, position: [0, 0, 9.4] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <color attach="background" args={['#0d0c0b']} />
      <fog attach="fog" args={['#0d0c0b', 11, 23]} />
      <World progress={progress} font={font} small={small} />
      {small ? null : (
        <EffectComposer multisampling={4}>
          <Bloom intensity={0.75} luminanceThreshold={1.05} luminanceSmoothing={0.15} mipmapBlur />
          <Vignette offset={0.22} darkness={0.68} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
