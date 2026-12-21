import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildFx, makeCham, makeBackdrop } from "./avatarFx";
import { buildRig, danceRig } from "./avatarRig";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { MTLLoader } from "three/examples/jsm/loaders/MTLLoader.js";
import { Move3d, RotateCcw } from "lucide-react";
import { useApp } from "../lib/store";
import { api as api2, avatarApi } from "../lib/bridge";
import { Img, Skeleton } from "./ui";

function studTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#6b6f78"; g.fillRect(0, 0, 64, 64);
  const grad = g.createRadialGradient(28, 28, 4, 32, 32, 20);
  grad.addColorStop(0, "#80848d"); grad.addColorStop(1, "#5d616a");
  g.fillStyle = grad; g.beginPath(); g.arc(32, 32, 17, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 2; g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(60, 60);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Home stage: a proper dance when the body can be split into limbs, otherwise the whole body bounces.
function dance(a, t) {
  const { rig, hgt, limbs } = a;
  if (!rig || !hgt) return;
  if (limbs) { rig.rotation.y = danceRig(limbs, t); return; }
  const beat = t * Math.PI * 2, hop = Math.abs(Math.sin(beat));
  rig.position.y = hop * hgt * 0.05;
  rig.rotation.z = Math.sin(beat) * 0.08;
  rig.rotation.y = Math.sin(t * 1.3) * 0.45;
}

export function Avatar3D({ userId, fallback, version = 0, height = 420, tag = "", cham = "none", backdrop = "studio", stage = false, apiRef }) {
  const { launchAs } = useApp();
  const mount = useRef(null);
  const api = useRef({ time: { value: 0 } });
  const [st, setSt] = useState("loading");
  const [err, setErr] = useState("");
  const [retry, setRetry] = useState(0);
  const [picture, setPicture] = useState(null);
  useEffect(() => {
    if (fallback || !userId) return;
    let live = true;
    api2("avatarImage", userId).then((u) => live && setPicture(u)).catch(() => {});
    return () => { live = false; };
  }, [userId, fallback]);

  useEffect(() => {
    if (!launchAs || !avatarApi) { setSt("2d"); return; }
    let disposed = false;
    setSt("loading");
    const el = mount.current;
    const w = el.clientWidth, h = el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(stage ? 1 : Math.min(2, window.devicePixelRatio));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !stage;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x14151a, 30, 90);
    const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 500);
    camera.position.set(6, 4.5, 9);

    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a3d44, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(8, 14, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 8, bottom: -2 });
    scene.add(sun);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(120, 0.6, 120), new THREE.MeshStandardMaterial({ map: studTexture(), roughness: 0.85 }));
    plate.position.y = -0.3;
    plate.receiveShadow = true;
    plate.visible = !stage;
    scene.add(plate);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.autoRotate = !stage;
    controls.enabled = !stage;
    controls.autoRotateSpeed = 1.2;
    controls.addEventListener("start", () => { controls.autoRotate = false; });

    // Draw nothing while the viewer is off screen or the window is hidden; the home stage runs at 30 fps.
    let raf, last = performance.now(), seen = true;
    const vis = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); vis.observe(el);
    let idle = 0;
    const loop = (now = performance.now()) => {
      if (document.documentElement.classList.contains("moony-bg")) { idle = setTimeout(() => { last = performance.now(); loop(); }, 1000); return; } // hidden or behind a game: no frame loop
      raf = requestAnimationFrame(loop);
      if (!seen || document.hidden || (stage && now - last < 32)) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; api.current.time.value += dt; if (stage) dance(api.current, api.current.time.value); controls.update(); renderer.render(scene, camera); };
    loop();
    const ro = new ResizeObserver(() => {
      const W = el.clientWidth, H = el.clientHeight;
      renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix();
    });
    ro.observe(el);

    const home = { pos: camera.position.clone(), target: new THREE.Vector3(0, 2.6, 0) };
    controls.target.copy(home.target);
    Object.assign(api.current, { scene, renderer, plate });
    // Render one frame at W x H with a filled background and return it as a PNG data URL.
    api.current.snapshot = (W, H, bg) => {
      const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
      renderer.setPixelRatio(1); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
      scene.background = bg; scene.fog = new THREE.Fog(0x0b0c10, 18, 55);
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL("image/png");
      scene.background = null; scene.fog = new THREE.Fog(0x14151a, 30, 90);
      renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y); camera.aspect = size.x / size.y; camera.updateProjectionMatrix();
      return url;
    };
    api.current.reset = () => { camera.position.copy(home.pos); controls.target.copy(home.target); controls.autoRotate = true; };

    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("3D took too long to load")), 60000));
    Promise.race([avatarApi.model3d(launchAs.id, userId), timeout]).then((m) => {
      if (disposed) return;
      const manager = new THREE.LoadingManager();
      manager.setURLModifier((url) => { const key = url.split("/").pop(); return m.textures[key] || url; });
      const materials = new MTLLoader(manager).parse(m.mtl, "");
      materials.preload();
      const bake = (mat) => {
        const img = mat.map?.image;
        if (!img || !img.width) return;
        const c = document.createElement("canvas");
        c.width = img.width; c.height = img.height;
        const g = c.getContext("2d");
        g.fillStyle = `#${mat.color.getHexString(THREE.SRGBColorSpace)}`;
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.flipY = mat.map.flipY;
        mat.map = tex;
        mat.color.set(0xffffff);
        mat.needsUpdate = true;
      };
      for (const mat of Object.values(materials.materials)) {
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        mat.side = THREE.DoubleSide;
        // Roblox's MTL repeats the colour texture as map_d; three reads alpha maps from the green channel, so black, red and blue accessories vanished. The texture's own alpha is enough.
        mat.alphaMap = null;
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
        mat.shininess = 12;
        const isBody = /^Player/i.test(mat.name);
        mat.alphaTest = isBody ? 0 : 0.02;
        if (isBody && mat.map) {
          if (mat.map.image?.complete !== false && mat.map.image?.width) bake(mat);
          else mat.map.onUpdate = () => {};
          manager.onLoad = () => { for (const m2 of Object.values(materials.materials)) if (/^Player/i.test(m2.name) && m2.map && !(m2.map instanceof THREE.CanvasTexture)) bake(m2); };
        }
      }
      const obj = new OBJLoader(manager).setMaterials(materials).parse(m.obj);
      obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const cx = (m.aabb.min.x + m.aabb.max.x) / 2, cz = (m.aabb.min.z + m.aabb.max.z) / 2;
      obj.position.set(-cx, -m.aabb.min.y, -cz);
      const hgt = m.aabb.max.y - m.aabb.min.y;
      const rig = new THREE.Group(); rig.add(obj); scene.add(rig);
      api.current.hgt = hgt; api.current.model = obj; api.current.rig = rig;
      if (stage) api.current.limbs = buildRig(obj);
      home.target.set(0, hgt * (stage ? 0.62 : 0.5), 0);
      // The stage camera sits far enough back that raised arms and jumps stay inside the banner.
      if (stage) home.pos.set(0, hgt * 0.7, hgt * 3.3); else home.pos.set(hgt * 1.25, hgt * 0.95, hgt * 2.1);
      api.current.reset();
      setSt("ready");
    }).catch((e) => { if (!disposed) { setErr(e.message.replace(/^.*Error: /, "")); setSt("2d"); } });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf); clearTimeout(idle);
      ro.disconnect(); vis.disconnect();
      controls.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((mm) => { mm.map?.dispose(); mm.dispose(); }); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [launchAs?.id, userId, version, retry, stage]);

  // The name tag lives in its own group so changing it doesn't reload the model.
  useEffect(() => {
    const a = api.current, { scene, hgt } = a;
    if (st !== "ready" || !scene || !hgt) return;
    const fx = buildFx(tag, hgt);
    scene.add(fx.group); a.fxBg = fx.bg;
    return () => { scene.remove(fx.group); fx.group.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); };
  }, [st, tag]);

  // Skins swap each part's material; the originals come back when you pick Original.
  useEffect(() => {
    const a = api.current, { model, scene, renderer } = a;
    if (st !== "ready" || !model) return;
    const make = makeCham(cham, a.time);
    if (!make) return;
    const made = [];
    model.traverse((o) => { if (o.isMesh) { o.userData.orig = o.material; o.material = make([].concat(o.material)[0]); made.push(o.material); } });
    let env;
    if (made[0]?.isMeshStandardMaterial) { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); scene.environment = env; }
    return () => {
      model.traverse((o) => { if (o.isMesh && o.userData.orig) { o.material = o.userData.orig; delete o.userData.orig; } });
      made.forEach((m) => m.dispose()); if (env) { scene.environment = null; env.dispose(); }
    };
  }, [st, cham]);

  useEffect(() => {
    const a = api.current, { scene, plate } = a;
    if (st !== "ready" || !scene) return;
    const dome = makeBackdrop(backdrop, a.time);
    if (!dome) return;
    scene.add(dome); plate.visible = false;
    return () => { scene.remove(dome); plate.visible = !stage; dome.geometry.dispose(); dome.material.dispose(); };
  }, [st, backdrop, stage]);
  if (apiRef) apiRef.current = api.current;

  const flat = fallback || picture;
  return (
    <div className={"avatar3d" + (stage ? " stage" : "")} style={{ height }}>
      <div className="avatar3d-canvas" ref={mount} />
      {st === "loading" && (
        <div className="avatar3d-overlay">
          {flat ? <Img src={flat} className="avatar3d-flat loading" /> : <Skeleton w={120} h={220} r={16} />}
          <small className="avatar3d-pill"><span className="spin-dot" /> Loading 3D…</small>
        </div>
      )}
      {st === "2d" && (
        <div className="avatar3d-overlay flat">
          {flat ? <Img src={flat} className="avatar3d-flat" /> : <Skeleton w={140} h={220} r={16} />}
          {launchAs ? (
            <div className="avatar3d-retry">
              {err && <small>{err}</small>}
              <button className="btn glass sm" style={{ pointerEvents: "auto" }} onClick={() => { setErr(""); setRetry((r) => r + 1); }}><RotateCcw size={12} /> Try 3D again</button>
            </div>
          ) : <small>Sign in to see avatars in 3D</small>}
        </div>
      )}
      {st === "ready" && !stage && (
        <div className="avatar3d-hud">
          <span><Move3d size={12} /> Drag to rotate · scroll to zoom · right-drag to pan</span>
          <button className="btn glass sm icon-only" title="Reset view" onClick={() => api.current.reset?.()}><RotateCcw size={13} /></button>
        </div>
      )}
    </div>
  );
}
