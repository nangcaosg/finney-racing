import { starPool } from "./collectibles";
import { curveOffsetX, laneWidth } from "./rules";
import * as T from "three";

export function road(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 100);
  const fog = new T.Fog("#f0f8ff", 24, 74);
  scene.fog = fog;
  const geometry = new T.BoxGeometry();
  const material = new T.MeshBasicMaterial();
  const terrainGeometry = new T.PlaneGeometry(160, 155);
  const terrainMaterial = new T.MeshBasicMaterial({ color: "#b9dfad" });
  const terrain = new T.Mesh(terrainGeometry, terrainMaterial);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(0, -0.19, -48);
  scene.add(terrain);
  const crownGeometry = new T.IcosahedronGeometry(0.73, 1);
  const crownMesh = new T.InstancedMesh(crownGeometry, material, 16);
  crownMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  crownMesh.frustumCulled = false;
  scene.add(crownMesh);
  const tiles = 34;
  const roadMesh = new T.InstancedMesh(geometry, material, tiles * 7);
  roadMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  roadMesh.frustumCulled = false;
  scene.add(roadMesh);
  const props = {
    barrier: new T.InstancedMesh(
      new T.CapsuleGeometry(0.55, 0.62, 3, 8),
      new T.MeshBasicMaterial({ color: "#ffafd5" }),
      2,
    ),
    jelly: new T.InstancedMesh(
      new T.SphereGeometry(1, 12, 6),
      new T.MeshBasicMaterial({ color: "#e486dc" }),
      2,
    ),
    cloud: new T.InstancedMesh(
      new T.SphereGeometry(0.55, 10, 6),
      new T.MeshBasicMaterial({ color: "#f2edff" }),
      3,
    ),
  };
  for (const mesh of Object.values(props)) {
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  const object = new T.Object3D();
  const point = new T.Vector3();
  const color = new T.Color();
  const morning = new T.Color("#a8d5e5"),
    sunset = new T.Color("#d7a7be"),
    twilight = new T.Color("#8c91c6");
  const stars = starPool();
  let portrait = false;
  let distance = 0;
  let bank = 0;
  let mood = 0;
  let targetMood = 0;

  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    portrait = h > w;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = portrait ? 65 : 50;
    camera.position.set(0, portrait ? 6.7 : 4.5, portrait ? 13 : 8.5);
    camera.updateProjectionMatrix();
  });
  resize.observe(canvas);

  function place(
    index: number,
    x: number,
    y: number,
    ahead: number,
    width: number,
    height: number,
    length: number,
    angle: number,
    tint: T.ColorRepresentation,
  ) {
    object.position.set(x, y, -ahead);
    object.scale.set(width, height, length);
    object.rotation.set(0, angle, 0);
    object.updateMatrix();
    roadMesh.setMatrixAt(index, object.matrix);
    roadMesh.setColorAt(index, color.set(tint));
  }

  return {
    stars,
    get bank() {
      return bank;
    },
    get mood() {
      return mood;
    },
    get warning() {
      return (curveOffsetX(distance, 27) - curveOffsetX(distance, 18)) / 9;
    },
    obstacle(
      kind: keyof typeof props,
      lane: number,
      ahead: number,
      clock: number,
    ) {
      const mesh = props[kind];
      const center = (lane - 1) * laneWidth + curveOffsetX(distance, ahead);
      const pieces = kind === "cloud" ? 3 : 1;
      for (let i = 0; i < pieces; i++) {
        object.position.set(
          center + (i - (pieces - 1) / 2) * 0.56,
          kind === "jelly" ? 0.05 : 0.5,
          -ahead,
        );
        object.scale.set(
          kind === "jelly" ? 1.13 : 1,
          kind === "jelly" ? 0.12 : 1,
          kind === "jelly" ? 0.74 : 1,
        );
        object.rotation.set(
          0,
          0,
          kind === "barrier" ? Math.PI / 2 + Math.sin(clock * 4) * 0.4 : 0,
        );
        object.updateMatrix();
        mesh.setMatrixAt(mesh.count++, object.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    reset() {
      distance = 0;
      bank = 0;
      mood = targetMood = 0;
    },
    progress(value: number) {
      targetMood = value;
    },
    project(lane: number, ahead: number, height = 0) {
      point.set(
        (lane - 1) * laneWidth + curveOffsetX(distance, ahead),
        height,
        -ahead,
      );
      point.project(camera);
      return point;
    },
    step(dt: number, speed: number, overlay: () => void) {
      distance += dt * speed * 9;
      const corner =
        (curveOffsetX(distance, 8) - curveOffsetX(distance, 2)) / 6;
      bank = T.MathUtils.damp(bank, corner, 5, dt);
      camera.lookAt(curveOffsetX(distance, 10) * 0.6, 0.25, -9);
      camera.rotateZ(-bank * 0.11);
      camera.updateMatrixWorld();
      mood = T.MathUtils.damp(mood, targetMood, 1.8, dt);
      fog.color
        .copy(mood < 0.5 ? morning : sunset)
        .lerp(
          mood < 0.5 ? sunset : twilight,
          mood < 0.5 ? mood * 2 : mood * 2 - 1,
        );
      const phase = distance % 2;
      let index = 0,
        crowns = 0;
      for (let i = 0; i < tiles; i++) {
        const ahead = i * 2 - phase - 4;
        const center = curveOffsetX(distance, ahead);
        const angle = -Math.atan2(
          curveOffsetX(distance, ahead + 1) - curveOffsetX(distance, ahead - 1),
          2,
        );
        const edge = i % 2 ? "#ffe8c0" : "#f8b4d7";
        place(
          index++,
          center,
          -0.09,
          ahead,
          10.2,
          0.12,
          2.24,
          angle,
          fog.color,
        );
        for (const side of [-1, 1]) {
          place(
            index++,
            center + side * 5.12,
            -0.01,
            ahead,
            0.32,
            0.14,
            2.2,
            angle,
            edge,
          );
          place(
            index++,
            center + side * 1.6,
            0,
            ahead,
            0.11,
            0.045,
            0.85,
            angle,
            "#fff6d9",
          );
          const tree = (Math.floor(distance / 2) + i + side + 1) % 5 === 0;
          const x = center + side * 6.9;
          place(
            index++,
            x,
            0.4,
            ahead,
            0.24,
            tree ? 0.8 : 0,
            0.24,
            angle,
            "#c692a4",
          );
          if (tree) {
            object.position.set(x, 1.24, -ahead);
            object.scale.set(1.22, 1.35, 1);
            object.updateMatrix();
            crownMesh.setMatrixAt(crowns, object.matrix);
            crownMesh.setColorAt(
              crowns++,
              color.set(i % 2 ? "#e9c0dc" : "#b3dcbb"),
            );
          }
        }
      }
      crownMesh.count = crowns;
      crownMesh.instanceMatrix.needsUpdate = true;
      if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
      terrainMaterial.color.set("#b9dfad").lerp(fog.color, mood * 0.6);
      roadMesh.instanceMatrix.needsUpdate = true;
      if (roadMesh.instanceColor) roadMesh.instanceColor.needsUpdate = true;
      for (const mesh of Object.values(props)) mesh.count = 0;
      overlay();
      renderer.render(scene, camera);
      stars.draw(renderer);
    },
    dispose() {
      resize.disconnect();
      roadMesh.dispose();
      crownMesh.dispose();
      crownGeometry.dispose();
      terrainGeometry.dispose();
      terrainMaterial.dispose();
      geometry.dispose();
      material.dispose();
      stars.dispose();
      for (const mesh of Object.values(props)) {
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
      renderer.dispose();
    },
  };
}
