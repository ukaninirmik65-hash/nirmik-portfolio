import * as THREE from "three";
import { createMonogramGeometry } from "./monogramGeometry.js";

export function createScene(host, { mode, nodes, onContextLost }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
  camera.position.z = mode === "logo" ? 7.8 : 10;
  const world = new THREE.Group();
  scene.add(world);
  scene.add(new THREE.HemisphereLight(0xf5ffe8, 0x283820, 2.2));
  const keyLight = new THREE.DirectionalLight(0xf6ffea, 3.5);
  keyLight.position.set(-3, 4, 5);
  scene.add(keyLight);
  const edgeLight = new THREE.DirectionalLight(0xa5d36a, 2.8);
  edgeLight.position.set(4, -1, -2);
  scene.add(edgeLight);
  const materials = [];
  const accent = new THREE.MeshStandardMaterial({ color: 0xc7e99a, metalness: 0.55, roughness: 0.3 });
  const line = new THREE.LineBasicMaterial({ color: 0xc7e99a, transparent: true, opacity: 0.28 });
  materials.push(accent, line);
  const points = [];
  let core;
  if (mode === "logo") {
    core = new THREE.Mesh(createMonogramGeometry(), accent);
    world.add(core);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(core.geometry, 34), line);
    world.add(outline);
  } else {
    core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 0), accent);
    world.add(core);
    const cage = new THREE.IcosahedronGeometry(0.87, 0);
    world.add(new THREE.LineSegments(new THREE.EdgesGeometry(cage), line));
    cage.dispose();
    for (let ring = 0; ring < 2; ring++) {
      const curvePoints = [];
      for (let i = 0; i <= 120; i++) {
        const angle = i / 120 * Math.PI * 2;
        curvePoints.push(new THREE.Vector3(2.8 * Math.cos(angle), 1.75 * Math.sin(angle), (ring ? -1 : 1) * 0.75 * Math.sin(angle)));
      }
      world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curvePoints), line));
    }
    for (let i = 0; i < nodes.length; i++) {
      const angle = i / nodes.length * Math.PI * 2 - Math.PI / 2;
      points.push(new THREE.Vector3(2.8 * Math.cos(angle), 1.75 * Math.sin(angle), 0.75 * Math.sin(angle)));
    }
  }
  let width = 1, height = 1, running = false, visible = true, frame = 0, lastTime = 0, disposed = false;
  let rotation = 0;
  const drag = { x: mode === "logo" ? -0.12 : 0.08, y: mode === "logo" ? -0.35 : 0, z: 0 };
  const displayed = { ...drag };
  const projected = new THREE.Vector3();
  const render = () => {
    if (disposed || document.hidden || !visible) return;
    world.rotation.set(displayed.x, displayed.y + (mode === "logo" ? Math.sin(rotation) * 0.22 : Math.sin(rotation) * 0.18), displayed.z + (mode === "orbit" ? rotation * 0.18 : 0));
    if (mode === "orbit") core.rotation.set(rotation * 0.6, rotation, rotation * 0.3);
    world.updateMatrixWorld(true);
    points.forEach((point, i) => {
      const node = nodes[i];
      if (!node) return;
      projected.copy(point).applyMatrix4(world.matrixWorld).project(camera);
      node.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
      node.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
      const scale = THREE.MathUtils.clamp(1 + (1 - projected.z) * 4, 0.9, 1.12);
      node.style.transform = `translate(-50%, -50%) scale(${scale})`;
      node.style.zIndex = String(Math.round((1 - projected.z) * 1000) + 2);
    });
    renderer.render(scene, camera);
  };
  const tick = (time) => {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    if (lastTime && time - lastTime < 1000 / (coarse ? 30 : 60) - 1) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min((time - (lastTime || time - 16)) / 1000, 0.05);
    if (running) rotation += dt * 0.3;
    let settling = false;
    for (const axis of ["x", "y", "z"]) {
      displayed[axis] = THREE.MathUtils.lerp(displayed[axis], drag[axis], 1 - Math.exp(-18 * dt));
      if (Math.abs(displayed[axis] - drag[axis]) > 0.0001) settling = true;
      else displayed[axis] = drag[axis];
    }
    lastTime = time;
    render();
    if (running || settling) frame = requestAnimationFrame(tick);
  };
  const setRunning = (value) => {
    running = value && !document.hidden;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    if (running && visible) frame = requestAnimationFrame(tick);
    else render();
  };
  const resize = () => {
    width = Math.max(host.clientWidth, 1);
    height = Math.max(host.clientHeight, 1);
    camera.aspect = width / height;
    // Fit the complete orbit, including button hit targets, on narrow screens.
    camera.position.z = mode === "logo" ? Math.max(7.8, 5 / camera.aspect) : Math.max(8.5, 10.7 / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const theme = () => {
    const color = getComputedStyle(host).getPropertyValue("--accent").trim();
    if (color) { accent.color.set(color); line.color.set(color); }
    render();
  };
  const themeObserver = new MutationObserver(theme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const lost = (event) => { event.preventDefault(); setRunning(false); onContextLost(); };
  renderer.domElement.addEventListener("webglcontextlost", lost);
  resize();
  theme();
  return {
    setVisible(value) {
      visible = value;
      if (!visible) { cancelAnimationFrame(frame); frame = 0; lastTime = 0; }
    },
    setRunning,
    rotate(dx, dy) {
      drag.y += dx * 0.008;
      drag.x = THREE.MathUtils.clamp(drag.x + dy * 0.006, -0.8, 0.8);
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    },
    reset() {
      rotation = 0;
      Object.assign(drag, { x: mode === "logo" ? -0.12 : 0.08, y: mode === "logo" ? -0.35 : 0, z: 0 });
      Object.assign(displayed, drag);
      render();
    },
    dispose() {
      disposed = true;
      running = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      scene.traverse((object) => object.geometry?.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
