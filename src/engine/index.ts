import * as T from "three";

export function reward(seconds: number) {
  return seconds < 1.5
    ? { speed: 2, stars: 3, label: "Super Turbo!" }
    : seconds <= 3
      ? { speed: 1.6, stars: 2, label: "Turbo!" }
      : { speed: 1.25, stars: 1, label: "Smooth Cruise" };
}

export type GateWord = { id: string; img: string; en: string };

const LANE = 2.8; // world units between lane centres (-2.8, 0, +2.8)
const LANE_COLORS = [0xf49bb4, 0xffd35c, 0x86b8ec];
const LANE_DEEP = [0xe87f9c, 0xf2b93b, 0x6a9fdf];
const FONT = "system-ui,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const ARCH_Z = -30;
const ARCH_W = 2.66;
const ARCH_H = 3.54;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Soft radial puff used for clouds, glows and particles. */
function puffTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

/** Rounded five-point star path on a 2D context. */
function starPath(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, inner = 0.48) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.closePath();
}

/** Rounded rectangle path. */
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

/** Star-shaped particle texture with a soft halo. */
function starTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const halo = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  halo.addColorStop(0, "rgba(255,255,255,0.9)");
  halo.addColorStop(0.35, "rgba(255,255,255,0.35)");
  halo.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, 128, 128);
  starPath(g, 64, 66, 42, 0.5);
  const body = g.createLinearGradient(0, 24, 0, 108);
  body.addColorStop(0, "#fffbe0");
  body.addColorStop(1, "#ffd24a");
  g.fillStyle = body;
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = "rgba(255,255,255,0.95)";
  g.lineJoin = "round";
  g.stroke();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

/** Canvas texture for one pastel word arch: image card above, bold rounded word below. */
function archTexture(w: GateWord, i: number, img: HTMLImageElement | null) {
  const W = 768,
    H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const light = ["#ffe9ef", "#fff6d8", "#e6f1ff"][i];
  const mid = ["#f7b7c8", "#ffd35c", "#9cc6f0"][i];
  const deep = LANE_DEEP[i];

  // soft outer white glow that fades to transparent at the quad edge
  const halo = g.createRadialGradient(W / 2, H / 2, 250, W / 2, H / 2, 560);
  halo.addColorStop(0, "rgba(255,255,255,0)");
  halo.addColorStop(0.7, "rgba(255,255,255,0.34)");
  halo.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, W, H);

  // rounded pebble backing — fills the mesh so the quad outline IS the arch shape
  const pad = 34;
  roundRect(g, pad, pad, W - pad * 2, H - pad * 2, 150);
  const fleece = g.createLinearGradient(0, pad, 0, H - pad);
  fleece.addColorStop(0, "#ffffff");
  fleece.addColorStop(0.5, light);
  fleece.addColorStop(1, mid);
  g.fillStyle = fleece;
  g.fill();
  g.lineWidth = 20;
  g.strokeStyle = hex(deep);
  g.stroke();
  g.lineWidth = 7;
  g.strokeStyle = "rgba(255,255,255,0.9)";
  g.stroke();

  // image card — circular pastel frame
  const cx = W / 2,
    cy = 322,
    cr = 208;
  g.beginPath();
  g.arc(cx, cy, cr + 14, 0, Math.PI * 2);
  g.fillStyle = "#ffffff";
  g.fill();
  g.save();
  g.beginPath();
  g.arc(cx, cy, cr, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = light;
  g.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
  if (img && img.complete && img.naturalWidth > 0) {
    const s = Math.max((cr * 2) / img.naturalWidth, (cr * 2) / img.naturalHeight);
    const dw = img.naturalWidth * s,
      dh = img.naturalHeight * s;
    g.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  } else {
    starPath(g, cx, cy, 112, 0.48);
    g.fillStyle = mid;
    g.fill();
  }
  g.restore();
  g.beginPath();
  g.arc(cx, cy, cr + 6, 0, Math.PI * 2);
  g.lineWidth = 15;
  g.strokeStyle = hex(deep);
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, cr + 15, 0, Math.PI * 2);
  g.lineWidth = 5;
  g.strokeStyle = "rgba(255,255,255,0.9)";
  g.stroke();

  // the word — bold rounded, auto-fit, soft white glow backing
  const word = w.en.toUpperCase();
  let size = 172;
  const maxW = W - pad * 2 - 64;
  g.textAlign = "center";
  g.textBaseline = "middle";
  do {
    g.font = `900 ${size}px ${FONT}`;
    if (g.measureText(word).width <= maxW) break;
    size -= 8;
  } while (size > 60);
  const ty = 806;
  g.save();
  g.lineJoin = "round";
  g.shadowColor = "rgba(255,255,255,0.95)";
  g.shadowBlur = 28;
  g.lineWidth = 30;
  g.strokeStyle = "#ffffff";
  g.strokeText(word, cx, ty);
  g.shadowBlur = 0;
  g.lineWidth = 14;
  g.strokeStyle = "#ffffff";
  g.strokeText(word, cx, ty);
  g.lineWidth = 8;
  g.strokeStyle = hex(deep);
  g.strokeText(word, cx, ty);
  g.fillStyle = "#2f3c6c";
  g.fillText(word, cx, ty);
  g.restore();

  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");

export function createScene(
  host: HTMLElement,
  onTurbo: (speed: number) => void,
) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const cv = renderer.domElement;
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  host.append(cv);
  host.dataset.lane = "1";

  const scene = new T.Scene();
  scene.background = new T.Color(0xa9d8f5);
  scene.fog = new T.Fog(0xe3f1fb, 42, 128);

  const camera = new T.PerspectiveCamera(56, 1, 0.5, 420);
  const camBase = new T.Vector3(0, 4.6, 11.4);
  const camLook = new T.Vector3(0, 2.25, -10);

  /* ------------------------------------------------------------------ */
  /* Atmosphere: lights, sky dome, sun, fluffy clouds                    */
  /* ------------------------------------------------------------------ */
  scene.add(new T.HemisphereLight(0xd2eaff, 0xfff0dc, 1.2));
  const sun = new T.DirectionalLight(0xfff3da, 2.6);
  sun.position.set(-9, 16, 9);
  sun.target.position.set(0, 0, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const rim = new T.DirectionalLight(0xbcd9ff, 0.7);
  rim.position.set(8, 6, -10);
  scene.add(rim);

  const skyTex = (() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#5fa9ea");
    gr.addColorStop(0.34, "#9bd2f6");
    gr.addColorStop(0.58, "#d6edfb");
    gr.addColorStop(0.76, "#fdf0e0");
    gr.addColorStop(1, "#e6f4ec");
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })();
  const skyMat = new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false });
  const sky = new T.Mesh(new T.SphereGeometry(200, 24, 16), skyMat);
  scene.add(sky);

  const puff = puffTexture();
  const softSun = new T.Sprite(
    new T.SpriteMaterial({ map: puff, color: 0xfff0c2, transparent: true, opacity: 0.9, fog: false, depthWrite: false }),
  );
  softSun.scale.set(64, 64, 1);
  softSun.position.set(-44, 36, -150);
  scene.add(softSun);
  const sunCore = new T.Mesh(new T.SphereGeometry(6.5, 20, 14), new T.MeshBasicMaterial({ color: 0xfff6d6, fog: false }));
  sunCore.position.copy(softSun.position);
  scene.add(sunCore);

  // Fluffy rounded clouds: puffs share one geometry + material, drift slowly across the sky
  const cloudGeo = new T.SphereGeometry(1, 14, 10);
  const cloudMat = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdbe7f5, emissiveIntensity: 0.5 });
  const clouds: { g: T.Group; speed: number }[] = [];
  const cloudDefs: [number, number, number, number][] = [
    [-26, 22, -84, 1.5],
    [14, 27, -110, 2.1],
    [-5, 18, -58, 0.95],
    [34, 20, -72, 1.25],
    [-42, 29, -128, 2.4],
    [4, 32, -142, 2.6],
    [26, 15, -46, 0.72],
    [-20, 14.5, -42, 0.62],
    [48, 31, -152, 2.8],
    [-14, 37, -152, 2.9],
  ];
  cloudDefs.forEach(([x, y, z, s], idx) => {
    const grp = new T.Group();
    const n = 5 + (idx % 2);
    const mid = Math.floor(n / 2);
    for (let k = 0; k < n; k++) {
      const m = new T.Mesh(cloudGeo, cloudMat);
      const br = rand(1.0, 1.7) * (k === mid ? 1.3 : 1);
      m.position.set((k - (n - 1) / 2) * 1.15 + rand(-0.2, 0.2), rand(-0.15, 0.3) + (k === mid ? 0.28 : 0), rand(-0.4, 0.4));
      m.scale.set(br, br * 0.8, br * 0.78);
      grp.add(m);
    }
    grp.position.set(x, y, z);
    grp.scale.setScalar(s);
    scene.add(grp);
    clouds.push({ g: grp, speed: rand(0.5, 1.3) });
  });

  /* ------------------------------------------------------------------ */
  /* Ground: lush mint meadow + layered rolling hills                    */
  /* ------------------------------------------------------------------ */
  const grassTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#a9e2a6";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 240; i++) {
      g.fillStyle = i % 3 ? "rgba(255,255,255,0.12)" : "rgba(92,176,128,0.14)";
      g.beginPath();
      g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(28, 28);
    t.anisotropy = 4;
    return t;
  })();
  const meadow = new T.Mesh(new T.PlaneGeometry(340, 340), new T.MeshLambertMaterial({ map: grassTex }));
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(0, -0.02, -90);
  meadow.receiveShadow = true;
  scene.add(meadow);

  const hillGeo = new T.SphereGeometry(1, 20, 12);
  const hillColors = [0x9bdcae, 0x8fd1b8, 0xa9e2a6, 0x8cc9c2, 0xb6e6b0];
  const hillDefs: [number, number, number, number, number][] = [
    [-17, -6, 9, 4.2, 1],
    [18, -10, 10, 4.8, 1],
    [-23, -28, 14, 6.5, 2],
    [24, -32, 15, 7.2, 2],
    [-15, -50, 12, 6, 3],
    [16, -56, 13, 6.5, 3],
    [-30, -74, 22, 10, 4],
    [30, -80, 22, 10, 4],
    [0, -108, 46, 12, 4],
    [-44, -104, 30, 12, 3],
    [46, -108, 32, 13, 4],
  ];
  hillDefs.forEach(([x, z, sx, sy, ci], i) => {
    const m = new T.Mesh(hillGeo, new T.MeshLambertMaterial({ color: hillColors[ci] }));
    m.position.set(x, -0.4, z);
    m.scale.set(sx, sy, sx * 0.8);
    m.rotation.y = i * 0.7;
    scene.add(m);
  });

  /* ------------------------------------------------------------------ */
  /* Track: wide lavender-cream road, lane tints, dividers, curbs, rails */
  /* ------------------------------------------------------------------ */
  const ROAD_W = 10.6; // 3 lanes of ~3.53
  const TRACK_LEN = 190;
  const trackZ = -72; // road spans z from +23 to -167
  const road = new T.Mesh(new T.PlaneGeometry(ROAD_W, TRACK_LEN), new T.MeshLambertMaterial({ color: 0xf4eef9 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, trackZ);
  road.receiveShadow = true;
  scene.add(road);

  // subtle lane tint strips so each lane reads at a glance
  [0xffe8ee, 0xfff6d9, 0xe6f0ff].forEach((col, i) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(3.0, TRACK_LEN),
      new T.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.6 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set((i - 1) * LANE, 0.012, trackZ);
    scene.add(m);
  });

  const dummy = new T.Object3D();
  // dashed lane dividers — one InstancedMesh, scrolled each frame
  const DASH_N = 46;
  const DASH_GAP = 4.0;
  const DASH_SPAN = DASH_N * DASH_GAP;
  const dashes = new T.InstancedMesh(
    new T.PlaneGeometry(0.17, 1.7),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    DASH_N * 2,
  );
  dashes.frustumCulled = false;
  dashes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(dashes);
  function layoutDashes(offset: number) {
    let k = 0;
    for (const x of [-LANE / 2, LANE / 2]) {
      for (let i = 0; i < DASH_N; i++) {
        const z = ((offset + i * DASH_GAP) % DASH_SPAN) - DASH_SPAN + 24;
        dummy.position.set(x, 0.02, z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        dashes.setMatrixAt(k++, dummy.matrix);
      }
    }
    dashes.instanceMatrix.needsUpdate = true;
  }
  layoutDashes(0);

  // white edge paints + soft shadow gutter beside the road
  for (const x of [-ROAD_W / 2 + 0.24, ROAD_W / 2 - 0.24]) {
    const m = new T.Mesh(new T.PlaneGeometry(0.14, TRACK_LEN), new T.MeshLambertMaterial({ color: 0xffffff }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, trackZ);
    scene.add(m);
  }
  for (const x of [-ROAD_W / 2 - 0.3, ROAD_W / 2 + 0.3]) {
    const m = new T.Mesh(
      new T.PlaneGeometry(0.55, TRACK_LEN),
      new T.MeshLambertMaterial({ color: 0x74bf94, transparent: true, opacity: 0.5 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.03, trackZ);
    scene.add(m);
  }

  // alternating pastel curbs (pink / yellow / blue) — instanced blocks that scroll
  const curbPalette = [0xf7a3b9, 0xffdc70, 0x97c1ef];
  const CURB_N = 40;
  const CURB_STEP = 2.8;
  const CURB_SPAN = CURB_N * CURB_STEP;
  const curbs = new T.InstancedMesh(
    new T.BoxGeometry(0.72, 0.22, 2.42),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    CURB_N * 2,
  );
  curbs.frustumCulled = false;
  curbs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  curbs.receiveShadow = true;
  scene.add(curbs);
  const tmpCol = new T.Color();
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < CURB_N; i++) curbs.setColorAt(i + side * CURB_N, tmpCol.setHex(curbPalette[i % 3]));
  if (curbs.instanceColor) curbs.instanceColor.needsUpdate = true;
  function layoutCurbs(offset: number) {
    let k = 0;
    for (const x of [-ROAD_W / 2 - 0.42, ROAD_W / 2 + 0.42]) {
      for (let i = 0; i < CURB_N; i++) {
        const z = ((offset + i * CURB_STEP) % CURB_SPAN) - CURB_SPAN + 24;
        dummy.position.set(x, 0.1, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        curbs.setMatrixAt(k++, dummy.matrix);
      }
    }
    curbs.instanceMatrix.needsUpdate = true;
  }
  layoutCurbs(0);

  // low guard rails with pastel posts
  const railMat = new T.MeshLambertMaterial({ color: 0xffffff });
  for (const x of [-ROAD_W / 2 - 0.95, ROAD_W / 2 + 0.95]) {
    const rail = new T.Mesh(new T.BoxGeometry(0.14, 0.14, TRACK_LEN), railMat);
    rail.position.set(x, 0.72, trackZ);
    scene.add(rail);
  }
  const POST_N = 30;
  const POST_GAP = 5.6;
  const POST_SPAN = POST_N * POST_GAP;
  const posts = new T.InstancedMesh(
    new T.CylinderGeometry(0.07, 0.09, 0.8, 8),
    new T.MeshLambertMaterial({ color: 0xffffff }),
    POST_N * 2,
  );
  posts.frustumCulled = false;
  posts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(posts);
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < POST_N; i++) posts.setColorAt(i + side * POST_N, tmpCol.setHex(curbPalette[(i + side) % 3]));
  if (posts.instanceColor) posts.instanceColor.needsUpdate = true;
  function layoutPosts(offset: number) {
    let k = 0;
    for (const x of [-ROAD_W / 2 - 0.95, ROAD_W / 2 + 0.95]) {
      for (let i = 0; i < POST_N; i++) {
        const z = ((offset + i * POST_GAP) % POST_SPAN) - POST_SPAN + 24;
        dummy.position.set(x, 0.4, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        posts.setMatrixAt(k++, dummy.matrix);
      }
    }
    posts.instanceMatrix.needsUpdate = true;
  }
  layoutPosts(0);

  /* ------------------------------------------------------------------ */
  /* Roadside dressing: rounded low-poly trees, bushes, flowers          */
  /* ------------------------------------------------------------------ */
  const SPAN = 118; // items wrap from z=-96 back to z=+22
  const scrollers: T.Object3D[] = [];
  const addScroller = (g: T.Object3D) => {
    scene.add(g);
    scrollers.push(g);
  };
  const trunkGeo = new T.CylinderGeometry(0.16, 0.24, 1.5, 8);
  const blobGeo = new T.IcosahedronGeometry(1, 1);
  const coneGeo = new T.ConeGeometry(1, 2, 9);
  const trunkMat = new T.MeshLambertMaterial({ color: 0xb98a6c, flatShading: true });
  const leafMats = [0x7fcf9c, 0x9be0a4, 0xf5a9bb, 0xffd978, 0x86c9df, 0xb7a4ea].map(
    (c) => new T.MeshLambertMaterial({ color: c, flatShading: true }),
  );
  function makeTree(scale: number) {
    const g = new T.Group();
    const trunk = new T.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.75;
    g.add(trunk);
    const leaf = leafMats[Math.floor(Math.random() * leafMats.length)];
    if (Math.random() < 0.72) {
      const n = 2 + Math.floor(Math.random() * 1.6);
      for (let k = 0; k < n; k++) {
        const b = new T.Mesh(blobGeo, leaf);
        const r = rand(1.05, 1.5) * (k === 0 ? 1.2 : 0.85);
        b.position.set(k === 0 ? 0 : rand(-0.8, 0.8), k === 0 ? 2.5 : 2.1 + rand(-0.2, 0.5), k === 0 ? 0 : rand(-0.5, 0.5));
        b.scale.set(r, r * 0.92, r);
        b.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        g.add(b);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const c = new T.Mesh(coneGeo, leaf);
        const s = 1.25 - k * 0.3;
        c.scale.set(s, s * 1.05, s);
        c.position.y = 1.9 + k * 0.85;
        c.rotation.y = k * 0.6;
        g.add(c);
      }
    }
    g.scale.setScalar(scale);
    return g;
  }
  function makeBush(scale: number) {
    const g = new T.Group();
    const mat = leafMats[Math.floor(Math.random() * 3)];
    for (let k = 0; k < 3; k++) {
      const b = new T.Mesh(blobGeo, k === 1 && Math.random() < 0.3 ? leafMats[2] : mat);
      const r = rand(0.42, 0.62) * (k === 0 ? 1.15 : 0.9);
      b.position.set((k - 1) * 0.48, r * 0.72, rand(-0.2, 0.2));
      b.scale.set(r, r * 0.85, r);
      b.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      g.add(b);
    }
    g.scale.setScalar(scale);
    return g;
  }
  const flowerGeo = new T.SphereGeometry(0.15, 8, 6);
  const flowerMats = [0xff8fae, 0xffe074, 0xffffff, 0xc6a6f5, 0xffb38a].map(
    (c) => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.3 }),
  );
  function makeFlowers() {
    const g = new T.Group();
    const mat = flowerMats[Math.floor(Math.random() * flowerMats.length)];
    const n = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const f = new T.Mesh(flowerGeo, mat);
      f.position.set(rand(-0.55, 0.55), rand(0.14, 0.24), rand(-0.55, 0.55));
      g.add(f);
    }
    return g;
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const z = 14 - i * (SPAN / 15) - rand(0, 2);
      const t1 = makeTree(rand(0.85, 1.2));
      t1.position.set(side * rand(8.6, 10.8), 0, z);
      addScroller(t1);
      if (i % 2 === 0) {
        const t2 = makeTree(rand(1.05, 1.5));
        t2.position.set(side * rand(13, 19), 0, z - rand(1, 3));
        addScroller(t2);
      }
      if (i % 2 === 1) {
        const b = makeBush(rand(0.9, 1.3));
        b.position.set(side * rand(8.1, 8.9), 0, z + 1.2);
        addScroller(b);
      }
      const fl = makeFlowers();
      fl.position.set(side * rand(7.9, 8.5), 0, z - 0.8);
      addScroller(fl);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Hero car: rounded pastel-blue toy convertible + Bé Coca             */
  /* ------------------------------------------------------------------ */
  const carRoot = new T.Group(); // lane x, hop
  const carBody = new T.Group(); // idle bounce, bank, squash
  carRoot.add(carBody);
  scene.add(carRoot);

  const mat = (color: number, o: Partial<T.MeshStandardMaterialParameters> = {}) =>
    new T.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.02, ...o });
  const paint = mat(0x9bbce0, { roughness: 0.3 });
  const paintDeep = mat(0x6f9bd2, { roughness: 0.36 });
  const cream = mat(0xf7f0e2, { roughness: 0.5 });
  const pinkAccent = mat(0xf4a6b9, { roughness: 0.42 });
  const yellow = mat(0xffd968, { roughness: 0.45 });
  const darkGrey = mat(0x34385c, { roughness: 0.6 });
  const skin = mat(0xffd7b8, { roughness: 0.55, emissive: 0xffb999, emissiveIntensity: 0.08 });
  const hairMat = mat(0x7a4a38, { roughness: 0.75 });
  const hairLit = mat(0x94604a, { roughness: 0.75 });
  const pajama = mat(0xa9d4f2, { roughness: 0.7 });
  const pajamaDeep = mat(0x8bbde6, { roughness: 0.7 });
  const eyeMat = new T.MeshStandardMaterial({ color: 0x2c2b45, roughness: 0.22 });
  const whiteMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.3 });

  // body: squashed sphere core + rounded hood / boot lobes
  const hull = new T.Mesh(new T.SphereGeometry(1, 28, 18), paint);
  hull.scale.set(0.92, 0.5, 1.5);
  hull.position.set(0, 0.62, 0);
  hull.castShadow = true;
  carBody.add(hull);

  const hood = new T.Mesh(new T.SphereGeometry(1, 22, 14), paint);
  hood.scale.set(0.78, 0.3, 0.72);
  hood.position.set(0, 0.56, 1.12);
  carBody.add(hood);

  const boot = new T.Mesh(new T.SphereGeometry(1, 22, 14), paint);
  boot.scale.set(0.8, 0.34, 0.56);
  boot.position.set(0, 0.6, -1.2);
  carBody.add(boot);

  // cream racing stripe on the hood + along the sides
  const stripeTop = new T.Mesh(new T.SphereGeometry(1, 20, 12), cream);
  stripeTop.scale.set(0.17, 0.305, 0.735);
  stripeTop.position.set(0, 0.565, 1.12);
  carBody.add(stripeTop);
  for (const x of [-0.93, 0.93]) {
    const s = new T.Mesh(new T.BoxGeometry(0.035, 0.13, 2.0), cream);
    s.position.set(x, 0.62, 0);
    carBody.add(s);
  }
  // rounded fenders over the wheels
  for (const x of [-0.86, 0.86])
    for (const z of [-0.88, 0.9]) {
      const f = new T.Mesh(new T.SphereGeometry(1, 16, 10), paintDeep);
      f.scale.set(0.24, 0.27, 0.48);
      f.position.set(x * 1.03, 0.47, z);
      carBody.add(f);
    }
  // bumpers
  for (const z of [1.72, -1.7]) {
    const b = new T.Mesh(new T.CapsuleGeometry(0.11, 1.05, 6, 12), cream);
    b.rotation.z = Math.PI / 2;
    b.position.set(0, 0.36, z);
    carBody.add(b);
  }

  // cockpit: cream tub + pink seats + dashboard
  const tub = new T.Mesh(new T.SphereGeometry(1, 22, 14), cream);
  tub.scale.set(0.66, 0.26, 0.78);
  tub.position.set(0, 0.86, -0.18);
  carBody.add(tub);
  const dash = new T.Mesh(new T.CapsuleGeometry(0.13, 0.9, 6, 12), paintDeep);
  dash.rotation.z = Math.PI / 2;
  dash.position.set(0, 0.99, 0.42);
  carBody.add(dash);
  for (const x of [-0.3, 0.3]) {
    const seat = new T.Mesh(new T.CapsuleGeometry(0.17, 0.24, 6, 12), pinkAccent);
    seat.position.set(x, 0.96, -0.52);
    seat.rotation.x = -0.18;
    carBody.add(seat);
  }
  // windscreen: glossy transparent pane + cream top bar
  const screen = new T.Mesh(
    new T.BoxGeometry(1.12, 0.3, 0.05),
    new T.MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.4 }),
  );
  screen.position.set(0, 1.2, 0.56);
  screen.rotation.x = -0.42;
  carBody.add(screen);
  const screenTop = new T.Mesh(new T.CapsuleGeometry(0.035, 1.08, 4, 8), cream);
  screenTop.rotation.z = Math.PI / 2;
  screenTop.position.set(0, 1.345, 0.5);
  carBody.add(screenTop);

  // steering wheel
  const wheelRim = new T.Mesh(new T.TorusGeometry(0.19, 0.045, 10, 22), darkGrey);
  wheelRim.position.set(0, 1.16, 0.25);
  wheelRim.rotation.x = -0.5;
  carBody.add(wheelRim);
  const wheelHub = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), yellow);
  wheelHub.position.copy(wheelRim.position);
  carBody.add(wheelHub);

  // spoiler
  const wing = new T.Mesh(new T.CapsuleGeometry(0.06, 1.5, 6, 10), pinkAccent);
  wing.rotation.z = Math.PI / 2;
  wing.position.set(0, 1.22, -1.62);
  carBody.add(wing);
  for (const x of [-0.52, 0.52]) {
    const strut = new T.Mesh(new T.CapsuleGeometry(0.045, 0.36, 4, 8), cream);
    strut.position.set(x, 1.0, -1.58);
    strut.rotation.x = 0.25;
    carBody.add(strut);
    const end = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), yellow);
    end.position.set(x * 1.94, 1.22, -1.62);
    end.scale.set(0.7, 1.1, 1.1);
    carBody.add(end);
  }

  // warm headlights + pink taillights with soft glow sprites, tiny grille
  const headMat = new T.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe074, emissiveIntensity: 1.4, roughness: 0.2 });
  const tailMat = new T.MeshStandardMaterial({ color: 0xff7d98, emissive: 0xff5577, emissiveIntensity: 1.3, roughness: 0.25 });
  for (const x of [-0.56, 0.56]) {
    const hl = new T.Mesh(new T.SphereGeometry(0.15, 14, 10), headMat);
    hl.position.set(x, 0.62, 1.66);
    hl.scale.set(1, 0.9, 0.55);
    carBody.add(hl);
    const hs = new T.Sprite(new T.SpriteMaterial({ map: puff, color: 0xffe6a0, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }));
    hs.scale.set(0.95, 0.95, 1);
    hs.position.set(x, 0.62, 1.8);
    carBody.add(hs);
    const tl = new T.Mesh(new T.SphereGeometry(0.12, 12, 8), tailMat);
    tl.position.set(x, 0.68, -1.7);
    tl.scale.set(1, 0.85, 0.5);
    carBody.add(tl);
    const ts = new T.Sprite(new T.SpriteMaterial({ map: puff, color: 0xff7d98, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }));
    ts.scale.set(0.62, 0.62, 1);
    ts.position.set(x, 0.68, -1.82);
    carBody.add(ts);
  }
  const grille = new T.Mesh(new T.CapsuleGeometry(0.07, 0.5, 4, 8), darkGrey);
  grille.rotation.z = Math.PI / 2;
  grille.position.set(0, 0.48, 1.74);
  carBody.add(grille);

  // wheels — cream tyres with yellow hubs + spokes, spinning on their axle
  const wheelSpin: T.Object3D[] = [];
  const tyreGeo = new T.CylinderGeometry(0.36, 0.36, 0.3, 22);
  tyreGeo.rotateZ(Math.PI / 2);
  const hubGeo = new T.CylinderGeometry(0.19, 0.19, 0.34, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new T.BoxGeometry(0.36, 0.07, 0.36);
  const spokeGeo2 = new T.BoxGeometry(0.36, 0.36, 0.07);
  for (const x of [-0.86, 0.86])
    for (const z of [-0.88, 0.9]) {
      const w = new T.Group();
      w.position.set(x, 0.36, z);
      w.add(new T.Mesh(tyreGeo, cream), new T.Mesh(hubGeo, yellow), new T.Mesh(spokeGeo, darkGrey), new T.Mesh(spokeGeo2, darkGrey));
      carBody.add(w);
      wheelSpin.push(w);
    }

  // Bé Coca — chibi driver in light-blue star pajamas, gripping the wheel
  const coca = new T.Group();
  coca.position.set(0, 1.0, -0.14);
  carBody.add(coca);
  const torso = new T.Mesh(new T.CapsuleGeometry(0.24, 0.2, 8, 14), pajama);
  torso.position.y = 0.26;
  torso.castShadow = true;
  coca.add(torso);
  const collar = new T.Mesh(new T.TorusGeometry(0.15, 0.035, 8, 16), pajamaDeep);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.48;
  coca.add(collar);
  const starDot = new T.MeshStandardMaterial({ color: 0xffe074, emissive: 0xffd54a, emissiveIntensity: 0.7, roughness: 0.5 });
  for (const [sx, sy, sz] of [
    [-0.11, 0.3, 0.225],
    [0.12, 0.2, 0.225],
    [0.0, 0.12, 0.235],
    [-0.21, 0.25, 0.06],
    [0.21, 0.27, 0.04],
  ] as const) {
    const st = new T.Mesh(new T.SphereGeometry(0.036, 6, 5), starDot);
    st.position.set(sx, sy, sz);
    st.scale.set(1, 1, 0.5);
    coca.add(st);
  }

  const head = new T.Group();
  head.position.y = 0.86;
  coca.add(head);
  const skull = new T.Mesh(new T.SphereGeometry(0.42, 24, 18), skin);
  skull.scale.set(1.02, 0.96, 0.98);
  skull.castShadow = true;
  head.add(skull);
  for (const x of [-0.41, 0.41]) {
    const ear = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), skin);
    ear.position.set(x, -0.02, 0);
    ear.scale.set(0.6, 1, 0.8);
    head.add(ear);
  }
  // fluffy brown hair: crown cap + rounded curls
  const cap = new T.Mesh(new T.SphereGeometry(0.455, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  cap.position.set(0, 0.035, -0.02);
  cap.rotation.x = -0.18;
  head.add(cap);
  const curls: [number, number, number, number][] = [
    [-0.26, 0.25, 0.28, 0.17],
    [-0.06, 0.32, 0.33, 0.19],
    [0.16, 0.29, 0.32, 0.18],
    [0.31, 0.2, 0.24, 0.16],
    [-0.4, 0.1, 0.1, 0.17],
    [0.4, 0.1, 0.1, 0.17],
    [-0.34, -0.05, 0.2, 0.12],
    [0.35, -0.04, 0.19, 0.12],
    [-0.16, 0.36, 0.14, 0.17],
    [0.12, 0.37, 0.12, 0.17],
    [0, 0.3, -0.3, 0.2],
    [-0.3, 0.2, -0.2, 0.17],
    [0.3, 0.2, -0.2, 0.17],
  ];
  curls.forEach(([x, y, z, r], i) => {
    const c = new T.Mesh(new T.SphereGeometry(1, 12, 9), i % 3 === 0 ? hairLit : hairMat);
    c.position.set(x, y, z);
    c.scale.setScalar(r);
    head.add(c);
  });
  const fringe = new T.Mesh(new T.SphereGeometry(1, 12, 9), hairMat);
  fringe.position.set(0.04, 0.31, 0.3);
  fringe.scale.set(0.24, 0.15, 0.13);
  fringe.rotation.z = -0.2;
  head.add(fringe);

  // eyes: big glossy eyes with catch-lights + blink lids, brows, cheeks, smile
  const lids: T.Mesh[] = [];
  for (const x of [-0.155, 0.155]) {
    const eye = new T.Mesh(new T.SphereGeometry(0.078, 14, 10), eyeMat);
    eye.position.set(x, 0.02, 0.385);
    eye.scale.set(0.92, 1.12, 0.5);
    head.add(eye);
    const shine = new T.Mesh(new T.SphereGeometry(0.028, 8, 6), whiteMat);
    shine.position.set(x + 0.026, 0.052, 0.425);
    shine.scale.set(1, 1, 0.5);
    head.add(shine);
    const shine2 = new T.Mesh(new T.SphereGeometry(0.014, 6, 5), whiteMat);
    shine2.position.set(x - 0.03, -0.028, 0.428);
    shine2.scale.set(1, 1, 0.5);
    head.add(shine2);
    const lid = new T.Mesh(new T.SphereGeometry(0.085, 12, 8), skin);
    lid.position.set(x, 0.095, 0.38);
    lid.scale.set(0.98, 0.55, 0.55);
    lid.visible = false;
    head.add(lid);
    lids.push(lid);
  }
  for (const x of [-0.16, 0.16]) {
    const brow = new T.Mesh(new T.CapsuleGeometry(0.018, 0.09, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + (x < 0 ? 0.18 : -0.18);
    brow.position.set(x, 0.14, 0.39);
    head.add(brow);
  }
  const cheekMat = new T.MeshStandardMaterial({ color: 0xff9fb0, roughness: 0.8, transparent: true, opacity: 0.72, emissive: 0xff8ea3, emissiveIntensity: 0.3 });
  for (const x of [-0.27, 0.27]) {
    const cheek = new T.Mesh(new T.SphereGeometry(0.085, 10, 8), cheekMat);
    cheek.position.set(x, -0.09, 0.315);
    cheek.scale.set(1, 0.72, 0.42);
    head.add(cheek);
  }
  const smile = new T.Mesh(new T.TorusGeometry(0.105, 0.022, 8, 18, Math.PI), new T.MeshStandardMaterial({ color: 0x9c3f45, roughness: 0.5 }));
  smile.position.set(0, -0.085, 0.385);
  smile.rotation.set(0.12, 0, Math.PI);
  smile.scale.set(1.15, 0.85, 0.6);
  head.add(smile);
  const mouthOpen = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), new T.MeshStandardMaterial({ color: 0x8e3a44, roughness: 0.6 }));
  mouthOpen.position.set(0, -0.125, 0.37);
  mouthOpen.scale.set(1.15, 0.8, 0.45);
  mouthOpen.visible = false;
  head.add(mouthOpen);

  // arms: pajama sleeves reaching to the steering wheel
  for (const side of [-1, 1]) {
    const sleeve = new T.Mesh(new T.CapsuleGeometry(0.085, 0.34, 6, 10), pajama);
    sleeve.position.set(side * 0.33, 0.3, 0.22);
    sleeve.rotation.set(0.95, 0, side * -0.35);
    coca.add(sleeve);
    const hand = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), skin);
    hand.position.set(side * 0.155, 0.16, 0.34);
    coca.add(hand);
  }

  /* ------------------------------------------------------------------ */
  /* Starrie Star: glowing golden 3D star companion                      */
  /* ------------------------------------------------------------------ */
  const starrie = new T.Group();
  carRoot.add(starrie);
  const starGeo = (() => {
    const s = new T.Shape();
    const R = 0.42,
      r = 0.21;
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r : R;
      const x = Math.cos(a) * rr,
        y = Math.sin(a) * rr;
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.09,
      bevelSegments: 4,
      curveSegments: 4,
    });
    g.center();
    return g;
  })();
  const starMat = new T.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc93c, emissiveIntensity: 0.75, roughness: 0.28, metalness: 0.05 });
  const starMesh = new T.Mesh(starGeo, starMat);
  starrie.add(starMesh);
  // tiny face on the star's front so it reads as a friend
  const starFace = new T.Group();
  starFace.position.set(0, -0.03, 0.19);
  for (const x of [-0.085, 0.085]) {
    const e = new T.Mesh(new T.SphereGeometry(0.036, 8, 6), eyeMat);
    e.position.set(x, 0.02, 0);
    e.scale.set(1, 1.15, 0.5);
    starFace.add(e);
  }
  const sSmile = new T.Mesh(new T.TorusGeometry(0.05, 0.014, 6, 12, Math.PI), new T.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.5 }));
  sSmile.position.set(0, -0.03, 0.005);
  sSmile.rotation.z = Math.PI;
  starFace.add(sSmile);
  starMesh.add(starFace);
  const starHalo = new T.Sprite(
    new T.SpriteMaterial({ map: puff, color: 0xffe27a, transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending }),
  );
  starHalo.scale.set(2.1, 2.1, 1);
  starHalo.position.z = -0.2;
  starrie.add(starHalo);

  // Turbo exhaust trail: one pooled Points cloud of rainbow stars
  const TRAIL_N = 96;
  const starTex = starTexture();
  const trailGeo = new T.BufferGeometry();
  const trailPos = new Float32Array(TRAIL_N * 3);
  const trailCol = new Float32Array(TRAIL_N * 3);
  const trailLife = new Float32Array(TRAIL_N);
  const trailVel = new Float32Array(TRAIL_N * 3);
  trailPos.fill(-999);
  trailGeo.setAttribute("position", new T.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute("color", new T.BufferAttribute(trailCol, 3));
  const trail = new T.Points(
    trailGeo,
    new T.PointsMaterial({
      size: 0.6,
      map: starTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      sizeAttenuation: true,
    }),
  );
  trail.frustumCulled = false;
  scene.add(trail);
  let trailCursor = 0;
  const rainbow: [number, number, number][] = [
    [1, 0.5, 0.68],
    [1, 0.85, 0.42],
    [1, 1, 0.55],
    [0.55, 0.95, 0.82],
    [0.55, 0.76, 1],
    [0.8, 0.62, 1],
  ];
  function emitTrail(x: number, y: number, z: number, turbo: number) {
    const i = trailCursor;
    trailCursor = (trailCursor + 1) % TRAIL_N;
    trailPos[i * 3] = x + rand(-0.3, 0.3);
    trailPos[i * 3 + 1] = y + rand(-0.15, 0.25);
    trailPos[i * 3 + 2] = z + rand(-0.2, 0.2);
    trailVel[i * 3] = rand(-0.9, 0.9);
    trailVel[i * 3 + 1] = rand(0.5, 1.7) * (turbo > 1.5 ? 1.3 : 0.7);
    trailVel[i * 3 + 2] = rand(2, 5) * turbo;
    const c = rainbow[Math.floor(Math.random() * rainbow.length)];
    trailCol[i * 3] = c[0];
    trailCol[i * 3 + 1] = c[1];
    trailCol[i * 3 + 2] = c[2];
    trailLife[i] = 1;
  }

  // Star-burst pop when passing a matched arch
  const BURST_N = 96;
  const burstGeo = new T.BufferGeometry();
  const burstPos = new Float32Array(BURST_N * 3);
  const burstCol = new Float32Array(BURST_N * 3);
  const burstVel = new Float32Array(BURST_N * 3);
  const burstLife = new Float32Array(BURST_N);
  burstPos.fill(-999);
  burstGeo.setAttribute("position", new T.BufferAttribute(burstPos, 3));
  burstGeo.setAttribute("color", new T.BufferAttribute(burstCol, 3));
  const burst = new T.Points(
    burstGeo,
    new T.PointsMaterial({
      size: 0.95,
      map: starTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      sizeAttenuation: true,
    }),
  );
  burst.frustumCulled = false;
  scene.add(burst);
  let burstCursor = 0;
  function popStars(x: number, y: number, z: number, colorHex: number) {
    const base = new T.Color(colorHex);
    const gold = new T.Color(0xffe074);
    const white = new T.Color(0xffffff);
    for (let n = 0; n < 36; n++) {
      const i = burstCursor;
      burstCursor = (burstCursor + 1) % BURST_N;
      const a = Math.random() * Math.PI * 2;
      const sp = rand(2.5, 7.5);
      burstPos[i * 3] = x + rand(-0.7, 0.7);
      burstPos[i * 3 + 1] = y + rand(-0.5, 0.6);
      burstPos[i * 3 + 2] = z;
      burstVel[i * 3] = Math.cos(a) * sp;
      burstVel[i * 3 + 1] = rand(-1, 1) * sp * 0.75 + 1.8;
      burstVel[i * 3 + 2] = rand(-3.5, 1.5);
      const c = n % 3 ? new T.Color().lerpColors(gold, white, Math.random() * 0.6) : base;
      burstCol[i * 3] = c.r;
      burstCol[i * 3 + 1] = c.g;
      burstCol[i * 3 + 2] = c.b;
      burstLife[i] = 1;
    }
  }

  // Expanding halo ring at a matched arch
  const ringGeo = new T.RingGeometry(0.82, 1, 48);
  const rings = [0, 1, 2].map(() => {
    const m = new T.Mesh(
      ringGeo,
      new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false }),
    );
    m.visible = false;
    scene.add(m);
    return { m, life: 0, max: 0.62 };
  });
  function popRing(x: number, y: number, z: number, colorHex: number) {
    const r = rings.find((k) => k.life <= 0) ?? rings[0];
    r.life = r.max = 0.62;
    r.m.position.set(x, y, z);
    r.m.scale.setScalar(1.2);
    (r.m.material as T.MeshBasicMaterial).color.setHex(colorHex);
    r.m.visible = true;
  }

  /* ------------------------------------------------------------------ */
  /* 3D word arches: three glowing pastel gates driven by gate data      */
  /* ------------------------------------------------------------------ */
  const archPlaneGeo = new T.PlaneGeometry(ARCH_W, ARCH_H);
  type Arch = {
    grp: T.Group;
    plane: T.Mesh;
    mat: T.MeshStandardMaterial;
    halo: T.Sprite;
    beam: T.Mesh;
    tex: T.CanvasTexture | null;
    img: HTMLImageElement | null;
    key: string;
    boost: number;
  };
  const arches: Arch[] = [0, 1, 2].map((i) => {
    const grp = new T.Group();
    grp.position.set((i - 1) * LANE, 0, ARCH_Z);
    const halo = new T.Sprite(
      new T.SpriteMaterial({ map: puff, color: LANE_COLORS[i], transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }),
    );
    halo.scale.set(ARCH_W * 1.9, ARCH_H * 1.9, 1);
    halo.position.set(0, ARCH_H / 2 + 0.05, -0.3);
    grp.add(halo);
    const archMat = new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0,
      transparent: true,
      emissive: new T.Color(LANE_COLORS[i]),
      emissiveIntensity: 0.22,
      side: T.DoubleSide,
    });
    const plane = new T.Mesh(archPlaneGeo, archMat);
    plane.position.set(0, ARCH_H / 2 + 0.05, 0);
    grp.add(plane);
    const beam = new T.Mesh(
      new T.PlaneGeometry(2.8, 3.6),
      new T.MeshBasicMaterial({ color: LANE_COLORS[i], transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending }),
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, 0.04, 1.5);
    grp.add(beam);
    scene.add(grp);
    return { grp, plane, mat: archMat, halo, beam, tex: null, img: null, key: "", boost: 0 };
  });

  function paintArch(i: number, w: GateWord, img: HTMLImageElement | null) {
    const a = arches[i];
    a.tex?.dispose();
    a.tex = archTexture(w, i, img);
    a.mat.map = a.tex;
    a.mat.needsUpdate = true;
  }
  /** Rebuild the three 3D word arches for the current round. Each image loads lazily, then repaints. */
  function setGates(gate: GateWord[]) {
    gate.slice(0, 3).forEach((w, i) => {
      const a = arches[i];
      const key = w.id + "|" + w.en;
      a.img = null;
      a.key = key;
      paintArch(i, w, null);
      if (!w.img) return;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (a.img === img && a.key === key) paintArch(i, w, img);
      };
      img.src = w.img;
      a.img = img;
    });
  }

  /* ------------------------------------------------------------------ */
  /* State + animation                                                   */
  /* ------------------------------------------------------------------ */
  const api = {
    lane: 1,
    speed: 1,
    resultLane: 1,
    win: false,
    running: false,
    time: 0,
    scroll: 0,
    camX: 0,
    baseFov: 56,
    fovKick: 0,
    hop: 0,
    hopVel: 0,
    bank: 0,
    shake: 0,
    starBoost: 0,
    gateZ: ARCH_Z,
    gateHit: false,
    blinkT: 2.2,
    turbo: 0,
    emitAcc: 0,
    laneWrote: -1,
  };

  function applySize() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const fov = aspect < 0.48 ? 66 : aspect < 0.6 ? 62 : 56;
    camera.aspect = aspect;
    camera.fov = fov;
    api.baseFov = fov;
    // pull the camera back on narrow portrait screens so all 3 lanes stay in frame
    const halfW = 4.15;
    const dist = clamp(halfW / (Math.tan((fov * Math.PI) / 360) * aspect) - 0.6, 10.5, 22);
    camBase.set(0, 4.6, dist);
    camera.updateProjectionMatrix();
  }
  const resize = new ResizeObserver(applySize);
  resize.observe(host);
  applySize();

  // Pre-seed default arches so the scene is inviting before the first round arrives
  setGates([
    { id: "w1", img: "", en: "Happy" },
    { id: "w2", img: "", en: "Smile" },
    { id: "w3", img: "", en: "Shine" },
  ]);

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (!api.running) return;
    api.time += dt;
    const t = api.time;
    const turbo = clamp(api.speed - 1, 0, 1); // 0 cruise → 1 super turbo
    api.turbo += (turbo - api.turbo) * (1 - Math.exp(-5 * dt));
    const speedNow = 9 + api.speed * 9 + api.turbo * 6; // world scroll units/s
    api.scroll += speedNow * dt;

    /* ---- car: lane glide, bank, hop, engine bounce ---- */
    const prevX = carRoot.position.x;
    carRoot.position.x += ((api.lane - 1) * LANE - carRoot.position.x) * (1 - Math.exp(-10 * dt));
    const vx = (carRoot.position.x - prevX) / Math.max(dt, 1e-4);
    api.bank += (clamp(-vx * 0.07, -0.32, 0.32) - api.bank) * (1 - Math.exp(-12 * dt));
    carBody.rotation.z = api.bank;
    carBody.rotation.y = clamp(vx * 0.04, -0.22, 0.22);

    if (api.hopVel !== 0) {
      api.hopVel -= 22 * dt;
      api.hop += api.hopVel * dt;
      if (api.hop <= 0) {
        api.hop = 0;
        api.hopVel = 0;
        mouthOpen.visible = false;
        smile.visible = true;
      }
    }
    carRoot.position.y = api.hop;
    const idle = 0.022 * Math.sin(t * 34) + 0.014 * Math.sin(t * 21 + 1);
    carBody.position.y = idle + 0.02 * api.turbo * Math.sin(t * 46);
    const sx = 1 - 0.035 * api.turbo * Math.abs(Math.sin(t * 46)) - 0.06 * api.hop;
    carBody.scale.set(1 / Math.sqrt(sx), sx, 1 / Math.sqrt(sx));
    carBody.rotation.x = -0.035 * api.turbo + 0.012 * Math.sin(t * 34);

    // wheels spin with road speed; steering wheel rocks with the turn
    for (const w of wheelSpin) w.rotation.x = api.scroll * 1.9;
    wheelRim.rotation.z = -api.bank * 2 + 0.3 * Math.sin(t * 3.1 + vx * 0.2);

    // Bé Coca leans into the turn, bobs, blinks
    coca.rotation.z = api.bank * 0.9 + 0.03 * Math.sin(t * 17);
    coca.rotation.y = clamp(vx * 0.05, -0.32, 0.32);
    head.rotation.z = -api.bank * 0.5;
    head.rotation.x = 0.05 * Math.sin(t * 2.4) - 0.14 * Math.min(1, api.hop);
    head.position.y = 0.86 + 0.012 * Math.sin(t * 17 + 0.6);
    api.blinkT -= dt;
    if (api.blinkT < 0) api.blinkT = rand(2.2, 4.6);
    const blinking = api.blinkT < 0.1;
    for (const l of lids) l.visible = blinking;

    /* ---- Starrie Star: bobs beside the car, spins + glows on turbo ---- */
    const starSide = carRoot.position.x > 1.0 ? -1 : 1;
    const sTgtX = carRoot.position.x + starSide * 1.0;
    starrie.position.x += (sTgtX - starrie.position.x) * (1 - Math.exp(-7 * dt));
    starrie.position.y = 2.55 + 0.16 * Math.sin(t * 2.6) + api.hop * 0.5 + api.turbo * 0.09 * Math.sin(t * 18);
    starrie.position.z = -0.3 - api.turbo * 0.25;
    api.starBoost += (turbo - api.starBoost) * (1 - Math.exp(-6 * dt));
    starMesh.rotation.y = 0.42 * Math.sin(t * 2) + t * api.starBoost * 11;
    starMesh.rotation.z = 0.16 * Math.sin(t * 2.1);
    const pulse = 0.5 + 0.5 * Math.sin(t * (3.2 + api.turbo * 14));
    starMesh.scale.setScalar(1 + 0.05 * pulse + api.starBoost * 0.3);
    starMat.emissiveIntensity = 0.65 + 0.35 * pulse + api.starBoost * 1.9;
    (starHalo.material as T.SpriteMaterial).opacity = 0.5 + 0.2 * pulse + api.starBoost * 0.35;
    starHalo.scale.setScalar(2.0 + 0.35 * pulse + api.starBoost * 1.7);
    (starHalo.material as T.SpriteMaterial).color.setHSL(0.12 + 0.025 * Math.sin(t * 2), 1, 0.6 + api.starBoost * 0.12);

    // headlights flicker gently, brighten on turbo
    headMat.emissiveIntensity = 1.15 + 0.22 * Math.sin(t * 5) + api.turbo * 0.8;
    tailMat.emissiveIntensity = 1.1 + 0.3 * Math.sin(t * 6 + 1) + api.turbo * 1.2;

    /* ---- world scroll ---- */
    layoutDashes(api.scroll);
    layoutCurbs(api.scroll);
    layoutPosts(api.scroll);
    for (const g of scrollers) {
      g.position.z += speedNow * dt;
      if (g.position.z > 22) g.position.z -= SPAN;
    }
    for (const c of clouds) {
      c.g.position.x += c.speed * dt;
      if (c.g.position.x > 64) c.g.position.x = -64;
    }
    (softSun.material as T.SpriteMaterial).opacity = 0.82 + 0.1 * Math.sin(t * 0.7);

    /* ---- arches: approach on their own pace, pulse, pass-through pop ---- */
    const gateAdvance = api.gateHit ? speedNow : 4.4 + api.speed * 1.7 + api.turbo * 3.2;
    api.gateZ = Math.min(api.gateZ + gateAdvance * dt, ARCH_Z + 12);
    if (!api.gateHit && api.gateZ >= -1.6) {
      api.gateHit = true;
      if (api.win) {
        const li = clamp(Math.round(api.resultLane), 0, 2);
        const px = (li - 1) * LANE;
        popStars(px, 2.5, api.gateZ - 0.5, LANE_DEEP[li]);
        popRing(px, 2.1, api.gateZ - 0.2, LANE_COLORS[li]);
        arches[li].boost = 1;
        api.fovKick = 1;
        api.shake = 0.4;
        api.starBoost = Math.max(api.starBoost, 0.7 + api.turbo * 0.3);
        if (api.hopVel === 0 && api.hop <= 0.02) api.hopVel = 5.2;
      }
    }
    arches.forEach((a, i) => {
      a.grp.position.z = api.gateZ;
      a.grp.visible = api.gateZ > -7 && api.gateZ < ARCH_Z + 4;
      a.boost = Math.max(0, a.boost - dt * 1.5);
      const near = clamp(1 - Math.abs(api.gateZ) / 34, 0, 1);
      const breathe = Math.sin(t * 2.4 + i * 1.1);
      a.halo.material.opacity = 0.4 + 0.08 * breathe + a.boost * 0.5 + near * 0.14;
      a.halo.scale.set(ARCH_W * (1.86 + 0.06 * breathe), ARCH_H * (1.86 + 0.06 * breathe), 1);
      a.mat.emissiveIntensity = 0.18 + 0.08 * Math.sin(t * 3 + i * 2) + a.boost * 1.4 + near * 0.22;
      a.plane.scale.setScalar(1 + a.boost * 0.18);
      a.plane.position.y = ARCH_H / 2 + 0.05 + 0.05 * Math.sin(t * 1.8 + i * 1.7);
      (a.beam.material as T.MeshBasicMaterial).opacity = 0.24 + 0.06 * Math.sin(t * 2.6 + i) + a.boost * 0.5 + near * 0.14;
    });

    /* ---- particles ---- */
    api.emitAcc += dt * (api.turbo > 0.08 ? 36 + api.turbo * 66 : 5);
    while (api.emitAcc >= 1) {
      api.emitAcc -= 1;
      emitTrail(carRoot.position.x + rand(-0.4, 0.4), 0.45 + rand(0, 0.3) + carRoot.position.y, -1.8, 0.5 + api.turbo * 1.5);
    }
    for (let i = 0; i < TRAIL_N; i++) {
      if (trailLife[i] <= 0) continue;
      trailLife[i] -= dt * 1.15;
      const i3 = i * 3;
      trailPos[i3] += trailVel[i3] * dt;
      trailPos[i3 + 1] += trailVel[i3 + 1] * dt;
      trailPos[i3 + 2] += trailVel[i3 + 2] * dt;
      if (trailLife[i] <= 0) {
        trailPos[i3 + 1] = -999;
      } else {
        const k = 0.62 + 0.38 * trailLife[i];
        trailCol[i3] *= k;
        trailCol[i3 + 1] *= k;
        trailCol[i3 + 2] *= k;
      }
    }
    const tp = trailGeo.getAttribute("position") as T.BufferAttribute;
    const tc = trailGeo.getAttribute("color") as T.BufferAttribute;
    tp.needsUpdate = tc.needsUpdate = true;

    for (let i = 0; i < BURST_N; i++) {
      if (burstLife[i] <= 0) continue;
      burstLife[i] -= dt * 1.2;
      const i3 = i * 3;
      burstVel[i3 + 1] -= 5.5 * dt;
      burstPos[i3] += burstVel[i3] * dt;
      burstPos[i3 + 1] += burstVel[i3 + 1] * dt;
      burstPos[i3 + 2] += burstVel[i3 + 2] * dt;
      if (burstLife[i] <= 0) burstPos[i3 + 1] = -999;
    }
    (burstGeo.getAttribute("position") as T.BufferAttribute).needsUpdate = true;

    for (const r of rings) {
      if (r.life <= 0) continue;
      r.life -= dt;
      const k = 1 - Math.max(0, r.life) / r.max;
      r.m.scale.setScalar(1.2 + k * 5.4);
      (r.m.material as T.MeshBasicMaterial).opacity = Math.max(0, (1 - k) * 0.9);
      if (r.life <= 0) r.m.visible = false;
    }

    /* ---- camera: soft lane follow, FOV kick on turbo + arch hit, tiny shake ---- */
    api.camX += (carRoot.position.x * 0.32 - api.camX) * (1 - Math.exp(-4.5 * dt));
    api.fovKick = Math.max(0, api.fovKick - dt * 1.6);
    api.shake = Math.max(0, api.shake - dt * 2);
    const fovTarget = api.baseFov + api.turbo * 5 + api.fovKick * 6;
    camera.fov += (fovTarget - camera.fov) * (1 - Math.exp(-8 * dt));
    camera.updateProjectionMatrix();
    const sh = api.shake * api.shake * 6;
    camera.position.set(
      api.camX + Math.sin(t * 71) * 0.05 * sh,
      camBase.y + Math.sin(t * 43) * 0.04 * sh + api.hop * 0.14,
      camBase.z - api.turbo * 0.6,
    );
    camera.lookAt(camLook.x + api.camX * 0.55, camLook.y + api.hop * 0.22, camLook.z - api.turbo * 3);
    sky.position.set(camera.position.x * 0.2, 0, camera.position.z);

    // mirror the car lane back onto the host for the app's steering continuity
    const outLane = clamp(Math.round(carRoot.position.x / LANE) + 1, 0, 2);
    if (outLane !== api.laneWrote) {
      api.laneWrote = outLane;
      host.dataset.lane = String(outLane);
    }

    renderer.render(scene, camera);
  });

  return {
    pause(value: boolean) {
      api.running = !value;
      last = performance.now();
    },
    steer(i: number, v: number) {
      const lane = clamp(Math.round(i), 0, 2);
      api.lane = lane;
      api.speed = v;
      if (v === 1) {
        // a fresh round: line the arches up again for a full approach
        api.resultLane = lane;
        api.win = false;
        api.gateZ = ARCH_Z;
        api.gateHit = false;
        arches.forEach((a) => (a.boost = 0));
      } else {
        // a choice was made: pop the matched arch when it reaches the car
        api.resultLane = lane;
        api.win = v > 1;
        if (api.win) {
          if (api.hopVel === 0 && api.hop <= 0.02) api.hopVel = 6.2;
          mouthOpen.visible = true;
          smile.visible = false;
          for (let n = 0; n < 12; n++) emitTrail(carRoot.position.x + rand(-0.3, 0.3), 0.9, -1.7, 1.3 + v);
          if (api.gateZ < -9) api.gateZ = Math.max(api.gateZ, -9); // bring the gate in quickly after the choice
        }
      }
      onTurbo(v);
    },
    setGates(gate: GateWord[]) {
      setGates(gate);
    },
    dispose() {
      resize.disconnect();
      renderer.setAnimationLoop(null);
      const mats = new Set<T.Material>();
      const texs = new Set<T.Texture>();
      scene.traverse((o) => {
        const m = o as T.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          const list = Array.isArray(m.material) ? m.material : [m.material];
          list.forEach((k) => mats.add(k));
        }
      });
      mats.forEach((m) => {
        const map = (m as T.MeshStandardMaterial).map ?? (m as T.SpriteMaterial).map;
        if (map) texs.add(map);
        m.dispose();
      });
      texs.forEach((t) => t.dispose());
      skyTex.dispose();
      grassTex.dispose();
      puff.dispose();
      starTex.dispose();
      arches.forEach((a) => a.tex?.dispose());
      renderer.dispose();
      renderer.forceContextLoss?.();
      cv.remove();
    },
  };
}
