import { starPool } from "./collectibles";
import * as T from "three";
export function road(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.1, 100);
  scene.fog = new T.Fog("#DCEEF8", 35, 90);
  const light = new T.DirectionalLight("#FFF7E6", 1.3);
  light.position.set(8, 14, 10);
  scene.add(light, new T.HemisphereLight("#E6F5FF", "#FFF1DC", 1.1));
  const geometry = new T.BoxGeometry();
  const materials = new Map<string, T.MeshBasicMaterial>();
  function block(color: string, x: number, y: number, w: number, d: number) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshBasicMaterial({ color, toneMapped: false }),
      );
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.scale.set(w, 0.05, d);
    mesh.position.set(x, y, -36);
    scene.add(mesh);
    return mesh;
  }

  const moving: T.Mesh[] = [];
  for (let i = 0; i < 36; i++)
    for (const sign of [-1, 1]) {
      if (i % 2 === 0) {
        const line = block(
          ["#FFE074", "#B8E0F6", "#F2B8C6"][i % 3],
          sign * 1.6,
          0.04,
          0.15,
          1.5,
        );
        line.position.z = 8 - i * 2;
        moving.push(line);
      }
    }
  let portrait = false;
  const observer = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    portrait = h > w;
    renderer.setSize(w, h, false);
    camera.aspect = Math.max(0.78, w / h);
    camera.position.set(0, 4.2, portrait ? 11 : 8.5);
    camera.lookAt(0, 1.4, -12);
    camera.fov = portrait ? 60 : 52;
    camera.updateProjectionMatrix();
  });
  observer.observe(canvas);
  const stars = starPool();
  return {
    stars,
    step(dt: number, speed: number) {
      camera.fov = T.MathUtils.damp(
        camera.fov,
        portrait || speed === 2 ? 60 : 52,
        6,
        dt,
      );
      camera.updateProjectionMatrix();
      for (const mesh of moving) {
        mesh.position.z += dt * speed * 9;
        if (mesh.position.z > 9) mesh.position.z -= 72;
      }
      renderer.render(scene, camera);
      stars.draw(renderer);
    },
    dispose() {
      observer.disconnect();
      geometry.dispose();
      materials.forEach((m) => m.dispose());
      stars.dispose();
      renderer.dispose();
    },
  };
}
