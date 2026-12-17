import * as THREE from "three";

// Roblox's 3D avatar is a static mesh with no skeleton. To make it dance we cut it into
// head, torso, arms and legs by where each triangle sits, then hang each piece on a joint.
// Hats follow the head, held tools follow the arm, back items follow the torso.
const PARTS = ["head", "torso", "armL", "armR", "legL", "legR"];

export function buildRig(obj) {
  const meshes = [];
  obj.traverse((o) => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) return null;
  // Measure the body (Roblox names body materials Player…), so hats and wings don't skew the joints.
  const body = new THREE.Box3(), all = new THREE.Box3();
  for (const m of meshes) {
    m.geometry.computeBoundingBox();
    all.union(m.geometry.boundingBox);
    if ([].concat(m.material).some((x) => /^Player/i.test(x?.name || ""))) body.union(m.geometry.boundingBox);
  }
  const b = body.isEmpty() ? all : body;
  const s = (b.max.y - b.min.y) / 5, mx = (b.min.x + b.max.x) / 2, mz = (b.min.z + b.max.z) / 2, y0 = b.min.y;
  const J = { hip: y0 + 2 * s, neck: y0 + 4 * s, shoulder: y0 + 3.75 * s, armX: 1.0 * s };
  const region = (x, y) => (y >= J.neck ? "head" : y < J.hip ? (x < mx ? "legL" : "legR") : Math.abs(x - mx) > J.armX ? (x < mx ? "armL" : "armR") : "torso");

  const joints = {
    torso: new THREE.Vector3(mx, J.hip, mz), head: new THREE.Vector3(mx, J.neck, mz),
    armL: new THREE.Vector3(mx - 1.5 * s, J.shoulder, mz), armR: new THREE.Vector3(mx + 1.5 * s, J.shoulder, mz),
    legL: new THREE.Vector3(mx - 0.5 * s, J.hip, mz), legR: new THREE.Vector3(mx + 0.5 * s, J.hip, mz),
  };
  const piv = Object.fromEntries(PARTS.map((p) => [p, new THREE.Group()]));
  piv.torso.position.copy(joints.torso);
  for (const p of ["head", "armL", "armR"]) { piv[p].position.copy(joints[p]).sub(joints.torso); piv.torso.add(piv[p]); }
  for (const p of ["legL", "legR"]) piv[p].position.copy(joints[p]);
  const counts = Object.fromEntries(PARTS.map((p) => [p, 0]));

  for (const m of meshes) {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const pos = g.attributes.position, n = pos.count / 3;
    const names = Object.keys(g.attributes), out = Object.fromEntries(PARTS.map((p) => [p, Object.fromEntries(names.map((k) => [k, []]))]));
    for (let t = 0; t < n; t++) {
      const a = t * 3, cx = (pos.getX(a) + pos.getX(a + 1) + pos.getX(a + 2)) / 3, cy = (pos.getY(a) + pos.getY(a + 1) + pos.getY(a + 2)) / 3;
      const r = region(cx, cy);
      counts[r]++;
      for (const k of names) { const at = g.attributes[k], sz = at.itemSize; for (let v = 0; v < 3; v++) for (let c = 0; c < sz; c++) out[r][k].push(at.array[(a + v) * sz + c]); }
    }
    for (const p of PARTS) {
      if (!out[p].position.length) continue;
      const geo = new THREE.BufferGeometry();
      for (const k of names) geo.setAttribute(k, new THREE.Float32BufferAttribute(out[p][k], g.attributes[k].itemSize));
      const piece = new THREE.Mesh(geo, m.material);
      piece.castShadow = m.castShadow;
      // Place the piece so the joint is its origin.
      piece.position.copy(joints[p]).negate();
      piv[p].add(piece);
    }
    if (g !== m.geometry) g.dispose();
    m.geometry.dispose();
    m.removeFromParent();
  }
  // Without arms and legs (odd avatars), fall back to moving the whole body.
  if (!counts.armL || !counts.armR || !counts.legL || !counts.legR) {
    for (const p of PARTS) piv[p].traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    return null;
  }
  obj.add(piv.torso, piv.legL, piv.legR);
  return { ...piv, rest: piv.torso.position.y, s };
}

// An original dance on a 120 BPM beat: four moves of two bars each, looping. Returns how far to turn the whole body.
// arms: rotation.x swings forward/back, rotation.z lifts out to the side. Left arm is -x.
const ease = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
export function danceRig(r, t) {
  const bpm = 120, beat = (t * bpm) / 60, b = beat % 1, ph = Math.floor(beat / 8) % 4, sw = Math.sin(beat * Math.PI);
  const bounce = Math.abs(Math.sin(beat * Math.PI));
  const set = (p, x = 0, y = 0, z = 0) => r[p].rotation.set(x, y, z);
  r.torso.position.y = r.rest - (1 - bounce) * r.s * 0.12;
  if (ph === 0) {
    // Pump: fists punch up in turns, hips bounce, head bobs.
    const up = ease(b), L = Math.floor(beat) % 2 === 0;
    set("armL", 0, 0, -(L ? 2.6 * up + 0.2 : 0.35));
    set("armR", 0, 0, L ? 0.35 : 2.6 * up + 0.2);
    set("torso", 0, sw * 0.12, sw * 0.06);
    set("head", (1 - bounce) * 0.25, 0, 0);
    set("legL", 0, 0, -0.08); set("legR", 0, 0, 0.08);
  } else if (ph === 1) {
    // Side step: step out on each beat with arms swinging across the body.
    set("torso", 0, sw * 0.25, -sw * 0.12);
    set("armL", sw * 0.9, 0, -0.3 - Math.max(0, sw) * 0.5);
    set("armR", -sw * 0.9, 0, 0.3 + Math.max(0, -sw) * 0.5);
    set("legL", 0, 0, -0.1 - Math.max(0, sw) * 0.45);
    set("legR", 0, 0, 0.1 + Math.max(0, -sw) * 0.45);
    set("head", 0, -sw * 0.2, sw * 0.12);
  } else if (ph === 2) {
    // Hands up: both arms high, waving side to side, knees pumping.
    set("armL", 0, 0, -2.75 + sw * 0.35);
    set("armR", 0, 0, 2.75 + sw * 0.35);
    set("torso", 0, 0, sw * 0.14);
    set("legL", -Math.max(0, sw) * 0.7, 0, -0.05);
    set("legR", -Math.max(0, -sw) * 0.7, 0, 0.05);
    set("head", -0.12, sw * 0.18, -sw * 0.1);
  } else {
    // Running man: legs slide back and forth, arms pump like a sprinter, quick turn at the end.
    set("legL", sw * 0.75, 0, 0); set("legR", -sw * 0.75, 0, 0);
    set("armL", -sw * 1.0, 0, -0.2); set("armR", sw * 1.0, 0, 0.2);
    set("torso", 0.08, 0, 0);
    set("head", 0.1 * bounce, 0, 0);
    return beat % 8 > 7 ? ease((beat % 8) - 7) * Math.PI * 2 : 0;
  }
  return Math.sin(t * 0.7) * 0.35;
}
