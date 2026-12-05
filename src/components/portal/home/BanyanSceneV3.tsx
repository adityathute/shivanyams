/*
 * File Location: shivanyams/src/components/portal/home/BanyanSceneV3.tsx
 * Reference Repositories: shivanya-sdk (sdk-v2, v1.0.0 reference); shivanya-auth (auth-v2, v1.0.0 reference). Read-only.
 * Repository Commit: 5ce706950f915edc07459a95127ed6eb2cd5bb7e
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Restore existing in-flow responsive life-content-layout height, absolute canvas host with explicit dimensions and pixel-based orthographic frustum; verify camera framing and preserve isolated tree-only rendering. Isolated procedural Three.js preview. Four app-local React components (BanyanSceneV3, TreeModel, SceneCamera, PreviewLights), R3F Canvas and mesh/light primitives; native tester controls reuse existing hero selectors. No new CSS selectors, SDK components or image assets. Browser, SDK inventory and full lint/build audit pending.
 */
"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type BanyanSeason = "winter" | "spring" | "summer" | "monsoon" | "post-monsoon";
export type BanyanEnvironment = { name: BanyanSeason; green: number; leaves: number; moisture: number; wind: number };
type Props = { environmentAt: (date: Date, season: BanyanSeason | "auto") => BanyanEnvironment; testerEnabled: boolean };
const SEASONS: BanyanSeason[] = ["spring", "summer", "monsoon", "post-monsoon", "winter"];
const SEASON_LABELS: Record<BanyanSeason, string> = { spring: "Spring", summer: "Summer", monsoon: "Monsoon", "post-monsoon": "Post-monsoon", winter: "Winter" };
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const seedRandom = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const MAX_LEAVES = 14000;
const WIND_CODE = `
vec3 banyanSway(vec3 p) {
  float h = clamp(p.y / 6.8, 0.0, 1.0);
  float gust = sin(uBanyanTime * 1.3 + p.z * .55) * .65 + sin(uBanyanTime * 2.6 + p.x * .7) * .35;
  return vec3((.045 + gust * .12) * h * h * uBanyanWind, 0., sin(uBanyanTime * 1.05 + p.x * .8) * .065 * h * h * uBanyanWind);
}`;

type Wood = { curve: THREE.CatmullRomCurve3; radius: number; tip: number; segments: number; sides: number; aerial?: boolean };
type Leaf = { position: THREE.Vector3; rotation: THREE.Quaternion; size: number; shade: number };

// Tapered, fluted branch tubes with continuous curved centerlines and vertex bark tones.
function barkTube(wood: Wood, random: () => number) {
  const { curve, radius, tip, segments, sides, aerial } = wood;
  const frames = curve.computeFrenetFrames(segments, false);
  const pos: number[] = [], colors: number[] = [], indices: number[] = [], flex: number[] = [];
  const phase = random() * Math.PI * 2;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, point = curve.getPointAt(t);
    const r = tip + (radius - tip) * Math.pow(1 - t, .84);
    for (let j = 0; j < sides; j++) {
      const a = j * Math.PI * 2 / sides;
      const grooves = Math.sin(a * 7 + phase + t * 4) * .075 + Math.cos(a * 3 - t * 5 + phase) * .12;
      const rr = r * (1 + grooves * (aerial ? .35 : 1));
      const p = point.clone().addScaledVector(frames.normals[i], Math.cos(a) * rr).addScaledVector(frames.binormals[i], Math.sin(a) * rr);
      pos.push(p.x, p.y, p.z);
      const tone = .67 + .23 * Math.cos(a * 5 + t * 7 + phase) + .10 * Math.sin(t * 28 + a * 8);
      colors.push(.56 * tone, .32 * tone, .15 * tone);
      flex.push(aerial && curve.getPoint(1).y > .15 ? 1 + t : 1);
      if (i < segments) {
        const x = i * sides + j, y = i * sides + (j + 1) % sides;
        indices.push(x, y, x + sides, y, y + sides, x + sides);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("rootFlex", new THREE.Float32BufferAttribute(flex, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function leafGeometry() {
  const points: number[] = [], colors: number[] = [], indices: number[] = [];
  const rows = 6, cols = 5;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, width = .36 * Math.pow(Math.sin(Math.PI * t), .82) + .008;
    for (let j = 0; j < cols; j++) {
      const side = j / (cols - 1) * 2 - 1;
      points.push(side * width, t, .095 * Math.sin(Math.PI * t) * (1 - side * side) - .18 * t * t);
      const shade = .82 + .13 * (1 - Math.abs(side)) + .05 * Math.cos(t * Math.PI * 4);
      colors.push(shade, shade, shade * .91);
      if (i < rows && j < cols - 1) {
        const a = i * cols + j; indices.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}

function buildTree() {
  const rand = seedRandom(94715), wood: Wood[] = [], aerial: Wood[] = [], leaves: Leaf[] = [];
  const add = (points: THREE.Vector3[], radius: number, tip: number, segments = 20, sides = 10, isAerial = false) => {
    const branch = { curve: new THREE.CatmullRomCurve3(points), radius, tip, segments, sides, aerial: isAerial };
    (isAerial ? aerial : wood).push(branch);
    return branch.curve;
  };
  // Several interwoven main stems give the characteristic banyan trunk, not a cylinder.
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    add([v(Math.cos(a) * .45, 0, Math.sin(a) * .42), v(Math.cos(a + .5) * .28, 1.25, Math.sin(a) * .25), v(Math.cos(a + 1) * .35, 2.5, Math.sin(a + .3) * .29), v(Math.cos(a) * .67, 3.6, Math.sin(a) * .53)], .34 + rand() * .13, .12, 28, 16);
  }
  // Buttress roots stay attached to the trunk and rest at the invisible ground plane.
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 2 / 10 + rand() * .35, d = 1.0 + rand() * .68;
    add([v(Math.cos(a) * .19, .9, Math.sin(a) * .19), v(Math.cos(a) * .53, .26, Math.sin(a) * .48), v(Math.cos(a) * d * .72, .09, Math.sin(a) * d * .65), v(Math.cos(a) * d, .025, Math.sin(a) * d * .9)], .23 + rand() * .13, .022, 17, 10);
  }
  const clusters: { center: THREE.Vector3; width: number; height: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399963 + (rand() - .5) * .45;
    const spread = 2.15 + rand() * 1.55, y = 3.65 + rand() * 1.35;
    const start = v(Math.cos(a) * .22, 2.05 + rand() * .8, Math.sin(a) * .22);
    const elbow = v(Math.cos(a) * spread * .51, y - .52, Math.sin(a) * spread * .43);
    const end = v(Math.cos(a) * spread, y, Math.sin(a) * spread * .67);
    const main = add([start, v(Math.cos(a) * .70, 3.05, Math.sin(a) * .54), elbow, end], .24 + rand() * .12, .027, 24, 12);
    for (let j = 0; j < 5; j++) {
      const base = main.getPointAt(.36 + j * .13), angle = a + (j % 2 ? -1 : 1) * (.45 + rand() * .85);
      const length = .70 + rand() * 1.0;
      const tip = base.clone().add(v(Math.cos(angle) * length, .55 + rand() * .95, Math.sin(angle) * length * .76));
      add([base, base.clone().lerp(tip, .5).add(v(.03, -.08, .03)), tip], .058 + rand() * .035, .008, 11, 8);
      clusters.push({ center: tip.clone().add(v(0, .15, 0)), width: .60 + rand() * .48, height: .32 + rand() * .38 });
      if (j >= 2 && rand() > .20) {
        const rootStart = main.getPointAt(.48 + j * .09), mature = rand() < .20;
        const length = mature ? rootStart.y - .06 : .95 + rand() * 2.2;
        const finish = rootStart.clone().add(v((rand() - .5) * .35, -Math.min(length, rootStart.y - .06), (rand() - .5) * .28));
        add([rootStart, rootStart.clone().lerp(finish, .35).add(v(.055, 0, .04)), rootStart.clone().lerp(finish, .72).add(v(-.04, 0, .02)), finish], mature ? .045 : .017 + rand() * .02, .008, 16, 6, true);
      }
    }
  }
  // A raised central crown, with further twig-supported leaf clusters.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, tip = v(Math.cos(a) * (1.0 + rand() * .7), 5.35 + rand() * .65, Math.sin(a) * 1.0);
    add([v(0, 3.05, 0), v(Math.cos(a) * .6, 4.2, Math.sin(a) * .42), tip], .11, .015, 15, 9);
    clusters.push({ center: tip, width: .8, height: .48 });
  }
  const up = v(0, 1, 0);
  for (let i = 0; i < MAX_LEAVES; i++) {
    const c = clusters[i % clusters.length], a = rand() * Math.PI * 2, z = rand() * 2 - 1, r = Math.pow(rand(), .36);
    const horizontal = Math.sqrt(1 - z * z);
    const point = c.center.clone().add(v(Math.cos(a) * horizontal * c.width * r, z * c.height * r, Math.sin(a) * horizontal * c.width * .78 * r));
    const direction = v(Math.cos(a) * (.55 + rand()), (rand() - .5) * 1.0, Math.sin(a) * (.5 + rand())).normalize();
    const rotation = new THREE.Quaternion().setFromUnitVectors(up, direction);
    rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up, (rand() - .5) * 2.1));
    leaves.push({ position: point, rotation, size: .15 + rand() * .19, shade: rand() });
  }
  const combine = (items: Wood[]) => {
    const parts = items.map(item => barkTube(item, rand));
    const merged = mergeGeometries(parts);
    parts.forEach(part => part.dispose());
    if (!merged) throw new Error("Could not merge procedural banyan geometry");
    return merged;
  };
  return { wood: combine(wood), roots: combine(aerial), leaf: leafGeometry(), leaves };
}

type Uniforms = { uBanyanTime: { value: number }; uBanyanWind: { value: number } };
function windShader(uniforms: Uniforms, leaves: boolean): THREE.MeshStandardMaterial["onBeforeCompile"] {
  return shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `uniform float uBanyanTime;\nuniform float uBanyanWind;\n${leaves ? "" : "attribute float rootFlex;"}\n${WIND_CODE}\n` + shader.vertexShader;
    const motion = leaves ? `
      vec3 anchor = instanceMatrix[3].xyz;
      vec3 drift = banyanSway(anchor);
      mat3 basis = mat3(instanceMatrix);
      transformed += vec3(dot(drift, basis[0]) / max(dot(basis[0], basis[0]), .00001), dot(drift, basis[1]) / max(dot(basis[1], basis[1]), .00001), dot(drift, basis[2]) / max(dot(basis[2], basis[2]), .00001));
      transformed.z += sin(uBanyanTime * 4.3 + anchor.x * 5. + anchor.y * 2. + anchor.z * 4.) * .10 * position.y * uBanyanWind;
    ` : `transformed += banyanSway(position); transformed.x += sin(uBanyanTime * 2.1 + position.x * .8 + position.z) * .055 * max(rootFlex - 1., 0.) * uBanyanWind;`;
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + motion);
  };
}

function TreeModel({ environment, wind, detail, paused }: { environment: BanyanEnvironment; wind: number; detail: number; paused: boolean }) {
  const model = useMemo(buildTree, []);
  const leavesRef = useRef<THREE.InstancedMesh>(null);
  const uniforms = useMemo<Uniforms>(() => ({ uBanyanTime: { value: 0 }, uBanyanWind: { value: 0 } }), []);
  const woodShader = useMemo(() => windShader(uniforms, false), [uniforms]);
  const leafShader = useMemo(() => windShader(uniforms, true), [uniforms]);
  const count = Math.min(MAX_LEAVES, Math.round(MAX_LEAVES * detail * (.58 + .42 * clamp(environment.leaves))));
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    const mesh = leavesRef.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), color = new THREE.Color();
    const dark = new THREE.Color("#314927").lerp(new THREE.Color("#174d22"), environment.green);
    const light = new THREE.Color("#acaa52").lerp(new THREE.Color("#a4cf54"), environment.green);
    for (let i = 0; i < count; i++) {
      const leaf = model.leaves[i];
      scale.setScalar(leaf.size); matrix.compose(leaf.position, leaf.rotation, scale);
      mesh.setMatrixAt(i, matrix);
      color.copy(dark).lerp(light, .16 + leaf.shade * .84).multiplyScalar(.85 + .15 * environment.moisture);
      mesh.setColorAt(i, color);
    }
    mesh.count = count; mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere(); invalidate();
  }, [count, environment.green, environment.moisture, invalidate, model]);
  useEffect(() => () => { model.wood.dispose(); model.roots.dispose(); model.leaf.dispose(); }, [model]);
  useEffect(() => { uniforms.uBanyanWind.value = wind; invalidate(); }, [wind, uniforms, invalidate]);
  useFrame((_, delta) => { if (!paused) uniforms.uBanyanTime.value += Math.min(delta, .08); });
  return <group>
    <mesh geometry={model.wood}><meshStandardMaterial vertexColors color={environment.moisture > .6 ? "#e0d1b9" : "#fff0d8"} roughness={.88 - .20 * environment.moisture} onBeforeCompile={woodShader} /></mesh>
    <mesh geometry={model.roots}><meshStandardMaterial vertexColors color="#f1dfb3" roughness={.92} onBeforeCompile={woodShader} /></mesh>
    <instancedMesh ref={leavesRef} args={[model.leaf, undefined, MAX_LEAVES]} frustumCulled={false}>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={.84 - .30 * environment.moisture} onBeforeCompile={leafShader} />
    </instancedMesh>
  </group>;
}

function SceneCamera({ scale }: { scale: number }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return;
    if (size.width <= 0 || size.height <= 0) return;
    // Use the measured canvas dimensions, not a fixed aspect ratio.
    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.zoom = Math.min(size.width / 10.8, size.height / 7.4) * scale;
    const centerY = size.height / (2 * camera.zoom) - .12;
    camera.position.set(0, centerY, 18);
    camera.lookAt(0, centerY, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    invalidate();
  }, [camera, size.width, size.height, scale, invalidate]);
  return null;
}
function PreviewLights() {
  return <>
    <hemisphereLight args={["#e8f5ff", "#8a7653", 2.1]} />
    <directionalLight position={[-4, 8, 6]} color="#fff3d7" intensity={2.35} />
    <directionalLight position={[5, 4, -4]} color="#d4e7ff" intensity={.75} />
  </>;
}

const subscribeMinute = (fn: () => void) => { const id = window.setInterval(fn, 15000); return () => window.clearInterval(id); };
const minute = () => Math.floor(Date.now() / 60000) * 60000;
const serverMinute = () => Date.UTC(2026, 2, 15, 6, 30);
const subscribeMotion = (fn: () => void) => { const media = window.matchMedia("(prefers-reduced-motion: reduce)"); media.addEventListener("change", fn); return () => media.removeEventListener("change", fn); };
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeVisibility = (fn: () => void) => { document.addEventListener("visibilitychange", fn); return () => document.removeEventListener("visibilitychange", fn); };
const documentHidden = () => document.hidden;
const falseSnapshot = () => false;

export default function BanyanSceneV3({ environmentAt, testerEnabled }: Props) {
  const [season, setSeason] = useState<BanyanSeason | "auto">("auto");
  const [windOverride, setWindOverride] = useState<number | null>(null);
  const [scale, setScale] = useState(1);
  const [paused, setPaused] = useState(false);
  const [tester, setTester] = useState(false);
  const [visible, setVisible] = useState(true);
  const [detail, setDetail] = useState(1);
  const hero = useRef<HTMLElement>(null);
  const timestamp = useSyncExternalStore(subscribeMinute, minute, serverMinute);
  const reduced = useSyncExternalStore(subscribeMotion, reducedMotion, falseSnapshot);
  const hidden = useSyncExternalStore(subscribeVisibility, documentHidden, falseSnapshot);
  const environment = useMemo(() => environmentAt(new Date(timestamp), season), [environmentAt, season, timestamp]);
  const wind = windOverride ?? environment.wind;
  const stopped = paused || reduced || hidden || !visible || wind === 0;
  useEffect(() => {
    const node = hero.current; if (!node) return;
    const observer = new IntersectionObserver(entries => setVisible(entries[0]?.isIntersecting ?? true));
    observer.observe(node);
    const resize = new ResizeObserver(entries => setDetail((entries[0]?.contentRect.width ?? 1000) < 620 ? .55 : 1));
    resize.observe(node);
    return () => { observer.disconnect(); resize.disconnect(); };
  }, []);
  return <section ref={hero} className="hero life-hero" data-life-sky="off" data-life-layer="tree" style={{ background: "#fff", position: "relative" }}>
    {/* Keep the original hero's responsive in-flow sizing, even with its content hidden. */}
    <div className="life-content-layout" aria-hidden="true" />
    <div data-banyan-v3-stage aria-hidden="true" style={{ position: "absolute", right: "1.5%", bottom: "1%", width: "clamp(180px, 46%, 520px)", maxWidth: "75%", height: "82%", pointerEvents: "none", zIndex: 3 }}>
      <Canvas orthographic style={{ width: "100%", height: "100%", display: "block" }} camera={{ position: [0, 3.25, 18], near: .1, far: 60 }} dpr={[.75, 1.5]} frameloop={stopped ? "demand" : "always"} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} fallback={<span style={{ display: "block", padding: 12, color: "#25354b" }}>WebGL is unavailable on this device.</span>}>
        <SceneCamera scale={scale} />
        <PreviewLights />
        <TreeModel environment={environment} wind={wind} detail={detail} paused={stopped} />
      </Canvas>
    </div>
    {testerEnabled && <div className="life-advanced-tester" style={{ position: "absolute", top: 12, right: 12, zIndex: 20 }}>
      <button type="button" className="life-tester-toggle" aria-expanded={tester} onClick={() => setTester(value => !value)}>Scene Tester {tester ? "▴" : "▾"}</button>
      {tester && <div className="life-tester-panel">
        <strong>Banyan Tree V3 — procedural preview</strong>
        <label>Season<select value={season} onChange={e => setSeason(e.target.value as BanyanSeason | "auto")}><option value="auto">Auto — IST calendar</option>{SEASONS.map(s => <option key={s} value={s}>{SEASON_LABELS[s]}</option>)}</select></label>
        <p className="life-tester-note">{SEASON_LABELS[environment.name]} · Foliage {Math.round(environment.leaves * 100)}% · {stopped ? "Static" : "Animating"}</p>
        <label>Wind — {Math.round(wind * 100)}%<input type="range" min="0" max="100" value={Math.round(wind * 100)} onChange={e => setWindOverride(Number(e.target.value) / 100)} /></label>
        <button type="button" onClick={() => setWindOverride(null)}>Use seasonal wind</button>
        <label>Tree scale — {Math.round(scale * 100)}%<input type="range" min="60" max="100" value={Math.round(scale * 100)} onChange={e => setScale(Number(e.target.value) / 100)} /></label>
        <div className="life-tester-actions"><button type="button" onClick={() => setPaused(value => !value)}>{paused ? "Resume" : "Pause"}</button><button type="button" onClick={() => { setPaused(false); setSeason("auto"); setWindOverride(null); setScale(1); }}>Reset</button></div>
        <p className="life-tester-note">Tree only. No rocks, terrain, water, images, or other scene layers.</p>
      </div>}
    </div>}
  </section>;
}
