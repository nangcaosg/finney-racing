import * as T from "three";
export type Item = {
  kind:
    | "star"
    | "gift"
    | "cloud"
    | "jelly"
    | "barrier"
    | "magnet"
    | "shield"
    | "rocket"
    | "heart";
  lane: number;
  at: number;
  offset: number;
  used: boolean;
};
export function layout(
  round: number,
  start: number,
  random = Math.random,
): Item[] {
  const count = 3 + (round % 3);
  const lane = round % 2 === 0 ? start : (start + 1) % 3;
  const items: Item[] = Array.from({ length: count }, (_, i) => ({
    kind: "star",
    lane,
    at: 1.22 + i * 0.29,
    offset: 0.23 * Math.sin((Math.PI * i) / (count - 1)),
    used: false,
  }));
  if (round <= 1 && random() < 0.32)
    items.push({ kind: "gift", lane, at: 2.77, offset: 0, used: false });
  if (round > 0)
    items.push({
      kind: round % 3 === 1 ? "cloud" : round % 3 === 2 ? "barrier" : "jelly",
      lane: round % 2 ? start : (start + 1) % 3,
      at: 1.69,
      offset: 0,
      used: false,
    });
  if (round >= 2 && round <= 6) {
    const kind =
      round === 6
        ? random() < 0.42
          ? "heart"
          : "shield"
        : (["magnet", "shield", "rocket", "magnet"] as const)[round - 2];
    items.push({ kind, lane, at: 2.88, offset: 0, used: false });
  }
  return items;
}
export function starGeometry() {
  const path = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? 0.53 : 1;
    if (i === 0) path.moveTo(0, 1);
    else path.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  path.closePath();
  const geo = new T.ExtrudeGeometry(path, {
    depth: 0.24,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}
// One draw call for all spinning pickups and burst fragments.
export function starPool() {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 100);
  camera.position.z = 30;
  const mesh = new T.InstancedMesh(
    starGeometry(),
    new T.MeshStandardMaterial({
      color: 0xffcc32,
      roughness: 0.36,
      emissive: 0x995500,
      toneMapped: false,
    }),
    64,
  );
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const sun = new T.DirectionalLight(0xfff4ce, 2.4);
  sun.position.set(-3, 6, 5);
  scene.add(mesh, sun, new T.HemisphereLight(0xfffafa, 0xff9955, 1.8));
  const obj = new T.Object3D();
  let count = 0;
  return {
    put(x: number, y: number, size: number, angle: number) {
      if (count >= mesh.instanceMatrix.count) return;
      obj.position.set(x, 1 - y, 0);
      obj.rotation.set(0.14, angle, 0.13 * Math.sin(angle));
      obj.scale.setScalar(size);
      obj.updateMatrix();
      mesh.setMatrixAt(count++, obj.matrix);
    },
    draw(renderer: T.WebGLRenderer) {
      if (!count) return;
      const aspect = renderer.domElement.width / renderer.domElement.height;
      camera.right = aspect;
      camera.updateProjectionMatrix();
      mesh.count = count;
      count = 0;
      mesh.instanceMatrix.needsUpdate = true;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = true;
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
