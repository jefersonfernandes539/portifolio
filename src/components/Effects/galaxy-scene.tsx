"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LineSegments,
  LoopOnce,
  LoopRepeat,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Points,
  SRGBColorSpace,
  Skeleton,
  SkinnedMesh,
  Sprite,
  SphereGeometry,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

/** Avatar com esqueleto (Mixamo) e animações: idle, flying, slash-*, block, impact. */
export const AVATAR_URL = "/models/avatar.glb";
/** Tropa (Vanguard do Mixamo, pintado de branco) com a animação "death"; os demais clipes vêm do avatar. */
export const ENEMY_URL = "/models/enemy.glb";
/** Chefão "Legacy Code" (mesmo esqueleto). */
export const BOSS_URL = "/models/boss.glb";

const HERO_HEIGHT = 2.2; // altura em unidades da cena
const MODEL_HEIGHT = 180; // o avatar vem em centímetros
const HERO_SCALE = HERO_HEIGHT / MODEL_HEIGHT;

// Golpes: clipe, velocidade e momento (fração do clipe) em que a lâmina acerta
const SLASHES = [
  { clip: "slash-cross", speed: 1.7, hitAt: 0.38 },
  { clip: "slash-power", speed: 1.9, hitAt: 0.42 },
  { clip: "slash-down", speed: 1.6, hitAt: 0.42 },
] as const;

// Lâmina presa ao osso da mão direita (unidades do osso = centímetros)
const BLADE = { position: [0, 9, 3] as const, rotation: [-Math.PI / 2, 0, 0] as const, length: 1.25 };

const STRIKE_RADIUS = 2.8; // alcance do seu golpe
const STANDOFF = 1.15; // distância em que o inimigo para e ataca
const ENEMY_REACH = 2.1; // alcance do golpe do inimigo
const APPROACH_RUSH = 1.4; // aceleração extra do voo proporcional à distância
const ENEMY_SWING_SPEED = 1.05; // mais lento que o seu: dá para ver o golpe vindo
const START_LIVES = 3;

const AMBER = new Color("#f5c46b");
const SKY = new Color("#5ab4f0");
const GREEN = new Color("#4dff7c");
const CRIMSON = new Color("#ff2a45");

export type GameInput = {
  pointer: { x: number; y: number };
  attacks: number; // golpes pedidos ainda não executados
  blocking: boolean;
};

export type GameCallbacks = {
  onReady: () => void;
  onScore: (score: number) => void;
  onLives: (lives: number) => void;
  onGameOver: (score: number) => void;
  onBoss: (hp: number | null) => void; // vida do chefão (null = sem chefão)
  onBossDefeated: () => void;
};

/** Estado compartilhado entre o herói e o jogo (mutável, fora do React). */
type World = {
  hero: Vector3;
  fit: number;
  ready: boolean;
  over: boolean;
  blocking: boolean;
  attacking: boolean;
  invulnerableUntil: number;
  nearest: Vector3 | null;
  strike: () => void;
  heroHit: (from: Vector3) => void;
};

/* ------------------------------------------------------------------ */
/* Cenário                                                              */
/* ------------------------------------------------------------------ */

/** Estrelas em dobra: riscos de luz vindo em direção à câmera. */
function WarpStars({ count, speed }: { count: number; speed: React.RefObject<number> }) {
  const ref = useRef<LineSegments>(null);

  const { positions, colors, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 6);
    const colors = new Float32Array(count * 6);
    const seeds = new Float32Array(count * 3);
    const c = new Color();
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2 + Math.random() * 20;
      seeds[i * 3] = Math.cos(angle) * radius;
      seeds[i * 3 + 1] = Math.sin(angle) * radius;
      seeds[i * 3 + 2] = -Math.random() * 120;
      const tint = Math.random();
      c.set(tint < 0.12 ? AMBER : tint < 0.3 ? SKY : "#ffffff");
      colors.set([c.r, c.g, c.b, c.r * 0.15, c.g * 0.15, c.b * 0.15], i * 6);
    }
    return { positions, colors, seeds };
  }, [count]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const v = speed.current * delta;
    const trail = 0.6 + speed.current * 0.06;
    for (let i = 0; i < count; i++) {
      let z = seeds[i * 3 + 2] + v;
      if (z > 5) z -= 125;
      seeds[i * 3 + 2] = z;
      const x = seeds[i * 3];
      const y = seeds[i * 3 + 1];
      positions.set([x, y, z, x, y, z - trail], i * 6);
    }
    (ref.current.geometry.attributes.position as BufferAttribute).needsUpdate = true;
  });

  return (
    <lineSegments ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <lineBasicMaterial vertexColors transparent blending={AdditiveBlending} depthWrite={false} />
    </lineSegments>
  );
}

/* ------------------------------------------------------------------ */
/* Sabres de luz                                                        */
/* ------------------------------------------------------------------ */

type Marker = React.RefObject<Object3D | null>;

/** Monta um sabre (cabo + núcleo branco + halo colorido), em unidades da cena. */
function buildSaber(color: Color) {
  const half = BLADE.length / 2;
  const group = new Group();
  const hilt = new Mesh(
    new CylinderGeometry(0.028, 0.032, 0.24, 12),
    new MeshStandardMaterial({ color: "#2a2a2a", metalness: 0.9, roughness: 0.3 })
  );
  hilt.position.y = -0.12;
  const core = new Mesh(
    new CylinderGeometry(0.014, 0.018, BLADE.length, 12),
    new MeshBasicMaterial({ color: color.clone().lerp(new Color("#ffffff"), 0.75), toneMapped: false })
  );
  core.position.y = half;
  const halo = new Mesh(
    new CylinderGeometry(0.05, 0.06, BLADE.length + 0.05, 16, 1, true),
    new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.55,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    })
  );
  halo.position.y = half;
  group.add(hilt, core, halo);
  return { group, halo };
}

/** Seu sabre (verde), com marcadores de base e ponta usados pelo rastro. */
/* ------------------------------------------------------------------ */
/* "Escudo" do herói: um mouse de computador gigante no antebraço        */
/* ------------------------------------------------------------------ */

const SHIELD = {
  /** No antebraço esquerdo, em unidades do osso: meio do antebraço, por fora */
  position: [0, 17, -7] as [number, number, number],
  /** Comprimento do mouse (eixo do antebraço) */
  length: 0.62,
};

/** Mouse com dois botões, rodinha e luz RGB; o topo aponta para -Z (para fora do antebraço). */
function buildShield() {
  const group = new Group();
  const L = SHIELD.length;
  const W = L * 0.6;
  const H = L * 0.3;

  // Carcaça: elipsoide achatado, mais alto na parte de trás (palma)
  const shell = new SphereGeometry(1, 48, 32);
  const pos = shell.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Base reta, topo arredondado (topo = -Z)
    z = z > 0 ? z * 0.15 : z * (1 + 0.25 * -y);
    pos.setXYZ(i, x * (W / 2) * (1 - 0.12 * y), y * (L / 2), z * (H / 2));
  }
  shell.computeVertexNormals();

  const face = new MeshStandardMaterial({
    color: "#16181d",
    metalness: 0.4,
    roughness: 0.35,
    emissive: new Color(GREEN),
    emissiveIntensity: 0,
  });
  group.add(new Mesh(shell, face));

  const trim = new MeshStandardMaterial({ color: "#0a0b0e", metalness: 0.2, roughness: 0.6 });
  // Divisão entre os botões esquerdo e direito (metade da frente)
  const split = new Mesh(new BoxGeometry(0.012, L * 0.42, H * 0.6), trim);
  split.position.set(0, L * 0.27, -H * 0.38);
  group.add(split);
  // Divisão entre botões e palma
  const seam = new Mesh(new BoxGeometry(W * 0.86, 0.012, H * 0.7), trim);
  seam.position.set(0, L * 0.06, -H * 0.4);
  group.add(seam);

  // Rodinha de rolagem com brilho verde
  const wheelMaterial = new MeshStandardMaterial({
    color: "#2b2f36",
    metalness: 0.6,
    roughness: 0.3,
    emissive: new Color(GREEN),
    emissiveIntensity: 0.6,
  });
  const wheel = new Mesh(new CylinderGeometry(0.035, 0.035, 0.028, 24), wheelMaterial);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, L * 0.25, -H * 0.62);
  group.add(wheel);

  // Faixa de luz RGB na borda da base
  const strip = new Mesh(
    new TorusGeometry(1, 0.018, 8, 64),
    new MeshBasicMaterial({ color: GREEN })
  );
  strip.scale.set(W / 2, L / 2, 1);
  strip.position.z = 0.01;
  group.add(strip);

  // Brilho verde quando defende
  const glow = new PointLight(GREEN, 0, 3, 2);
  glow.position.set(0, 0, -0.6);
  group.add(glow);
  return { group, face, glow };
}

function HeroSaber({ base, tip }: { base: Marker; tip: Marker }) {
  const saber = useMemo(() => buildSaber(GREEN), []);
  const half = BLADE.length / 2;

  useFrame(({ clock }) => {
    const pulse = 1 + Math.sin(clock.elapsedTime * 14) * 0.06 + Math.sin(clock.elapsedTime * 31) * 0.03;
    saber.halo.scale.set(pulse, 1, pulse);
  });

  return (
    <group>
      <primitive object={saber.group} />
      <object3D ref={base} position={[0, BLADE.length * 0.55, 0]} />
      <object3D ref={tip} position={[0, BLADE.length, 0]} />
      <pointLight color={GREEN} intensity={1.2} distance={2.2} position={[0, half, 0]} />
    </group>
  );
}

const TRAIL_SEGMENTS = 12;

/** Rastro de luz do sabre (só durante golpes): fita com as últimas posições da lâmina. */
function BladeTrail({ base, tip, world }: { base: Marker; tip: Marker; world: World }) {
  const mesh = useRef<Mesh>(null);
  const a = useMemo(() => new Vector3(), []);
  const b = useMemo(() => new Vector3(), []);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const positions = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
    const colors = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
    const index: number[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      // Mais forte perto da lâmina, some no fim do rastro
      const fade = Math.pow(1 - i / (TRAIL_SEGMENTS - 1), 2.4) * 0.4;
      colors.set([GREEN.r * fade * 0.2, GREEN.g * fade * 0.2, GREEN.b * fade * 0.2], i * 6);
      colors.set([GREEN.r * fade, GREEN.g * fade, GREEN.b * fade], i * 6 + 3);
      if (i < TRAIL_SEGMENTS - 1) {
        const k = i * 2;
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    g.setAttribute("position", new BufferAttribute(positions, 3));
    g.setAttribute("color", new BufferAttribute(colors, 3));
    g.setIndex(index);
    return g;
  }, []);

  useFrame(() => {
    if (!base.current || !tip.current) return;
    base.current.getWorldPosition(a);
    tip.current.getWorldPosition(b);
    const pos = geometry.attributes.position as BufferAttribute;
    const arr = pos.array as Float32Array;
    if (world.attacking) {
      arr.copyWithin(6, 0, arr.length - 6); // empurra o histórico
      arr.set([a.x, a.y, a.z, b.x, b.y, b.z], 0);
    } else {
      // Fora do golpe, recolhe o rastro na lâmina
      for (let i = 0; i < TRAIL_SEGMENTS; i++) arr.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    }
    if (mesh.current) mesh.current.visible = world.attacking;
    pos.needsUpdate = true;
  });

  return (
    <mesh ref={mesh} geometry={geometry} frustumCulled={false} visible={false}>
      <meshBasicMaterial
        vertexColors
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        side={DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Animação                                                             */
/* ------------------------------------------------------------------ */

type Animated = { current: AnimationAction | null };

/** Troca de animação com transição suave. */
function crossPlay(
  who: Animated,
  next: AnimationAction | undefined,
  { once = false, speed = 1, fade = 0.15 } = {}
): AnimationAction | null {
  if (!next) return null;
  // Só ignora se já está tocando de verdade (pode ter sido parada por stopAllAction)
  if (who.current === next && !once && next.isRunning()) return next;
  next.reset();
  next.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
  next.clampWhenFinished = once;
  next.timeScale = speed;
  next.fadeIn(fade).play();
  if (who.current && who.current !== next) who.current.fadeOut(fade);
  who.current = next;
  return next;
}

const progressOf = (a: AnimationAction) => a.time / a.getClip().duration;

/* ------------------------------------------------------------------ */
/* Herói                                                                */
/* ------------------------------------------------------------------ */

function Hero({ world, input, onReady }: { world: World; input: GameInput; onReady: () => void }) {
  const gltf = useLoader(GLTFLoader, AVATAR_URL);
  const group = useRef<Group>(null);
  const bladeBase = useRef<Object3D>(null);
  const bladeTip = useRef<Object3D>(null);
  const bladeMount = useRef<Group>(null);
  const viewport = useThree((s) => s.viewport);
  const camera = useThree((s) => s.camera);
  const body = useRef<Group>(null);

  const shield = useMemo(() => buildShield(), []);
  const { mixer, actions, hand, forearm, skin } = useMemo(() => {
    const root = gltf.scene;
    const skin: MeshStandardMaterial[] = [];
    root.traverse((o) => {
      const m = (o as Mesh).material;
      if (m && (m as MeshStandardMaterial).isMeshStandardMaterial) skin.push(m as MeshStandardMaterial);
    });
    root.traverse((o) => {
      if ((o as Mesh).isMesh) o.frustumCulled = false;
    });
    const mixer = new AnimationMixer(root);
    const actions: Record<string, AnimationAction> = {};
    for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
    const hand = root.getObjectByName("mixamorigRightHand") ?? null;
    const forearm = root.getObjectByName("mixamorigLeftForeArm") ?? null;
    return { mixer, actions, hand, forearm, skin };
  }, [gltf]);

  // Reação ao ser atingido: empurrão, brilho vermelho e tremor de câmera
  const hit = useMemo(() => ({ offset: new Vector3(), push: new Vector3(), until: 0 }), []);

  const anim = useRef({
    current: null as AnimationAction | null,
    slash: 0,
    attack: null as AnimationAction | null,
    hitAt: 0,
    hitDone: true,
    hurtUntil: 0,
    // Tempo da cena que só avança com frames reais (ignora travadas de carregamento)
    elapsed: 0,
  });

  // Prende o sabre na mão, registra a reação a golpes e avisa que carregou
  useEffect(() => {
    const mount = bladeMount.current;
    if (hand && mount) {
      hand.add(mount);
      mount.position.set(...BLADE.position);
      mount.rotation.set(...BLADE.rotation);
      mount.scale.setScalar(1 / HERO_SCALE);
    }
    if (forearm) {
      forearm.add(shield.group);
      shield.group.position.set(...SHIELD.position);
      shield.group.scale.setScalar(1 / HERO_SCALE);
    }
    world.heroHit = (from) => {
      hit.push.subVectors(world.hero, from).setY(0).normalize().multiplyScalar(4.5);
      hit.until = performance.now() + 450;
      const a = anim.current;
      a.attack = null;
      a.hitDone = true;
      a.hurtUntil = performance.now() + 900;
      crossPlay(a, actions["impact"], { once: true, speed: 1, fade: 0.05 });
    };
    onReady();
    const state = anim.current;
    return () => {
      mount?.parent?.remove(mount);
      shield.group.parent?.remove(shield.group);
      mixer.stopAllAction();
      // Sem isso, ao remontar (StrictMode) o "flying" parado não volta a tocar → T-pose
      state.current = null;
      state.attack = null;
    };
  }, [hand, forearm, shield, onReady, world, actions, mixer, hit]);

  useFrame((_, rawDelta) => {
    const g = group.current;
    if (!g) return;
    const a = anim.current;
    const now = performance.now();
    // Os primeiros frames travam compilando shaders: limita o delta para a
    // entrada voando não "passar" enquanto a tela ainda está congelada
    const delta = Math.min(rawDelta, 1 / 30);
    a.elapsed += delta;
    const t = a.elapsed;
    const k = (rate: number) => Math.min(1, delta * rate);
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));

    // Movimento: entra voando pela esquerda e depois segue o ponteiro
    const enter = Math.min(t / 2.2, 1);
    const ease = 1 - Math.pow(1 - enter, 3);
    const range = Math.min(3, viewport.width * 0.3);
    const tx = -9 * (1 - ease) + clamp(input.pointer.x) * range;
    const ty = -2.5 * (1 - ease) + clamp(input.pointer.y) * 1.1 + Math.sin(t * 1.4) * 0.08;
    g.position.x += (tx - g.position.x) * k(5);
    g.position.y += (ty - g.position.y) * k(5);
    world.hero.copy(g.position);

    // Vira para o inimigo mais próximo (limitado, para o rosto continuar visível)
    let yaw = 0.35;
    if (world.nearest) {
      const dx = world.nearest.x - g.position.x;
      const dz = world.nearest.z - g.position.z;
      yaw = Math.max(-0.75, Math.min(0.75, Math.atan2(dx, dz + 2.5) * 0.7));
    }
    g.rotation.y += (yaw - g.rotation.y) * k(8);
    g.rotation.z += ((g.position.x - tx) * 0.08 - g.rotation.z) * k(4);

    // Máquina de estados das animações
    const intro = t < 2.2;
    const hurting = now < a.hurtUntil;
    const running = a.attack !== null && a.attack.isRunning();
    const progress = running && a.attack ? progressOf(a.attack) : 1;

    if (input.attacks > 0) {
      if (!intro && !hurting && !world.over && progress > 0.6) {
        const s = SLASHES[a.slash % SLASHES.length];
        a.slash++;
        a.attack = crossPlay(a, actions[s.clip], { once: true, speed: s.speed, fade: 0.08 });
        a.hitAt = s.hitAt;
        a.hitDone = false;
      }
      input.attacks = 0;
    }

    const attack = a.attack;
    if (attack && !a.hitDone && progressOf(attack) >= a.hitAt) {
      a.hitDone = true;
      world.strike();
    }
    const attacking = attack !== null && attack.isRunning();
    if (!attacking) a.attack = null;
    world.attacking = attacking;
    world.blocking = !attacking && !hurting && input.blocking;

    if (!attacking && !hurting) {
      if (intro) crossPlay(a, actions["flying"]);
      else if (world.blocking) crossPlay(a, actions["block"], { fade: 0.1 });
      else crossPlay(a, actions["idle"], { fade: 0.25 });
    }

    // Escudo acende ao defender
    const shieldOn = world.blocking ? 1 : 0;
    shield.face.emissiveIntensity += (shieldOn * 0.08 - shield.face.emissiveIntensity) * Math.min(1, delta * 10);
    shield.glow.intensity += (shieldOn * 2 - shield.glow.intensity) * Math.min(1, delta * 10);

    // Empurrão (decai rápido), brilho vermelho e tremor de câmera
    hit.offset.addScaledVector(hit.push, delta);
    hit.push.multiplyScalar(Math.pow(0.02, delta));
    hit.offset.multiplyScalar(Math.pow(0.08, delta));
    if (body.current) {
      body.current.position.copy(hit.offset);
      body.current.rotation.x = -Math.min(0.5, hit.push.length() * 0.1);
    }
    const flash = Math.max(0, (hit.until - now) / 450);
    for (const m of skin) {
      m.emissive.setRGB(flash * 0.9, flash * 0.08, flash * 0.1);
    }
    camera.position.x = flash > 0 ? Math.sin(now * 0.09) * 0.08 * flash : 0;
    camera.position.y = 0.2 + (flash > 0 ? Math.cos(now * 0.11) * 0.06 * flash : 0);

    mixer.update(delta);
  });

  return (
    <>
      <group ref={group} position={[-9, -2.5, 0]} scale={world.fit}>
        <group ref={body}>
          {/* O centro do corpo fica na origem do grupo */}
          <primitive object={gltf.scene} scale={HERO_SCALE} position={[0, -HERO_HEIGHT / 2, 0]} />
          <group ref={bladeMount}>
            <HeroSaber base={bladeBase} tip={bladeTip} />
          </group>
        </group>
      </group>
      {/* Fora do grupo: o rastro já usa coordenadas do mundo */}
      <BladeTrail base={bladeBase} tip={bladeTip} world={world} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Faíscas                                                              */
/* ------------------------------------------------------------------ */

/** Partículas de explosão e de choque de sabres (um único sistema reaproveitado). */
function useSparks(count: number) {
  return useMemo(() => {
    const positions = new Float32Array(count * 3).fill(9999);
    const colors = new Float32Array(count * 3);
    const velocity = new Float32Array(count * 3);
    const life = new Float32Array(count);
    let cursor = 0;
    const c = new Color();
    const burst = (at: Vector3, color: Color, amount: number, power = 5) => {
      for (let n = 0; n < amount; n++) {
        const i = cursor;
        cursor = (cursor + 1) % count;
        positions.set([at.x, at.y, at.z], i * 3);
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        const sp = 1.5 + Math.random() * power;
        velocity.set([r * Math.cos(th) * sp, u * sp, r * Math.sin(th) * sp], i * 3);
        c.copy(Math.random() < 0.25 ? AMBER : color);
        colors.set([c.r, c.g, c.b], i * 3);
        life[i] = 0.4 + Math.random() * 0.5;
      }
    };
    const update = (dt: number) => {
      for (let i = 0; i < life.length; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (life[i] <= 0) {
          positions[i * 3] = 9999;
          continue;
        }
        for (let k = 0; k < 3; k++) {
          positions[i * 3 + k] += velocity[i * 3 + k] * dt;
          velocity[i * 3 + k] *= 0.95;
        }
      }
    };
    return { positions, colors, burst, update };
  }, [count]);
}

/* ------------------------------------------------------------------ */
/* Inimigos                                                             */
/* ------------------------------------------------------------------ */

// Tropa: cada inimigo carrega o nome de um bug de verdade
const BUG_LABELS = [
  "NullPointerException",
  "404 Not Found",
  "Memory Leak",
  "Race Condition",
  "Stack Overflow",
  "undefined is not a function",
  "Deadlock",
  "Off-by-one",
  "Infinite Loop",
  "CORS Error",
];
const BOSS_LABEL = "LEGACY CODE";
const BOSS_HP = 3;
const BOSS_FIRST_AT = 100; // pontos para o chefão aparecer
const BOSS_EVERY = 150;
const BOSS_SIZE = 1.3;

/** Etiqueta em canvas (texto mono com fundo escuro), usada como sprite. */
function makeLabel(text: string, color: string, big = false) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const size = big ? 46 : 34;
  ctx.font = `600 ${size}px ui-monospace, Menlo, Consolas, monospace`;
  const width = Math.ceil(ctx.measureText(text).width) + 40;
  canvas.width = width;
  canvas.height = size + 28;
  ctx.font = `600 ${size}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillStyle = "rgba(10,10,12,0.72)";
  ctx.beginPath();
  ctx.roundRect(0, 0, canvas.width, canvas.height, 10);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 20, canvas.height / 2 + 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { texture, aspect: canvas.width / canvas.height };
}

/** Alguns modelos vêm com uma malha por esqueleto: liga todas ao primeiro esqueleto. */
function unifySkeletons(root: Object3D) {
  const meshes: SkinnedMesh[] = [];
  root.traverse((o) => {
    if ((o as SkinnedMesh).isSkinnedMesh) meshes.push(o as SkinnedMesh);
  });
  if (meshes.length < 2) return;
  const main = meshes[0].skeleton;
  const byName = new Map(main.bones.map((b) => [b.name, b]));
  for (const mesh of meshes.slice(1)) {
    const bones = mesh.skeleton.bones.map((b) => byName.get(b.name) ?? b);
    mesh.bind(new Skeleton(bones, mesh.skeleton.boneInverses), mesh.bindMatrix);
  }
}

/**
 * Alguns modelos (ex.: Vanguard) têm cada osso duplicado como "filho fantasma" de mesmo nome.
 * O GLTFLoader renomeia o osso verdadeiro para "Nome_1" e as animações acabariam mexendo só no
 * fantasma. Aqui o nome original volta para o osso verdadeiro.
 */
function fixDuplicateBones(root: Object3D) {
  root.traverse((o) => {
    const match = /^(.*)_\d+$/.exec(o.name);
    if (!match) return;
    const ghost = o.children.find((c) => c.name === match[1]);
    if (!ghost) return;
    ghost.name = `${match[1]}_ghost`;
    o.name = match[1];
  });
}

type EnemyState = "off" | "approach" | "attack" | "recover" | "dying";

type Enemy = Animated & {
  boss: boolean;
  root: Group;
  mixer: AnimationMixer;
  fly?: AnimationAction;
  idle?: AnimationAction;
  hurt?: AnimationAction;
  slashes: (AnimationAction | undefined)[];
  death?: AnimationAction;
  materials: Material[];
  halos: Mesh[];
  label: Sprite;
  state: EnemyState;
  pos: Vector3;
  velocity: Vector3;
  speed: number;
  t: number;
  hitAt: number;
  hitDone: boolean;
  attack: AnimationAction | null;
  wait: number;
  lane: number; // altura preferida, para não se amontoarem
  hp: number;
};

type Look = (m: MeshStandardMaterial) => void;

/** Cria um inimigo a partir de um modelo com esqueleto Mixamo. */
function makeEnemy(
  scene: Object3D,
  clips: Record<string, AnimationClip>,
  { boss, look, label }: { boss: boolean; look: Look; label: { texture: CanvasTexture; aspect: number } }
): Enemy {
  const size = new Box3().setFromObject(scene).getSize(new Vector3());
  const scale = HERO_HEIGHT / Math.max(size.y, 0.0001);
  const model = cloneSkinned(scene);
  fixDuplicateBones(model);
  unifySkeletons(model);

  const materials: Material[] = [];
  model.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    // Materiais próprios: cada inimigo pode sumir sozinho
    const own = (m: Material) => {
      const c = m.clone() as MeshStandardMaterial;
      look(c);
      materials.push(c);
      return c;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
  });
  model.scale.setScalar(scale);
  model.position.y = -HERO_HEIGHT / 2;

  // Sabre vermelho (o chefão usa um de lâmina dupla)
  const halos: Mesh[] = [];
  const hand = model.getObjectByName("mixamorigRightHand");
  const mount = new Group();
  mount.position.set(...BLADE.position);
  mount.rotation.set(...BLADE.rotation);
  mount.scale.setScalar(1 / scale);
  hand?.add(mount);
  const blades = boss ? [0, Math.PI] : [0];
  for (const turn of blades) {
    const saber = buildSaber(CRIMSON);
    saber.group.rotation.z = turn;
    mount.add(saber.group);
    halos.push(saber.halo);
  }
  // Sem PointLight aqui: luzes que aparecem/somem com o inimigo mudam a contagem
  // de luzes da cena e forçam recompilar todos os shaders (travadas no jogo)

  // Etiqueta com o nome do bug, acima da cabeça
  const sprite = new Sprite(new SpriteMaterial({ map: label.texture, transparent: true, depthWrite: false }));
  const h = boss ? 0.34 : 0.24;
  sprite.scale.set(h * label.aspect, h, 1);
  sprite.position.y = HERO_HEIGHT / 2 + (boss ? 0.45 : 0.3);

  const root = new Group();
  root.rotation.order = "YXZ";
  root.visible = false;
  root.add(model, sprite);

  const mixer = new AnimationMixer(model);
  const act = (name: string) => (clips[name] ? mixer.clipAction(clips[name]) : undefined);
  return {
    boss,
    root,
    mixer,
    current: null,
    fly: act("flying"),
    idle: act("idle"),
    hurt: act("impact"),
    slashes: SLASHES.map((s) => act(s.clip)),
    death: act("death"),
    materials,
    halos,
    label: sprite,
    state: "off",
    pos: new Vector3(),
    velocity: new Vector3(),
    speed: 0,
    t: 0,
    hitAt: 0,
    hitDone: true,
    attack: null,
    wait: 0,
    lane: 0,
    hp: 1,
  };
}

function Squad({
  world,
  callbacks,
  round,
  lite,
}: {
  world: World;
  callbacks: GameCallbacks;
  round: number;
  lite: boolean;
}) {
  const [heroGltf, enemyGltf, bossGltf] = useLoader(GLTFLoader, [AVATAR_URL, ENEMY_URL, BOSS_URL]);
  const viewport = useThree((s) => s.viewport);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const container = useRef<Group>(null);
  const sparksRef = useRef<Points>(null);
  const sparks = useSparks(lite ? 400 : 800);
  const tmp = useMemo(() => new Vector3(), []);
  const max = lite ? 3 : 5;

  const labels = useMemo(() => BUG_LABELS.map((text) => makeLabel(text, "#ff5c70")), []);

  // Pool: tropa (armadura branca) + chefão (armadura preta, sabre duplo)
  const { troopers, boss, all } = useMemo(() => {
    const clips: Record<string, AnimationClip> = {};
    for (const clip of heroGltf.animations) clips[clip.name] = clip;
    // Clipes do inimigo podem apontar para "Osso_1" (ver fixDuplicateBones): volta ao nome original
    for (const clip of enemyGltf.animations) {
      const fixed = clip.clone();
      for (const track of fixed.tracks) track.name = track.name.replace(/_\d+\./, ".");
      clips[clip.name] = fixed;
    }
    const whiteArmor: Look = (m) => {
      if (/visor/i.test(m.name)) {
        // Visor escuro com brilho vermelho de "bug"
        m.map = null;
        m.color = new Color("#0b0b0e");
        m.emissive = new Color("#ff2a45");
        m.emissiveIntensity = 0.35;
        m.roughness = 0.15;
        m.metalness = 0.6;
        return;
      }
      // Armadura branca: a textura original vira sombreamento das fendas e correias
      m.aoMap = m.map;
      m.aoMapIntensity = 1;
      m.map = null;
      m.color = new Color("#eceef2");
      m.roughness = 0.32;
      m.metalness = 0.1;
    };
    const darkArmor: Look = (m) => {
      m.color = new Color("#5a5a62");
      m.roughness = 0.45;
      m.metalness = 0.5;
    };
    const troopers = Array.from({ length: max }, (_, i) =>
      makeEnemy(enemyGltf.scene, clips, { boss: false, look: whiteArmor, label: labels[i % labels.length] })
    );
    const boss = makeEnemy(bossGltf.scene, clips, {
      boss: true,
      look: darkArmor,
      label: makeLabel(BOSS_LABEL, "#f5c46b", true),
    });
    return { troopers, boss, all: [...troopers, boss] };
  }, [heroGltf, enemyGltf, bossGltf, max, labels]);

  useEffect(() => {
    const parent = container.current;
    if (!parent) return;
    for (const e of all) parent.add(e.root);
    // Pré-compila os shaders dos inimigos agora, e não no meio da luta
    for (const e of all) e.root.visible = true;
    gl.compile(scene, camera);
    for (const e of all) e.root.visible = false;
    return () => {
      for (const e of all) {
        parent.remove(e.root);
        e.mixer.stopAllAction();
      }
    };
  }, [all, gl, scene, camera]);

  const state = useRef({ score: 0, lives: START_LIVES, nextSpawn: 3, nextBoss: BOSS_FIRST_AT, clock: 0 });

  const setOpacity = (e: Enemy, value: number) => {
    for (const m of [...e.materials, e.label.material]) {
      const transparent = value < 1 || m === e.label.material;
      if (m.transparent !== transparent) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      m.opacity = value;
    }
  };

  const kill = (e: Enemy) => {
    e.state = "dying";
    e.t = 0;
    e.attack = null;
    tmp.subVectors(e.pos, world.hero).setY(0).normalize();
    e.velocity.copy(tmp).multiplyScalar(2.2).setY(0.6); // arremessado para trás
    crossPlay(e, e.death, { once: true, speed: 1.4, fade: 0.08 });
    sparks.burst(tmp.copy(e.pos).setY(e.pos.y + 0.3 * world.fit), CRIMSON, e.boss ? 120 : 50, e.boss ? 8 : 5);
    if (e.boss) callbacks.onBoss(null);
  };

  const spawn = (e: Enemy, s: { score: number }) => {
    const side = Math.random() < 0.5 ? -1 : 1;
    e.pos.set(side * (viewport.width / 2 + 2), -1 + Math.random() * 2.2, -1.5 + Math.random() * 1.5);
    e.speed = e.boss ? 2.8 : 2.2 + Math.min(s.score / 120, 2);
    e.lane = e.boss ? 0.15 : (Math.random() * 2 - 1) * 0.5;
    e.hp = e.boss ? BOSS_HP : 1;
    e.state = "approach";
    e.t = 0;
    e.root.visible = true;
    e.root.rotation.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    setOpacity(e, 1);
    e.current = null;
    e.mixer.stopAllAction();
    crossPlay(e, e.fly, { fade: 0.1 });
    if (!e.boss) {
      const label = labels[Math.floor(Math.random() * labels.length)];
      e.label.material.map = label.texture;
      e.label.scale.set(0.24 * label.aspect, 0.24, 1);
    } else callbacks.onBoss(BOSS_HP);
  };

  // Nova partida
  useEffect(() => {
    const s = state.current;
    s.score = 0;
    s.lives = START_LIVES;
    s.nextSpawn = s.clock + 3;
    s.nextBoss = BOSS_FIRST_AT;
    for (const e of all) {
      e.state = "off";
      e.root.visible = false;
    }
    world.over = false;
    world.invulnerableUntil = 0;
    callbacks.onScore(0);
    callbacks.onLives(START_LIVES);
    callbacks.onBoss(null);
  }, [round, all, world, callbacks]);

  // Seu golpe: derruba a tropa ao alcance; o chefão aguenta 3 golpes
  useEffect(() => {
    world.strike = () => {
      const s = state.current;
      let hits = 0;
      for (const e of all) {
        if (e.state === "off" || e.state === "dying") continue;
        const reach = STRIKE_RADIUS * world.fit * (e.boss ? 1.15 : 1);
        if (e.pos.distanceTo(world.hero) >= reach) continue;
        e.hp -= 1;
        if (e.hp > 0) {
          // Chefão atingido: recua cambaleando
          sparks.burst(tmp.lerpVectors(e.pos, world.hero, 0.4).setY(e.pos.y + 0.4), CRIMSON, 45, 6);
          e.attack = null;
          e.state = "recover";
          e.t = 0;
          e.wait = 0.9;
          e.velocity.set(Math.sign(e.pos.x - world.hero.x || 1) * 3.5, 0, 0);
          crossPlay(e, e.hurt, { once: true, speed: 1.2, fade: 0.08 });
          callbacks.onBoss(e.hp);
          continue;
        }
        kill(e);
        if (e.boss) {
          s.score += 100;
          callbacks.onBossDefeated();
        } else hits++;
      }
      if (hits) s.score += hits * 10 + (hits > 1 ? hits * 5 : 0); // combo
      callbacks.onScore(s.score);
    };
  });

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    s.clock += dt;
    const now = performance.now();
    const fit = world.fit;
    const bossActive = boss.state !== "off";

    // Chefão: aparece ao atingir a pontuação
    if (world.ready && !world.over && !bossActive && s.score >= s.nextBoss) {
      spawn(boss, s);
      s.nextBoss += BOSS_EVERY;
    }
    // Tropa: pelas laterais, cada vez mais frequente (menos durante o chefão)
    if (world.ready && !world.over && s.clock >= s.nextSpawn) {
      const e = troopers.find((x) => x.state === "off");
      if (e) spawn(e, s);
      const interval = Math.max(1.1, 2.8 - s.score / 250);
      s.nextSpawn = s.clock + (bossActive ? interval * 2.2 : interval);
    }

    let nearest: Enemy | null = null;
    let nearestDist = Infinity;

    for (const e of all) {
      if (e.state === "off") continue;
      e.t += dt;
      const size = e.boss ? BOSS_SIZE : 1;
      tmp.subVectors(world.hero, e.pos);
      const flatDist = Math.hypot(tmp.x, tmp.z);
      const dist = tmp.length();

      if (e.state === "approach") {
        // Voa até ficar ao lado do herói, na altura da sua "faixa"
        const goalX = world.hero.x + Math.sign(e.pos.x - world.hero.x || 1) * STANDOFF * fit * size;
        const goalY = world.hero.y + e.lane;
        tmp.set(goalX - e.pos.x, goalY - e.pos.y, world.hero.z - e.pos.z);
        const left = tmp.length();
        // Rápido quando longe, desacelerando ao chegar (evita o voo arrastado)
        const flySpeed = e.speed + left * APPROACH_RUSH;
        if (left > 0.25) e.pos.addScaledVector(tmp.normalize(), Math.min(flySpeed * dt, left));
        else {
          const i = Math.floor(Math.random() * SLASHES.length);
          const swing = e.boss ? ENEMY_SWING_SPEED * 1.3 : ENEMY_SWING_SPEED;
          e.attack = crossPlay(e, e.slashes[i], { once: true, speed: swing, fade: 0.12 });
          e.hitAt = SLASHES[i].hitAt;
          e.hitDone = false;
          e.state = "attack";
          e.t = 0;
        }
      } else if (e.state === "attack") {
        const a = e.attack;
        if (a && !e.hitDone && progressOf(a) >= e.hitAt) {
          e.hitDone = true;
          if (!world.over && dist < ENEMY_REACH * fit * size) {
            tmp.lerpVectors(e.pos, world.hero, 0.5).setY(world.hero.y + 0.3 * fit);
            if (world.blocking) {
              // Defesa no tempo certo: choque de sabres e o inimigo é empurrado
              sparks.burst(tmp, GREEN, 40, 7);
              s.score += 5;
              callbacks.onScore(s.score);
              e.velocity.set(Math.sign(e.pos.x - world.hero.x || 1) * 3, 0, 0);
              e.state = "recover";
              e.t = 0;
              e.wait = 1.4;
              crossPlay(e, e.idle, { fade: 0.15 });
            } else if (now >= world.invulnerableUntil) {
              sparks.burst(tmp, CRIMSON, 30, 4);
              s.lives -= 1;
              callbacks.onLives(s.lives);
              world.invulnerableUntil = now + 1200;
              world.heroHit(e.pos);
              if (s.lives <= 0) {
                world.over = true;
                for (const other of all) if (other.state !== "off" && other.state !== "dying") kill(other);
                callbacks.onGameOver(s.score);
              }
            }
          }
        }
        if (e.state === "attack" && (!a || !a.isRunning())) {
          e.state = "recover";
          e.t = 0;
          e.wait = e.boss ? 0.5 + Math.random() * 0.5 : 0.9 + Math.random() * 0.9;
          e.velocity.set(Math.sign(e.pos.x - world.hero.x || 1) * 1.2, 0, 0);
          crossPlay(e, e.idle, { fade: 0.2 });
        }
      } else if (e.state === "recover") {
        // Recua um pouco e volta a atacar
        e.pos.addScaledVector(e.velocity, dt);
        e.velocity.multiplyScalar(0.92);
        if (e.t > e.wait) {
          e.state = "approach";
          e.t = 0;
          crossPlay(e, e.fly, { fade: 0.25 });
        }
      } else if (e.state === "dying") {
        e.pos.addScaledVector(e.velocity, dt);
        e.velocity.multiplyScalar(0.97);
        if (e.t > 1.5) setOpacity(e, Math.max(0, 1 - (e.t - 1.5) / 0.6));
        if (e.t > 2.1) {
          sparks.burst(e.pos, CRIMSON, 24, 3);
          e.state = "off";
          e.root.visible = false;
        }
      }

      // Posição, direção e inclinação do voo
      e.root.position.copy(e.pos);
      e.root.scale.setScalar(fit * size);
      if (e.state !== "dying") {
        const yaw = Math.atan2(world.hero.x - e.pos.x, world.hero.z - e.pos.z);
        let diff = yaw - e.root.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        e.root.rotation.y += diff * Math.min(1, dt * 6);
      }
      const tilt = e.state === "approach" ? 0.35 : 0;
      e.root.rotation.x += (tilt - e.root.rotation.x) * Math.min(1, dt * 4);
      e.root.position.y += Math.sin(clock.elapsedTime * 2 + e.lane * 5) * 0.04;

      const pulse = 1 + Math.sin(clock.elapsedTime * 17 + e.lane * 9) * 0.07;
      for (const halo of e.halos) halo.scale.set(pulse, 1, pulse);
      e.mixer.update(dt);

      if (e.state !== "dying" && flatDist < nearestDist) {
        nearestDist = flatDist;
        nearest = e;
      }
    }
    world.nearest = nearest && nearestDist < 8 ? nearest.pos : null;

    sparks.update(dt);
    if (sparksRef.current) (sparksRef.current.geometry.attributes.position as BufferAttribute).needsUpdate = true;
  });

  return (
    <>
      <group ref={container} />
      <points ref={sparksRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sparks.positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[sparks.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.08}
          vertexColors
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Cena                                                                 */
/* ------------------------------------------------------------------ */

type SceneProps = {
  lite: boolean;
  reducedMotion: boolean;
  input: GameInput;
  callbacks: GameCallbacks;
  round: number;
};

function Scene({ lite, reducedMotion, input, callbacks, round }: SceneProps) {
  const viewport = useThree((s) => s.viewport);
  const world = useMemo<World>(
    () => ({
      hero: new Vector3(),
      fit: 1,
      ready: false,
      over: false,
      blocking: false,
      attacking: false,
      invulnerableUntil: 0,
      nearest: null,
      strike: () => {},
      heroHit: (from: Vector3) => void from,
    }),
    []
  );
  // Em tela estreita (celular) tudo fica um pouco menor
  useEffect(() => {
    world.fit = Math.min(1, Math.max(0.62, viewport.width / 7));
  }, [world, viewport.width]);

  const { onReady: notifyReady } = callbacks;
  const onReady = useMemo(
    () => () => {
      world.ready = true;
      notifyReady();
    },
    [world, notifyReady]
  );

  const speed = useRef(reducedMotion ? 2 : 0);
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const target = clock.elapsedTime < 1.2 ? 90 : 24;
    speed.current += (target - speed.current) * 0.04;
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <hemisphereLight args={["#b8c8e8", "#2a1418", 0.9]} />
      <directionalLight color={AMBER} intensity={2.2} position={[4, 3, 4]} />
      <directionalLight color={SKY} intensity={1.8} position={[-4, 1, -3]} />
      <directionalLight color="#ffffff" intensity={1} position={[0, 2, 6]} />
      <WarpStars count={lite ? 900 : 2400} speed={speed} />
      <Suspense fallback={null}>
        <Hero world={world} input={input} onReady={onReady} />
        <Squad world={world} callbacks={callbacks} round={round} lite={lite} />
      </Suspense>
    </>
  );
}

export default function GalaxyScene(props: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.2, 7], fov: 50 }}
      dpr={props.lite ? 1 : [1, 1.5]}
      gl={{ antialias: !props.lite, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.setClearColor("#000000")}
    >
      <Scene {...props} />
    </Canvas>
  );
}
