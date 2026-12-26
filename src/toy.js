// A wand toy: a stick you steer, a string that swings, feathers and a bell on the end.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class Toy {
  constructor(scene) {
    this.on = false; this.N = 11; this.seg = .125; this.tip = V(1, 2.6, 1); this.aim = V(1, 2.6, 1); this.pts = Array.from({ length: this.N }, (_, i) => V(1, 2.6 - i * this.seg, 1)); this.old = this.pts.map(p => p.clone()); this.pos = this.pts[this.N - 1]; this.speed = 0; this.cool = 0;
    const g = this.group = new THREE.Group(); scene.add(g); g.visible = false; const std = (c, r = .6, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
    this.stick = new THREE.Mesh(new THREE.CylinderGeometry(.022, .045, 1, 12).translate(0, -.5, 0), std(0xb98a55, .45)); this.stick.castShadow = true; g.add(this.stick);
    this.grip = new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .14, 14).translate(0, -.93, 0), std(0xc4442f, .7)); g.add(this.grip);
    this.line = new THREE.Mesh(new THREE.BufferGeometry(), std(0xe9e2d2, .9)); this.line.frustumCulled = false; this.line.castShadow = true; g.add(this.line);
    const L = this.lure = new THREE.Group(); g.add(L); const bell = new THREE.Mesh(new THREE.SphereGeometry(.062, 20, 14), std(0xe2b04a, .22, { metalness: 1 })); L.add(bell); bell.castShadow = true;
    const leaf = (len, w) => { const p = [], c = [], ix = [], n = 14, a = new THREE.Color(); for (let i = 0; i <= n; i++) { const t = i / n, ww = w * Math.sin(Math.PI * Math.pow(t, .7)) + .003, z = -.12 * t * t * len; for (const s of [-1, 0, 1]) { p.push(s * ww * (1 + .12 * Math.sin(i * 7 + s)), -t * len, z + Math.abs(s) * ww * .35); a.set(this.cols[this.k % 4]).multiplyScalar(s ? 1 : .55).offsetHSL(0, 0, .05 * Math.sin(i * 5)); c.push(a.r, a.g, a.b); } if (i < n) { const q = i * 3; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4); } } this.k++; const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.setIndex(ix); b.computeVertexNormals(); return b; };
    this.cols = [0xd8412f, 0x1f8f8b, 0xf0b23a, 0xe9e4d6]; this.k = 0; const fm = std(0xffffff, .75, { vertexColors: true, side: THREE.DoubleSide }); this.leaves = [];
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(leaf(.42 + (i % 3) * .09, .055 + (i % 2) * .015), fm); m.rotation.set(.24 + (i % 3) * .12, i / 9 * 6.283, 0, 'YXZ'); m.castShadow = true; L.add(m); this.leaves.push(m); }
  }
  show(v, at) { this.on = v; this.group.visible = v; if (v && at) { this.aim.copy(at); this.tip.copy(at); this.pts.forEach((p, i) => { p.set(at.x, Math.max(.1, at.y - i * this.seg), at.z); this.old[i].copy(p); }); } }
  hit(v) { this.cool = .22; const n = this.N; for (let i = n - 3; i < n; i++) this.old[i].copy(this.pts[i]).addScaledVector(v, -.011); }
  update(dt, cam) {
    if (!this.on) return; this.cool -= dt; const n = this.N, b4 = this.pos.clone(), S = Math.max(1, Math.ceil(dt / .008)), h = dt / S;
    for (let s = 0; s < S; s++) { this.tip.lerp(this.aim, 1 - Math.exp(-h * 16)); for (let i = 1; i < n; i++) { const p = this.pts[i], o = this.old[i], d = i === n - 1 ? .995 : .985, x = p.clone(); p.add(p.clone().sub(o).multiplyScalar(d)); p.y -= 19 * h * h * (i === n - 1 ? 1 : .8); o.copy(x); } this.pts[0].copy(this.tip);
      for (let k = 0; k < 10; k++) for (let i = 0; i < n - 1; i++) { const a = this.pts[i], b = this.pts[i + 1], d = b.clone().sub(a), l = d.length() || 1e-4, e = (l - this.seg) / l; if (i) { a.addScaledVector(d, e * .5); b.addScaledVector(d, -e * .5); } else b.addScaledVector(d, -e); } for (const p of this.pts) if (p.y < .09) p.y = .09; }
    this.speed += (b4.distanceTo(this.pos) / Math.max(dt, .001) - this.speed) * Math.min(1, dt * 10);
    // the hand is somewhere near the lower corner of the view
    const hand = V(.95, .02, -1).applyMatrix4(cam.matrixWorld).sub(cam.position).normalize().multiplyScalar(cam.position.distanceTo(this.tip) * .55).add(cam.position); hand.y = Math.max(.5, hand.y); const d = this.tip.clone().sub(hand), l = Math.min(d.length(), 7); d.normalize();
    this.stick.position.copy(this.tip); this.stick.quaternion.setFromUnitVectors(V(0, 1, 0), d); this.stick.scale.set(1, l, 1); this.grip.position.copy(this.tip); this.grip.quaternion.copy(this.stick.quaternion); this.grip.scale.set(1, l, 1);
    this.line.geometry.dispose(); this.line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(this.pts), 24, .0085, 5);
    const dn = this.pos.clone().sub(this.pts[n - 2]).normalize(), vel = this.pos.clone().sub(b4).multiplyScalar(1 / Math.max(dt, .001)); dn.addScaledVector(vel, -.06).normalize(); this.lure.position.copy(this.pos); this.lure.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), dn), Math.min(1, dt * 14)); this.leaves.forEach((m, i) => m.rotation.x = .24 + (i % 3) * .12 + Math.min(.5, this.speed * .03) + .04 * Math.sin(performance.now() * .006 + i)); if (this.pos.y < .6) this.lure.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -1.35), .6);
  }
}

const mat = (c, r = .8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });

// A ball of yarn: hold it, throw it, and the kitten bats it about. Rolls, bounces and drags its loose end.
export class Ball {
  constructor(scene) {
    this.on = false; this.R = .27; this.mouth = null; this.fresh = false; this.taken = false; this.pos = V(0, 1, 3); this.vel = V(); this.aim = V(); this.speed = 0; this.cool = 0; this.held = false; this.radius = 4; this.blocks = []; this.N = 1; this.seg = 0;
    const g = this.group = new THREE.Group(); g.visible = false; scene.add(g); const wool = mat(0xc8475a, .95), R = this.R, ball = this.ball = new THREE.Group(); g.add(ball);
    ball.add(new THREE.Mesh(new THREE.SphereGeometry(R * .93, 24, 18), mat(0x7d2434, 1))); let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; const ring = new THREE.TorusGeometry(1, .062, 6, 44), im = new THREE.InstancedMesh(ring, wool, 120), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < 120; i++) { const bundle = Math.floor(i / 8), a = ((bundle * 7919) % 97) / 97 * 6.28, b = ((bundle * 104729) % 89) / 89 * 3.14, off = (i % 8 - 3.5) * .115; q.setFromEuler(new THREE.Euler(a + rnd() * .05, b + rnd() * .05, 0)); const rr = Math.sqrt(1 - off * off) * R * (.955 + bundle * .0036); im.setMatrixAt(i, M.compose(V(0, 0, off * R).applyQuaternion(q), q, V(rr, rr, R * .9))); im.setColorAt(i, c.setHSL(.975 + rnd() * .012, .52, .42 + rnd() * .14)); } im.castShadow = im.receiveShadow = true; ball.add(im);
    this.end = Array.from({ length: 18 }, () => V(0, .03, 0)); this.old = this.end.map(p => p.clone()); this.line = new THREE.Mesh(new THREE.BufferGeometry(), wool); this.line.frustumCulled = false; this.line.castShadow = true; g.add(this.line);
  }
  show(v, at) { this.on = v; this.group.visible = v; if (v && at) { this.pos.copy(at); this.vel.set(0, 0, 0); this.held = false; this.mouth = null; this.fresh = false; this.end.forEach((p, i) => { p.copy(at); this.old[i].copy(at); }); } }
  claim() {} // a visiting puppy fetches it: `mouth` says where it is carried, `fresh` that it was just thrown
  hit(v) { this.cool = .3; if (this.held || this.mouth) return; this.fresh = true; this.vel.set(v.x * 1.15, 2 + v.y * .9, v.z * 1.25); }
  toss(to, T = .62) { this.held = false; this.mouth = null; this.fresh = true; this.vel.set((to.x - this.pos.x) / T, (this.R - this.pos.y) / T + 21 * T, (to.z - this.pos.z) / T); }
  update(dt, cam, rig) {
    if (!this.on) return; this.cool -= dt; const p = this.pos, v = this.vel, R = this.R, b4 = p.clone(), S = Math.max(1, Math.ceil(dt / .01)), h = dt / S;
    for (let i = 0; i < S; i++) {
      if (this.mouth) { p.lerp(this.mouth(), 1 - Math.exp(-h * 45)); v.set(0, 0, 0); } else if (this.held) { p.lerp(this.aim, 1 - Math.exp(-h * 18)); v.set(0, 0, 0); } else {
        v.y -= 42 * h; p.addScaledVector(v, h); if (p.y < R) { p.y = R; if (v.y < -1.4) { this.onbounce?.(-v.y); v.y *= -.5; } else v.y = 0; } if (p.y < R + .02) { const k = Math.exp(-h * .85); v.x *= k; v.z *= k; if (Math.hypot(v.x, v.z) < .12) v.x = v.z = 0; }
        const l = Math.hypot(p.x, p.z), m = this.radius + .7; if (l > m) { const nx = p.x / l, nz = p.z / l, d = v.x * nx + v.z * nz; if (d > 0) { p.x = nx * m; p.z = nz * m; v.x -= 1.6 * d * nx; v.z -= 1.6 * d * nz; } }
        for (const b of this.blocks) { const dx = p.x - b[0], dz = p.z - b[1], q = Math.hypot(dx, dz) || 1, r = b[2] + R; if (q < r) { const nx = dx / q, nz = dz / q, d = v.x * nx + v.z * nz; p.x = b[0] + nx * r; p.z = b[1] + nz * r; if (d < 0) { v.x -= 1.6 * d * nx; v.z -= 1.6 * d * nz; } } }
        if (rig && p.y < 1) for (const o of [rig, ...(this.others ?? [])]) for (const n of [-.75, -.25, .25]) { const c = o.local(0, 0, n), dx = p.x - c.x, dz = p.z - c.z, q = Math.hypot(dx, dz) || 1; if (q < .55) { p.x = c.x + dx / q * .55; p.z = c.z + dz / q * .55; v.x += dx / q * .5; v.z += dz / q * .5; } }
      }
    }
    const d = p.clone().sub(b4); this.speed += (d.length() / Math.max(dt, .001) - this.speed) * Math.min(1, dt * 10); const flat = Math.hypot(d.x, d.z); if (flat > 1e-5) this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(d.z, 0, -d.x).normalize(), flat / R)); this.ball.position.copy(p);
    const e = this.end, n = e.length, sg = .15; for (let i = 1; i < n; i++) { const o = this.old[i], c = e[i].clone(), ground = e[i].y < .04; e[i].add(e[i].clone().sub(o).multiplyScalar(ground ? .5 : .94)); e[i].y -= 42 * dt * dt; o.copy(c); } e[0].copy(p).add(V(0, -R * .7, 0)); for (let k = 0; k < 8; k++) for (let i = 1; i < n; i++) { const a = e[i - 1], b = e[i], q = b.clone().sub(a), l = q.length() || 1e-4; if (l > sg) b.addScaledVector(q, -(l - sg) / l); if (b.y < .025) b.y = .025; }
    this.line.geometry.dispose(); this.line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e), 40, .015, 5);
  }
}

// A little fish biscuit, offered by hand.
export class Treat {
  constructor(scene) {
    this.on = false; this.food = true; this.pos = V(0, 1.4, 2); this.aim = V(0, 1.4, 2); this.speed = 0; this.cool = 0; this.N = 1; this.seg = 0; this.left = 1; this.wait = 0; this.eaten = 0; this.mouth = null;
    const g = this.group = new THREE.Group(); g.visible = false; scene.add(g); const s = new THREE.Shape(); s.moveTo(.20, 0); s.bezierCurveTo(.13, .11, -.03, .12, -.10, .025); s.lineTo(-.20, .085); s.quadraticCurveTo(-.165, 0, -.20, -.085); s.lineTo(-.10, -.025); s.bezierCurveTo(-.03, -.12, .13, -.11, .20, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .016, bevelThickness: .018, bevelSegments: 4, curveSegments: 16 }).translate(0, 0, -.017), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c98a45'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { x.fillStyle = ['#a9662a55', '#e0ad6a55', '#8a4d1e44'][i % 3]; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, .6 + Math.random() * 2.2, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace;
    const m = this.mesh = new THREE.Mesh(geo, mat(0xffffff, .85, { map: t, bumpMap: t, bumpScale: 1.5 })); m.castShadow = true; g.add(m); const eye = new THREE.Mesh(new THREE.SphereGeometry(.013, 10, 8), mat(0x4a2712, .7)); for (const k of [1, -1]) { const e = eye.clone(); e.position.set(.125, .025, .036 * k); m.add(e); }
    this.crumbs = Array.from({ length: 14 }, () => { const e = new THREE.Mesh(new THREE.IcosahedronGeometry(.013 + Math.random() * .012, 0), mat(0xb97a3a, .9)); e.visible = false; e.v = V(); g.add(e); return e; });
  }
  get ready() { return this.wait <= 0 && this.left > 0; }
  show(v, at) { this.on = v; this.group.visible = v; if (v && at) { this.aim.copy(at); this.pos.copy(at); this.left = 1; this.wait = 0; this.mouth = null; } }
  hit() {}
  bite() { this.left = Math.max(0, this.left - .34); if (this.left < .05) this.left = 0; for (let i = 0; i < 5; i++) { const c = this.crumbs[(this.ci = ((this.ci ?? 0) + 1) % this.crumbs.length)]; c.visible = true; c.position.copy(this.pos); c.v.set(Math.random() - .5, .8 + Math.random(), Math.random() - .5).multiplyScalar(1.6); } }
  finish() { this.eaten++; this.left = 0; this.wait = 2.2; this.mouth = null; }
  update(dt, cam) {
    if (!this.on) return; const b4 = this.pos.clone(); if (this.wait > 0 && (this.wait -= dt) <= 0) { this.left = 1; this.pos.copy(this.aim); }
    this.pos.lerp(this.mouth ?? this.aim, 1 - Math.exp(-dt * (this.mouth ? 12 : 14))); this.speed += (b4.distanceTo(this.pos) / Math.max(dt, .001) - this.speed) * Math.min(1, dt * 10); const m = this.mesh, s = this.left; m.visible = s > 0 && this.wait <= 0; m.scale.set(.35 + .65 * s, .5 + .5 * s, 1).multiplyScalar(s > 0 ? 1 : .001); m.position.copy(this.pos); m.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.1, .5, .35 + .08 * Math.sin(performance.now() * .003))));
    for (const c of this.crumbs) if (c.visible) { c.v.y -= 30 * dt; c.position.addScaledVector(c.v, dt); if (c.position.y < .03) { c.position.y = .03; c.v.set(0, 0, 0); c.life = (c.life ?? 5) - dt; if (c.life < 0) { c.visible = false; c.life = 5; } } }
  }
}
