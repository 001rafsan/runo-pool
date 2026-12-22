// The pool table on the RUNO felt: cloth, wooden rails with gaps at the six pockets, numbered balls that roll,
// a cue that pulls back and strikes, and a guide line to the first ball in the way.
import { THREE, PI, V, INK, ink, lights, slab, clock, boardRoot, canvas, ground, inkText } from './kit3d.js';
import { toTexture } from './cards.js';
import { R, TW, TH, POCKETS } from './engine.js';
import { aim } from './aim.js';
import { L } from './scene.js';
const Q = new THREE.Quaternion();

export const COL = { 1: '#f5c518', 2: '#1f5fd0', 3: '#d4142f', 4: '#6a2fa0', 5: '#f07a1a', 6: '#1a8f3c', 7: '#7a1f1f', 8: '#141316' };
const S = 2.75, RAIL = .2, FELT = '#1f8a4c', WOOD = '#6b3416';
const tw = (x, y, h = 0) => V((x - TW / 2) * S, .14 + h, (y - TH / 2) * S); // table units -> board space

function ballTexture(id) {
  const [k, g] = canvas(256, 128), c = COL[id > 8 ? id - 8 : id] || '#fff';
  if (id === 0) { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#d4142f'; for (const u of [64, 192]) { g.beginPath(); g.arc(u, 64, 6, 0, 7); g.fill(); } return toTexture(k); }
  g.fillStyle = id > 8 ? '#fbf8ef' : c; g.fillRect(0, 0, 256, 128);
  if (id > 8) { g.fillStyle = c; g.fillRect(0, 38, 256, 52); }
  for (const u of [64, 192]) { g.beginPath(); g.arc(u, 64, 19, 0, 7); g.fillStyle = '#fbf8ef'; g.fill(); g.fillStyle = INK; g.font = `700 ${id > 9 ? 20 : 25}px "Arimo",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(id, u, 65); }
  return toTexture(k);
}
function paintCloth(g, w, h) {
  const px = w / (TW * S + RAIL * 2), ox = RAIL * px, oy = RAIL * px, cw = TW * S * px, ch = TH * S * px;
  g.fillStyle = WOOD; g.fillRect(0, 0, w, h);
  const gr = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * .6); gr.addColorStop(0, '#2aa35c'); gr.addColorStop(1, '#17703c');
  g.fillStyle = gr; g.fillRect(ox - 20, oy - 20, cw + 40, ch + 40);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox + cw * .25, oy); g.lineTo(ox + cw * .25, oy + ch); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)'; for (const u of [.25, .75]) { g.beginPath(); g.arc(ox + cw * u, oy + ch / 2, 5, 0, 7); g.fill(); }
  g.save(); g.globalAlpha = .13; inkText(g, 'RUNO', w / 2, h / 2, ch * .32, '#fff'); g.restore();
  POCKETS.forEach(([x, y], i) => { g.beginPath(); g.arc(ox + x * cw, oy + Math.max(0, Math.min(1, y)) * ch, (i % 3 === 1 ? .052 : .064) * S * px * 1.05, 0, 7); g.fillStyle = '#060506'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); });
}

export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .32), C = clock();
  const W = TW * S + RAIL * 2, D = TH * S + RAIL * 2;
  const B = slab(root, W, D, paintCloth, { edge: '#3b1c0c', rim: .3, px: 1600 });
  // rails: wooden bars between the pockets, cushion edge facing in
  const wood = new THREE.MeshLambertMaterial({ color: WOOD }), cush = new THREE.MeshLambertMaterial({ color: '#16683a' });
  const bar = (x0, y0, x1, y1, side) => { // table units, along one edge
    const len = Math.hypot(x1 - x0, y1 - y0) * S, g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(len, .1, RAIL), wood), o = new THREE.Mesh(m.geometry, ink);
    o.scale.set(1.01, 1.12, 1.08); g.add(o, m); const c = new THREE.Mesh(new THREE.BoxGeometry(len - .1, .07, .06), cush); c.position.set(0, -.005, -side * (RAIL / 2 - .03)); g.add(c);
    const mid = tw((x0 + x1) / 2, (y0 + y1) / 2, .05); g.position.copy(mid); g.position.z += side * RAIL / 2 * (Math.abs(y1 - y0) < .001 ? 1 : 0); g.position.x += side * RAIL / 2 * (Math.abs(x1 - x0) < .001 ? 1 : 0);
    if (Math.abs(x1 - x0) < .001) g.rotation.y = PI / 2; root.add(g);
  };
  const gap = .07;
  bar(gap, 0, 1 - gap * .8, 0, -1); bar(1 + gap * .8, 0, 2 - gap, 0, -1); bar(gap, 1, 1 - gap * .8, 1, 1); bar(1 + gap * .8, 1, 2 - gap, 1, 1);
  bar(0, gap, 0, 1 - gap, -1); bar(2, gap, 2, 1 - gap, 1);
  // balls
  const geo = new THREE.SphereGeometry(R * S, 28, 18), balls = new Map();
  const ballOf = id => { let o = balls.get(id); if (o) return o; const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: ballTexture(id) })), out = new THREE.Mesh(geo, ink); out.scale.setScalar(1.1); m.add(out);
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); root.add(m); o = { m, x: 0, y: 0 }; balls.set(id, o); return o; };
  const put = (o, x, y) => { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d > 1e-5) { const ax = new THREE.Vector3(dy, 0, -dx).normalize(); o.m.quaternion.premultiply(Q.setFromAxisAngle(ax, d / R)); } o.x = x; o.y = y; o.m.position.copy(tw(x, y, R * S)); };
  // the cue and the guide
  const cue = new THREE.Group(), stickGeo = new THREE.CylinderGeometry(.022, .042, 2.3, 16); stickGeo.rotateZ(PI / 2); stickGeo.translate(-1.15, 0, 0);
  const stick = new THREE.Mesh(stickGeo, new THREE.MeshLambertMaterial({ color: '#d9a35e' })), stickInk = new THREE.Mesh(stickGeo, ink); stickInk.scale.set(1, 1.25, 1.25);
  const tipGeo = new THREE.CylinderGeometry(.023, .023, .05, 12); tipGeo.rotateZ(PI / 2); tipGeo.translate(-.025, 0, 0); const tip = new THREE.Mesh(tipGeo, new THREE.MeshLambertMaterial({ color: '#2a6fe0' }));
  const butt = new THREE.Mesh(new THREE.CylinderGeometry(.043, .045, .5, 16).rotateZ(PI / 2).translate(-2.05, 0, 0), new THREE.MeshLambertMaterial({ color: '#17161a' }));
  const arm = new THREE.Group(); arm.add(stickInk, stick, tip, butt); arm.rotation.z = -.07; cue.add(arm); cue.visible = false; root.add(cue);
  const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false });
  const guide = new THREE.Mesh(new THREE.PlaneGeometry(1, .018).rotateX(-PI / 2).translate(.5, 0, 0), lineMat), ghost = new THREE.Mesh(new THREE.RingGeometry(R * S * .85, R * S, 28).rotateX(-PI / 2), lineMat);
  const after = new THREE.Mesh(new THREE.PlaneGeometry(1, .014).rotateX(-PI / 2).translate(.5, 0, 0), new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: .85, depthWrite: false }));
  root.add(guide, ghost, after); guide.visible = ghost.visible = after.visible = false;
  let state = null, aiming = false, shooting = false, pull = 0;
  function trace(a) { // first ball or rail along the aim, in table units
    const c = state.balls.find(b => b.id === 0), dx = Math.cos(a), dy = Math.sin(a); let best = Infinity, hit = null;
    for (const b of state.balls) { if (b.in || b.id === 0) continue; const fx = b.x - c.x, fy = b.y - c.y, t = fx * dx + fy * dy; if (t <= 0) continue; const q = fx * fx + fy * fy - t * t, rr = 4 * R * R; if (q > rr) continue; const s = t - Math.sqrt(rr - q); if (s < best) { best = s; hit = b; } }
    const wall = Math.min(dx > 0 ? (TW - R - c.x) / dx : dx < 0 ? (R - c.x) / dx : Infinity, dy > 0 ? (TH - R - c.y) / dy : dy < 0 ? (R - c.y) / dy : Infinity);
    if (wall < best) { best = wall; hit = null; }
    return { c, d: best, x: c.x + dx * best, y: c.y + dy * best, hit };
  }
  function drawAim() {
    const on = aiming && !shooting && state && !state.over; cue.visible = on || shooting; guide.visible = ghost.visible = on; after.visible = false; if (!state) return;
    const c = state.balls.find(b => b.id === 0); cue.position.copy(tw(c.x, c.y, R * S)); cue.rotation.y = -aim.a; arm.position.x = -R * S - .04 - pull;
    if (!on) return; const t = trace(aim.a), from = tw(c.x, c.y, .003), to = tw(t.x, t.y, .003);
    guide.position.copy(from); guide.scale.x = from.distanceTo(to); guide.rotation.y = -aim.a; ghost.position.copy(to); ghost.position.y += .002;
    if (t.hit) { const ox = t.hit.x - t.x, oy = t.hit.y - t.y, oa = Math.atan2(oy, ox); after.visible = true; after.position.copy(tw(t.hit.x, t.hit.y, .004)); after.rotation.y = -oa; after.scale.x = .55; }
  }
  function placeAll(G) {
    const seen = new Set(); for (const b of G.balls) { const o = ballOf(b.id); seen.add(b.id); o.m.visible = !b.in; o.m.scale.setScalar(1); if (!b.in) put(o, b.x, b.y); }
    for (const [id, o] of balls) if (!seen.has(id)) o.m.visible = false;
  }
  async function strike(a, power) {
    shooting = true; aim.a = a; const back = .12 + power * .42;
    await C.tween(.38, e => { pull = back * e; drawAim(); }); await C.tween(.07, e => { pull = back * (1 - e) - .02 * e; drawAim(); }); shooting = false; pull = 0; cue.visible = false;
  }
  async function playFrames(ids, frames, potted) {
    const objs = ids.map(id => ballOf(id)); objs.forEach(o => { o.m.visible = true; o.m.scale.setScalar(1); });
    const gone = new Set(), n = frames.length; let i = 0;
    await C.tween(n / 50, e => {
      const f = Math.min(n - 1, e * (n - 1)), k = Math.floor(f), t = f - k, A = frames[k], Bf = frames[Math.min(n - 1, k + 1)];
      objs.forEach((o, j) => {
        const ax = A[j * 2], bx = Bf[j * 2];
        if (bx < 0 || ax < 0) { if (!gone.has(j)) { gone.add(j); const p = potted.find(x => x.id === ids[j]), pk = POCKETS[p ? p.pocket : 0]; const from = o.m.position.clone(), to = tw(pk[0], Math.max(0, Math.min(1, pk[1])), -.05);
            C.tween(.25, q => { o.m.position.lerpVectors(from, to, q); o.m.scale.setScalar(1 - q * .6); }).then(() => { o.m.visible = false; }); } return; }
        put(o, ax + (bx - ax) * t, A[j * 2 + 1] + (Bf[j * 2 + 1] - A[j * 2 + 1]) * t);
      });
    });
    await C.wait(.28);
  }
  return {
    root,
    async sync(G, me, { instant = false, res, a } = {}) {
      if (!instant && res?.frames && a?.t === 'shot') { aiming = false; await strike(a.a, a.p); await playFrames(res.ids, res.frames, res.potted || []); }
      state = G; placeAll(G); drawAim();
    },
    hilite(G, me, on) { state = G; aiming = on; drawAim(); },
    pointer(type, { x, y, G, can, e }) {
      if (!can || !aiming || type === 'up') return type === 'move' ? '' : false;
      const p = ground(camera, root, x, y, .14 + R * S); if (!p) return type === 'move' ? '' : false;
      const c = G.balls.find(b => b.id === 0), tx = p.x / S + TW / 2, ty = p.z / S + TH / 2;
      if (Math.hypot(tx - c.x, ty - c.y) > .02) { aim.a = Math.atan2(ty - c.y, tx - c.x); drawAim(); }
      return type === 'move' ? 'crosshair' : true;
    },
    drag: () => aiming,
    update(dt) { root.rotation.y = L.tall ? PI / 2 : 0; root.scale.setScalar(L.tall ? 1.22 : 1); C.update(dt); if (aiming && !shooting) drawAim(); },
    clear() { aiming = false; shooting = false; cue.visible = guide.visible = ghost.visible = after.visible = false; },
    screen(id) { const o = balls.get(id ?? 0); if (!o) return null; const w = o.m.getWorldPosition(V(0, 0, 0)).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    redrawAim: drawAim,
  };
}
