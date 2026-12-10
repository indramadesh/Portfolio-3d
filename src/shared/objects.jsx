// 3D object library. A project picks one by name in content.js: object: "shield".
// Every object fits roughly inside a 3 x 3 x 1.5 box, centred on the origin.
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

function Solid({ geo, accent, body, ...props }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(geo, 25), [geo]);
  return (
    <mesh geometry={geo} {...props}>
      <meshStandardMaterial color={body} roughness={0.45} metalness={0.4} />
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={accent} />
      </lineSegments>
    </mesh>
  );
}

function rng(seed) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function Shield({ accent, body }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 1.5);
    s.bezierCurveTo(0.7, 1.25, 1.2, 1.2, 1.25, 1.1);
    s.lineTo(1.25, 0);
    s.bezierCurveTo(1.2, -0.9, 0.6, -1.4, 0, -1.7);
    s.bezierCurveTo(-0.6, -1.4, -1.2, -0.9, -1.25, 0);
    s.lineTo(-1.25, 1.1);
    s.bezierCurveTo(-1.2, 1.2, -0.7, 1.25, 0, 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 });
    g.center();
    return g;
  }, []);
  const ring = useRef();
  useFrame(({ clock }) => { if (ring.current) ring.current.position.y = Math.sin(clock.elapsedTime * 1.4) * 1.4; });
  return (
    <group>
      <Solid geo={geo} accent={accent} body={body} />
      <mesh ref={ring} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.75, 0.015, 8, 80]} />
        <meshBasicMaterial color={accent} />
      </mesh>
    </group>
  );
}

function QR({ accent, light }) {
  const cells = useMemo(() => {
    const r = rng(7), out = [];
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
      const finder = (y < 3 && x < 3) || (y < 3 && x > 7) || (y > 7 && x < 3);
      if (finder || r() > 0.5) out.push({ x: (x - 5) * 0.25, y: (5 - y) * 0.25, finder });
    }
    return out;
  }, []);
  return (
    <group>
      {cells.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, 0]}>
          <boxGeometry args={[0.22, 0.22, 0.08]} />
          <meshBasicMaterial color={c.finder ? accent : light} />
        </mesh>
      ))}
    </group>
  );
}

function IdCard({ accent, body }) {
  const geo = useMemo(() => new THREE.BoxGeometry(3, 1.9, 0.08), []);
  return (
    <group>
      <Solid geo={geo} accent={accent} body={body} />
      {[0.05, -0.05].map((z) => (
        <group key={z} position-z={z} rotation-y={z < 0 ? Math.PI : 0}>
          <mesh position={[-0.9, 0.1, 0]}><circleGeometry args={[0.42, 32]} /><meshBasicMaterial color={accent} /></mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[0.55 - k * 0.15, 0.35 - k * 0.3, 0]}><planeGeometry args={[1.3 - k * 0.3, 0.1]} /><meshBasicMaterial color={accent} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Camera({ accent, body }) {
  const g = useMemo(() => ({
    box: new THREE.BoxGeometry(2.2, 1.4, 0.9),
    lens: new THREE.CylinderGeometry(0.55, 0.62, 0.9, 32),
    top: new THREE.BoxGeometry(0.7, 0.3, 0.5),
  }), []);
  return (
    <group>
      <Solid geo={g.box} accent={accent} body={body} />
      <Solid geo={g.lens} accent={accent} body={body} rotation-x={Math.PI / 2} position-z={0.85} />
      <mesh position-z={1.31}><circleGeometry args={[0.46, 32]} /><meshBasicMaterial color={accent} /></mesh>
      <Solid geo={g.top} accent={accent} body={body} position-y={0.85} />
    </group>
  );
}

function Grid({ accent, body }) {
  const cells = useMemo(() => {
    const out = [];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
      const on = (x * 7 + y * 3) % 4 !== 0;
      out.push({ x: (x - 2.5) * 0.5, y: (2 - y) * 0.42, geo: new THREE.BoxGeometry(0.42, 0.34, on ? 0.12 + ((x + y) % 3) * 0.12 : 0.04), on });
    }
    return out;
  }, []);
  return <group>{cells.map((c, i) => <Solid key={i} geo={c.geo} accent={accent} body={c.on ? body : "#000"} position={[c.x, c.y, 0]} />)}</group>;
}

function Laptop({ accent, body }) {
  const g = useMemo(() => ({ base: new THREE.BoxGeometry(2.8, 0.12, 1.8), lid: new THREE.BoxGeometry(2.8, 1.8, 0.1) }), []);
  return (
    <group position-y={-0.6}>
      <Solid geo={g.base} accent={accent} body={body} />
      <group position={[0, 0.06, -0.9]} rotation-x={-0.3}>
        <Solid geo={g.lid} accent={accent} body={body} position-y={0.9} />
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[-0.5 + (k % 2) * 0.3, 1.4 - k * 0.28, 0.06]}><planeGeometry args={[1.2 - (k % 2) * 0.5, 0.08]} /><meshBasicMaterial color={accent} /></mesh>
        ))}
      </group>
    </group>
  );
}

function Phone({ accent, body }) {
  const geo = useMemo(() => new THREE.BoxGeometry(1.5, 3, 0.14), []);
  return (
    <group>
      <Solid geo={geo} accent={accent} body={body} />
      <mesh position={[0, 0.9, 0.08]}><planeGeometry args={[1.1, 0.7]} /><meshBasicMaterial color={accent} /></mesh>
      {[0, 1, 2].map((k) => <mesh key={k} position={[-0.1, 0.2 - k * 0.32, 0.08]}><planeGeometry args={[0.9, 0.1]} /><meshBasicMaterial color={accent} /></mesh>)}
    </group>
  );
}

function Chip({ accent, body }) {
  const g = useMemo(() => ({ core: new THREE.BoxGeometry(2, 2, 0.3), pin: new THREE.BoxGeometry(0.12, 0.4, 0.08) }), []);
  const pins = [];
  for (let i = 0; i < 6; i++) for (const side of [0, 1, 2, 3]) pins.push({ i, side });
  return (
    <group>
      <Solid geo={g.core} accent={accent} body={body} />
      <mesh position-z={0.16}><planeGeometry args={[0.9, 0.9]} /><meshBasicMaterial color={accent} /></mesh>
      {pins.map(({ i, side }, k) => {
        const o = (i - 2.5) * 0.3, d = 1.2;
        const pos = side === 0 ? [o, d, 0] : side === 1 ? [o, -d, 0] : side === 2 ? [d, o, 0] : [-d, o, 0];
        return <mesh key={k} geometry={g.pin} position={pos} rotation-z={side > 1 ? Math.PI / 2 : 0}><meshBasicMaterial color={accent} /></mesh>;
      })}
    </group>
  );
}

function Cube({ accent, body }) {
  const geo = useMemo(() => new THREE.BoxGeometry(1.8, 1.8, 1.8), []);
  return <Solid geo={geo} accent={accent} body={body} rotation={[0.5, 0.6, 0]} />;
}

const LIBRARY = { shield: Shield, qr: QR, idcard: IdCard, camera: Camera, grid: Grid, laptop: Laptop, phone: Phone, chip: Chip, cube: Cube };
export const OBJECT_NAMES = Object.keys(LIBRARY);

/** <ProjectObject name="shield" /> — unknown or missing names fall back to a cube. */
export function ProjectObject({ name, accent = "#d2ff00", body = "#4a5136", light = "#f4f4ed", spin = 0.6, phase = 0, still = false }) {
  const ref = useRef();
  const Shape = LIBRARY[name] || Cube;
  useFrame(({ clock }) => {
    if (!ref.current || still) return;
    const t = clock.elapsedTime;
    ref.current.rotation.y = name === "idcard" ? t * spin + phase : Math.sin(t * spin + phase) * 0.6;
    ref.current.rotation.x = Math.sin(t * 0.7 + phase) * 0.12;
    ref.current.position.y = Math.sin(t * 0.9 + phase) * 0.06;
  });
  return <group ref={ref}><Shape accent={accent} body={body} light={light} /></group>;
}
