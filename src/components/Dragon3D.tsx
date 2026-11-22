"use client";

// 3D 아기 드래곤. 외부 모델 파일 없이 기본 도형 + 툰 셰이딩으로 만든다 (추가 다운로드 없음).
// reaction 이 바뀌면 쓰다듬기·먹기·성장 반응을 재생한다.
import { ContactShadows } from "@react-three/drei";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type Reaction = { type: "pet" | "eat" | "grow" | "poke"; n: number } | null;

const C = {
  body: "#8fd9b9",
  snout: "#b4e9d2",
  belly: "#ffe0cc",
  wing: "#c7efdd",
  horn: "#ffe3a0",
  cheek: "#ffaa96",
  eye: "#1a2426",
  treat: "#ff9c7a",
  nest: "#f3e2cf",
};

function useToonGradient() {
  return useMemo(() => {
    const data = new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }, []);
}

function Toon({ color }: { color: string }) {
  const g = useToonGradient();
  return <meshToonMaterial color={color} gradientMap={g} />;
}

function wingShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.15, 0.55, 0.55, 0.85, 0.95, 0.8);
  s.quadraticCurveTo(0.85, 0.55, 0.92, 0.42);
  s.quadraticCurveTo(0.72, 0.36, 0.76, 0.2);
  s.quadraticCurveTo(0.5, 0.18, 0.5, 0.02);
  s.quadraticCurveTo(0.25, 0.08, 0, 0);
  return new THREE.ShapeGeometry(s, 24);
}

function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.12);
  s.bezierCurveTo(-0.2, 0.02, -0.12, 0.18, 0, 0.08);
  s.bezierCurveTo(0.12, 0.18, 0.2, 0.02, 0, -0.12);
  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

function Baby({ scale, reaction, sleeping, reduced, onStroke, onPoke }: { scale: number; reaction: Reaction; sleeping: boolean; reduced: boolean; onStroke: () => void; onPoke: () => void }) {
  const root = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);
  const head = useRef<THREE.Group>(null!);
  const eyes = useRef<THREE.Group[]>([]);
  const wingL = useRef<THREE.Mesh>(null!);
  const wingR = useRef<THREE.Mesh>(null!);
  const tail = useRef<THREE.Group>(null!);
  const mouth = useRef<THREE.Mesh>(null!);
  const treat = useRef<THREE.Mesh>(null!);
  const fx = useRef<THREE.Group>(null!);
  const wingGeo = useMemo(() => wingShape(), []);
  const heartGeo = useMemo(() => heartGeometry(), []);
  const heartMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff7f96", transparent: true }), []);
  const sparkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffd66b", transparent: true }), []);
  const sparkGeo = useMemo(() => new THREE.OctahedronGeometry(0.07), []);
  const particles = useRef<Particle[]>([]);
  const anim = useRef({ t: 0, kind: "" as string, blinkAt: 2, blink: 0, stroke: 0, down: false, moved: 0, cur: scale });

  const burst = (kind: "heart" | "spark", count: number) => {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(kind === "heart" ? heartGeo : sparkGeo, (kind === "heart" ? heartMat : sparkMat).clone());
      mesh.position.set((Math.random() - 0.5) * 0.9, 2.3 + Math.random() * 0.3, 0.3 + Math.random() * 0.3);
      fx.current.add(mesh);
      particles.current.push({ mesh, vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 0.6, (Math.random() - 0.5) * 0.3), life: 1.2 });
    }
  };

  useEffect(() => {
    if (!reaction) return;
    const a = anim.current;
    a.kind = reaction.type;
    a.t = 0;
    if (reaction.type === "pet") burst("heart", 4);
    if (reaction.type === "grow") burst("spark", 14);
    if (reaction.type === "poke") burst("spark", 3);
    if (reaction.type === "eat" && treat.current) {
      treat.current.visible = true;
      treat.current.position.set(0, 4.2, 0.95);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction]);

  useFrame((state, dt) => {
    const a = anim.current;
    const k = reduced ? 0.25 : 1;
    const t = state.clock.elapsedTime;
    a.t += dt;

    // 성장: 크기를 천천히 맞춘다
    a.cur += (scale - a.cur) * Math.min(1, dt * 2.5);
    root.current.scale.setScalar(a.cur);

    // 숨쉬기·둥실
    const breathe = Math.sin(t * (sleeping ? 1.2 : 2)) * 0.025 * k;
    body.current.scale.set(1 - breathe * 0.5, 1 + breathe, 1);
    root.current.position.y = sleeping ? 0 : Math.sin(t * 1.6) * 0.04 * k;

    // 반응
    let squish = 0;
    let spin = 0;
    let mouthOpen = sleeping ? 0 : 0.15;
    if (a.kind === "pet" && a.t < 0.9) squish = Math.sin(a.t * 14) * 0.06 * (1 - a.t / 0.9);
    if (a.kind === "poke" && a.t < 0.5) squish = Math.sin(a.t * 30) * 0.05 * (1 - a.t / 0.5);
    if (a.kind === "grow" && a.t < 1.2) spin = (a.t / 1.2) * Math.PI * 2;
    if (a.kind === "eat") {
      const tr = treat.current;
      if (tr.visible) {
        tr.position.y -= dt * 3.2;
        tr.rotation.x += dt * 6;
        mouthOpen = 1;
        if (tr.position.y <= 1.55) {
          tr.visible = false;
          a.t = 0;
          a.kind = "chew";
          burst("heart", 2);
        }
      }
    }
    if (a.kind === "chew" && a.t < 1) {
      mouthOpen = 0.15 + Math.abs(Math.sin(a.t * 14)) * 0.5;
      squish = Math.sin(a.t * 14) * 0.02;
    }
    body.current.scale.x += squish;
    body.current.scale.y -= squish;
    root.current.rotation.y = spin + Math.sin(t * 0.5) * 0.12 * k;
    mouth.current.scale.y = THREE.MathUtils.lerp(mouth.current.scale.y, mouthOpen, Math.min(1, dt * 14));

    // 시선: 마우스(손가락)를 따라본다
    const px = sleeping ? 0 : state.pointer.x;
    const py = sleeping ? -0.3 : state.pointer.y;
    head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, px * 0.5, Math.min(1, dt * 4));
    head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, -py * 0.25 + (sleeping ? 0.25 : 0), Math.min(1, dt * 4));
    head.current.rotation.z = a.kind === "pet" && a.t < 1.2 ? Math.sin(a.t * 6) * 0.12 : THREE.MathUtils.lerp(head.current.rotation.z, 0, dt * 4);

    // 깜빡임 · 기분 좋은 눈(^^) · 잠든 눈
    a.blinkAt -= dt;
    if (a.blinkAt <= 0) {
      a.blink = 0.14;
      a.blinkAt = 2.5 + Math.random() * 3;
    }
    a.blink = Math.max(0, a.blink - dt);
    const happyEyes = (a.kind === "pet" && a.t < 1.4) || a.kind === "chew";
    const eyeY = sleeping ? 0.08 : happyEyes ? 0.3 : a.blink > 0 ? 0.12 : 1;
    for (const e of eyes.current) if (e) e.scale.y = THREE.MathUtils.lerp(e.scale.y, eyeY, Math.min(1, dt * 20));

    // 날개·꼬리
    const flap = (a.kind === "grow" || (a.kind === "pet" && a.t < 1) ? 9 : 2.4) * (reduced ? 0.5 : 1);
    const amp = sleeping ? 0.03 : a.kind === "grow" ? 0.5 : 0.16 * k;
    wingL.current.rotation.y = -0.5 - Math.sin(t * flap) * amp;
    wingR.current.rotation.y = Math.PI + 0.5 + Math.sin(t * flap) * amp;
    tail.current.rotation.y = Math.sin(t * (a.kind === "pet" ? 9 : 2.2)) * (sleeping ? 0.05 : 0.28 * k);

    // 쓰다듬기 손길이 일정 시간 이어지면 한 번 기록
    if (a.down && a.moved > 0.35) {
      a.moved = 0;
      onStroke();
    }

    // 파티클
    particles.current = particles.current.filter((p) => {
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.y += dt * 3;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life / 1.2);
      if (p.life <= 0) {
        fx.current.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        return false;
      }
      return true;
    });
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    anim.current.down = true;
    anim.current.moved = 0;
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (anim.current.down) anim.current.moved += Math.hypot(e.movementX, e.movementY) / 300;
  };
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (anim.current.down && anim.current.moved < 0.05) onPoke();
    anim.current.down = false;
  };

  return (
    <group>
      {/* 둥지 쿠션 */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[1.55, 1.7, 0.18, 48]} />
        <Toon color={C.nest} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.13, 16, 64]} />
        <Toon color="#ead3b9" />
      </mesh>

      <group ref={root} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={() => (anim.current.down = false)}>
        <group ref={body} position={[0, 0.2, 0]}>
          {/* 몸 */}
          <mesh position={[0, 0.62, 0]} scale={[1, 0.95, 0.9]} castShadow>
            <sphereGeometry args={[0.72, 40, 32]} />
            <Toon color={C.body} />
          </mesh>
          <mesh position={[0, 0.55, 0.36]} scale={[1, 1.05, 0.55]}>
            <sphereGeometry args={[0.52, 32, 24]} />
            <Toon color={C.belly} />
          </mesh>
          {/* 등 가시 */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 1.05 - i * 0.28, -0.58 + i * 0.05]} rotation={[-0.6 - i * 0.2, 0, 0]}>
              <coneGeometry args={[0.09, 0.2, 12]} />
              <Toon color={C.horn} />
            </mesh>
          ))}
          {/* 팔·발 */}
          {[-1, 1].map((sx) => (
            <group key={sx}>
              <mesh position={[sx * 0.6, 0.72, 0.32]} rotation={[0.6, 0, sx * 0.5]}>
                <capsuleGeometry args={[0.12, 0.2, 6, 12]} />
                <Toon color={C.body} />
              </mesh>
              <mesh position={[sx * 0.36, 0.0, 0.2]} scale={[1, 0.62, 1.25]} castShadow>
                <sphereGeometry args={[0.24, 24, 16]} />
                <Toon color={C.body} />
              </mesh>
            </group>
          ))}
          {/* 날개 */}
          <mesh ref={wingL} geometry={wingGeo} position={[-0.32, 0.95, -0.45]} rotation={[0, -0.5, 0.3]}>
            <meshToonMaterial color={C.wing} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={wingR} geometry={wingGeo} position={[0.32, 0.95, -0.45]} rotation={[0, Math.PI + 0.5, 0.3]}>
            <meshToonMaterial color={C.wing} side={THREE.DoubleSide} />
          </mesh>
          {/* 꼬리 */}
          <group ref={tail} position={[0, 0.25, -0.55]}>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} position={[Math.sin(i * 0.5) * 0.25 * i * 0.4, 0.05 * i, -0.22 * i]}>
                <sphereGeometry args={[0.24 - i * 0.035, 20, 16]} />
                <Toon color={C.body} />
              </mesh>
            ))}
            <mesh position={[0.32, 0.28, -1.05]} rotation={[-1.2, 0, 0]} scale={[1, 1, 0.45]}>
              <coneGeometry args={[0.14, 0.3, 4]} />
              <Toon color={C.horn} />
            </mesh>
          </group>
        </group>

        {/* 머리 */}
        <group ref={head} position={[0, 1.78, 0.08]}>
          <mesh scale={[1.12, 0.95, 0.98]} castShadow>
            <sphereGeometry args={[0.7, 40, 32]} />
            <Toon color={C.body} />
          </mesh>
          <mesh position={[0, -0.2, 0.52]} scale={[1.15, 0.78, 0.8]}>
            <sphereGeometry args={[0.36, 32, 24]} />
            <Toon color={C.snout} />
          </mesh>
          {[-1, 1].map((sx) => (
            <group key={sx}>
              <mesh position={[sx * 0.1, -0.12, 0.8]}>
                <sphereGeometry args={[0.025, 8, 8]} />
                <meshBasicMaterial color="#2b5e4d" />
              </mesh>
              <group
                ref={(el) => {
                  if (el) eyes.current[sx < 0 ? 0 : 1] = el;
                }}
                position={[sx * 0.3, 0.1, 0.56]}
              >
                <mesh scale={[0.85, 1.15, 0.55]}>
                  <sphereGeometry args={[0.13, 24, 16]} />
                  <meshBasicMaterial color={C.eye} />
                </mesh>
                <mesh position={[0.04, 0.06, 0.07]}>
                  <sphereGeometry args={[0.04, 12, 8]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              </group>
              <mesh position={[sx * 0.52, -0.16, 0.45]} scale={[1, 0.6, 0.3]}>
                <sphereGeometry args={[0.12, 16, 12]} />
                <meshBasicMaterial color={C.cheek} transparent opacity={0.85} />
              </mesh>
              <mesh position={[sx * 0.34, 0.62, -0.08]} rotation={[-0.35, 0, -sx * 0.35]}>
                <coneGeometry args={[0.11, 0.36, 16]} />
                <Toon color={C.horn} />
              </mesh>
            </group>
          ))}
          <mesh ref={mouth} position={[0, -0.36, 0.72]} scale={[1, 0.15, 0.5]}>
            <sphereGeometry args={[0.11, 16, 12]} />
            <meshBasicMaterial color="#7a2e2e" />
          </mesh>
        </group>
      </group>

      {/* 간식 */}
      <mesh ref={treat} visible={false} position={[0, 4, 0.95]}>
        <dodecahedronGeometry args={[0.16]} />
        <Toon color={C.treat} />
      </mesh>
      <group ref={fx} />
    </group>
  );
}

export default function Dragon3D(props: { scale: number; reaction: Reaction; sleeping: boolean; reduced: boolean; onStroke: () => void; onPoke: () => void; fallback: React.ReactNode }) {
  return (
    <Canvas
      className="dragon-canvas"
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 2.1, 6], fov: 36 }}
      fallback={props.fallback}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-label="3D 아기 드래곤. 끌어서 쓰다듬거나 눌러서 콕 찔러 볼 수 있어요."
    >
      <hemisphereLight args={["#ffffff", "#cfe9de", 1.4]} />
      <directionalLight position={[3, 6, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <group position={[0, -1.25, 0]}>
        <Baby {...props} />
        <ContactShadows position={[0, 0.115, 0]} opacity={0.35} scale={5} blur={2.4} far={3} />
      </group>
    </Canvas>
  );
}
