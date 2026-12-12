/* =========================================================
   scene.js — 3D object beside the services heading (Three.js)
   A faceted core with three orbiting objects, one per service:
     cube  → websites
     cone  → video ("play")
     torus → deploy / production
   Pauses when off-screen or tab hidden. Static frame for
   reduced-motion users. Falls back to the CSS glow if WebGL fails.
   ========================================================= */
import * as THREE from "three";

const canvas = document.querySelector("[data-scene]");
const hero = canvas?.closest("section"); // the section that holds the canvas

if (canvas && hero) {
  try {
    init();
  } catch (err) {
    console.warn("3D scene disabled:", err);
  }
}

function init() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLORS = {
    ink: 0x140709,
    peri: 0xff9aa5,
    periDeep: 0xc2334a,
    pop: 0xff2d46,
    accent: 0x2de2c8,
  };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  /* ---- Lights ---- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const key = new THREE.DirectionalLight(COLORS.peri, 2.2);
  key.position.set(4, 5, 6);
  scene.add(key);
  const rim = new THREE.PointLight(COLORS.pop, 18, 20);
  rim.position.set(-4, -2, 3);
  scene.add(rim);
  // complementary teal rim from behind-right makes the red core pop
  const rim2 = new THREE.PointLight(COLORS.accent, 12, 20);
  rim2.position.set(4, -3, -2);
  scene.add(rim2);

  /* ---- World group  ---- */
  const world = new THREE.Group();
  scene.add(world);

  /* Core */
  const coreGeo = new THREE.IcosahedronGeometry(1.5, 1);
  const core = new THREE.Mesh(
    coreGeo,
    new THREE.MeshStandardMaterial({ color: COLORS.periDeep, roughness: 0.35, metalness: 0.4, flatShading: true })
  );
  world.add(core);

  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.95, 1)),
    new THREE.LineBasicMaterial({ color: COLORS.periDeep, transparent: true, opacity: 0.35 })
  );
  world.add(wire);

  /* Orbit ring (visual guide) */
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3, 0.008, 8, 160),
    new THREE.MeshBasicMaterial({ color: COLORS.periDeep, transparent: true, opacity: 0.3 })
  );
  ring.rotation.x = Math.PI / 2.3;
  world.add(ring);

  /* Orbiters — one per service */
  const orbitPlane = new THREE.Group();
  orbitPlane.rotation.x = ring.rotation.x - Math.PI / 2;
  world.add(orbitPlane);

  const popMat = new THREE.MeshStandardMaterial({ color: COLORS.pop, roughness: 0.3, metalness: 0.1, emissive: COLORS.pop, emissiveIntensity: 0.25 });
  const periMat = new THREE.MeshStandardMaterial({ color: COLORS.peri, roughness: 0.25, metalness: 0.3 });
  const accentMat = new THREE.MeshStandardMaterial({ color: COLORS.accent, roughness: 0.25, metalness: 0.2, emissive: COLORS.accent, emissiveIntensity: 0.2 });

  const orbiters = [
    { mesh: new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), periMat), phase: 0 },
    { mesh: new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 3), popMat), phase: (Math.PI * 2) / 3 },
    { mesh: new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 16, 40), accentMat), phase: (Math.PI * 4) / 3 },
  ];
  orbiters[1].mesh.rotation.z = -Math.PI / 2; // point the "play" triangle sideways
  orbiters.forEach((o) => orbitPlane.add(o.mesh));

  /* Particles */
  const COUNT = window.innerWidth < 700 ? 220 : 500;
  const positions = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const r = 5 + Math.random() * 9;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(p) * Math.cos(t);
    positions[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
    positions[i * 3 + 2] = r * Math.cos(p) - 4;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: COLORS.periDeep, size: 0.035, transparent: true, opacity: 0.45, sizeAttenuation: true })
  );
  scene.add(stars);

  /* ---- Layout: the canvas is a small box beside the heading (sized in CSS) ---- */
  world.scale.setScalar(0.72);
  function layout() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  layout();
  new ResizeObserver(layout).observe(canvas);

  /* ---- Pointer parallax (lerped, so it has momentum) ---- */
  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true }
  );

  /* ---- Run loop only while visible ---- */
  let visible = true;
  let running = false;
  const clock = new THREE.Clock();
  let elapsed = 0;

  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    update(elapsed);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  function update(t) {
    smooth.x += (pointer.x - smooth.x) * 0.05;
    smooth.y += (pointer.y - smooth.y) * 0.05;

    const scrollP = Math.min(Math.max(-hero.getBoundingClientRect().top / hero.clientHeight, 0), 1);

    core.rotation.x = t * 0.15 + smooth.y * 0.4;
    core.rotation.y = t * 0.2 + smooth.x * 0.6;
    wire.rotation.x = -t * 0.08 + smooth.y * 0.3;
    wire.rotation.y = -t * 0.1 + smooth.x * 0.4;
    core.scale.setScalar(1 + Math.sin(t * 1.2) * 0.02);

    orbiters.forEach((o, i) => {
      const a = t * 0.45 + o.phase;
      o.mesh.position.set(Math.cos(a) * 3, Math.sin(t * 1.3 + i) * 0.15, Math.sin(a) * 3);
      o.mesh.rotation.x += 0.01;
      o.mesh.rotation.y += 0.014;
    });

    world.rotation.y = smooth.x * 0.25 + scrollP * 0.8;
    world.rotation.x = smooth.y * 0.15;
    stars.rotation.y = t * 0.01 + smooth.x * 0.05;
    stars.rotation.x = smooth.y * 0.03;

    camera.position.y = -scrollP * 1.5;
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible && !document.hidden ? start() : stop();
  }).observe(hero);

  document.addEventListener("visibilitychange", () => {
    document.hidden ? stop() : visible && start();
  });

  // First frame (also the only frame for reduced-motion users)
  update(reduceMotion ? 2 : 0);
  renderer.render(scene, camera);
  if (reduceMotion) new ResizeObserver(() => renderer.render(scene, camera)).observe(canvas);

  requestAnimationFrame(() => canvas.classList.add("is-ready"));
  start();
}

/* =========================================================
   Contact scene — a glossy knot with floating shards.
   Same rules as the hero: pauses off-screen, static for
   reduced motion, silent fallback if WebGL is unavailable.
   ========================================================= */
const contactCanvas = document.querySelector("[data-scene-contact]");
const contactSection = contactCanvas?.closest(".contact");
if (contactCanvas && contactSection) {
  try {
    initContact();
  } catch (err) {
    console.warn("Contact 3D scene disabled:", err);
  }
}

function initContact() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas: contactCanvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(3, 6, 8);
  scene.add(key);
  const rim = new THREE.PointLight(0xffffff, 14, 30);
  rim.position.set(-5, -3, 4);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.4, 0.42, 180, 24, 2, 3),
    new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.22, metalness: 0.55 })
  );
  world.add(knot);

  const shardMats = [
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 0.3, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.3, flatShading: true }),
  ];
  const shardGeos = [
    new THREE.OctahedronGeometry(0.35),
    new THREE.IcosahedronGeometry(0.28),
    new THREE.BoxGeometry(0.4, 0.4, 0.4),
  ];
  const shards = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(shardGeos[i % 3], shardMats[i % 3]);
    const a = (i / 9) * Math.PI * 2;
    const r = 2.8 + (i % 3) * 0.6;
    m.userData = { a, r, y: (Math.random() - 0.5) * 3, speed: 0.15 + Math.random() * 0.2 };
    shards.push(m);
    world.add(m);
  }

  function layout() {
    const w = contactSection.clientWidth;
    const h = contactSection.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (w >= 900) {
      // centred in the empty space under the copy column (left side)
      const copy = contactSection.querySelector(".contact__copy");
      const sr = contactSection.getBoundingClientRect();
      const cr = copy ? copy.getBoundingClientRect() : sr;
      const z = -3;
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);
      const halfW = halfH * camera.aspect;
      const px = cr.left + cr.width / 2 - sr.left;
      const top = cr.bottom - sr.top;
      const bottom = h - 96;
      const py = (top + bottom) / 2;
      world.position.set((px / w * 2 - 1) * halfW, -(py / h * 2 - 1) * halfH, z);
      // scene radius ≈ 4.4 units (knot + orbiting shards); fit it in the gap
      const gap = Math.max(0, bottom - top) / h * 2 * halfH;
      world.scale.setScalar(Math.min(0.75, Math.max(0.4, gap / 2 / 4.4)));
    } else {
      world.position.set(1.8, 4.2, -4);
      world.scale.setScalar(0.6);
    }
  }
  layout();
  new ResizeObserver(layout).observe(contactSection);

  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  function update(t) {
    smooth.x += (pointer.x - smooth.x) * 0.05;
    smooth.y += (pointer.y - smooth.y) * 0.05;
    knot.rotation.x = t * 0.25 + smooth.y * 0.4;
    knot.rotation.y = t * 0.3 + smooth.x * 0.5;
    shards.forEach((m, i) => {
      const { a, r, y, speed } = m.userData;
      const ang = a + t * speed;
      m.position.set(Math.cos(ang) * r, y + Math.sin(t + i) * 0.25, Math.sin(ang) * r);
      m.rotation.x = t * (0.5 + i * 0.05);
      m.rotation.y = t * 0.7;
    });
    world.rotation.y = smooth.x * 0.2;
    world.rotation.x = smooth.y * 0.12;
  }

  let running = false;
  let visible = false;
  const clock = new THREE.Clock();
  let elapsed = 0;
  function frame() {
    if (!running) return;
    elapsed += Math.min(clock.getDelta(), 0.05);
    update(elapsed);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  const start = () => {
    if (running || reduceMotion) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(frame);
  };
  const stop = () => { running = false; };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible && !document.hidden ? start() : stop();
  }).observe(contactSection);
  document.addEventListener("visibilitychange", () => {
    document.hidden ? stop() : visible && start();
  });

  update(reduceMotion ? 2 : 0);
  renderer.render(scene, camera);
  if (reduceMotion) new ResizeObserver(() => renderer.render(scene, camera)).observe(contactSection);
  requestAnimationFrame(() => contactCanvas.classList.add("is-ready"));
}
