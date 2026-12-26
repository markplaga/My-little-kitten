import * as THREE from 'three';
import { buildKitten, COATS } from './kitten.js';
import { Rig } from './rig.js';
import { Mind } from './mind.js';
import { ACTIONS } from './actions.js';
import { Voice } from './voice.js';
import { Toy, Ball, Treat } from './toy.js';
import { World, PLACES, MOODS } from './world.js';
import { Lens } from './lens.js';
import { reply, prompt, ACTS, THOUGHTS } from './talk.js';
import { B } from './skeleton.js';
import { Visitor } from './visit.js';
import { answer, together, PAL } from './pal.js';
import { readGift, Present } from './gift.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pick = a => a[Math.random() * a.length | 0];
const GIFT = readGift(), KEY = GIFT ? 'kitten-gift-' + GIFT.to : 'kitten';
const store = { get: () => { try { return JSON.parse(localStorage[KEY] || '{}'); } catch { return {}; } }, set: o => { try { localStorage[KEY] = JSON.stringify({ ...store.get(), ...o }); } catch {} } };
const boot = d => main({ ...store.get(), ...d }).catch(e => { console.error(e); $('veilText').textContent = 'This device could not show the kitten (3D graphics are unavailable).'; $('bar').parentNode.remove(); });
const hot = window.claude?.hot; hot?.ready ? hot.ready(d => boot(d || {})) : boot(hot?.data || {});

async function main(S) {
  if (GIFT) S = { cat: GIFT.cat, place: GIFT.place, person: GIFT.to, ...S };
  const Q = new URLSearchParams(location.search), canvas = $('view'), small = matchMedia('(pointer:coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 400), world = new World(scene, renderer, small), voice = new Voice(), lens = new Lens(renderer), toys = { feather: new Toy(scene), ball: new Ball(scene), treat: new Treat(scene) }; let toy = toys.feather, playing = '';
  const progress = (p, t) => { $('bar').style.transform = `scaleX(${p})`; if (t) $('veilText').textContent = t; }, rest = ms => new Promise(r => setTimeout(r, ms));
  let state = { cat: COATS[S.cat] ? S.cat : 'ginger', place: PLACES.some(p => p.id === S.place) ? S.place : PLACES[0].id, person: S.person || '', light: S.light || {}, sound: S.sound !== false, love: S.love ?? .55, seen: S.seen || 0, visits: (S.visits || 0) + 1, opened: !!S.opened }, cat, rig, mind; const cats = {}, log = [];
  const present = GIFT && new Present(GIFT); if (present) scene.add(present.collar); let wrapped = !!present && !state.opened; if (wrapped) { state.place = PLACES.some(p => p.id === GIFT.place && p.id !== 'cabin') ? GIFT.place : 'fireside'; state.light = {}; } if (present) document.body.classList.add('present');
  const save = () => { store.set(state); }; hot?.snapshot(() => ({ ...state, draft: $('say').value })); if (S.draft) $('say').value = S.draft;

  /* thoughts */
  let pal = null, bubbleT = 0, thinking = false;
  const think = (t, hold) => { thinking = false; $('think').textContent = t; $('bubble').hidden = false; $('bubble').offsetWidth; $('bubble').classList.add('show'); bubbleT = hold ?? 3.2 + t.length * .055; palT = 0; };
  let palT = 0; const palThink = (t, now) => { if (!pal?.seen || (!now && bubbleT > 0)) return; if (now) { bubbleT = 0; $('bubble').classList.remove('show'); } $('think2').textContent = t; $('bubble2').hidden = false; $('bubble2').offsetWidth; $('bubble2').classList.add('show'); palT = 3.4 + t.length * .055; };
  const TH = k => think(pick(THOUGHTS[k]));

  let density = 1; const strands = +Q.get('n') || (small ? 105000 : 210000);
  async function useCat(k) {
    if (!cats[k]) { const c = buildKitten(k, { strands }); c.rig = new Rig(c); c.mind = new Mind(c.rig, voice, toy, camera, t => { if (bubbleT <= 0 && palT <= 0 && !thinking) think(t); }); c.mind.onstart = mark; c.mind.love = clamp(state.love, .4, 1); c.mind.onfed = n => { bubbleT = 0; TH(n % 5 === 0 ? 'full' : 'fed'); c.mind.thoughtT = 9; }; cats[k] = c; }
    const old = cat; if (old) scene.remove(old.group); cat = cats[k]; ({ rig, mind } = cat); mind.toy = toy; mind.pal = pal; mind.tell = (k, n = 0) => pal?.hear(k, n); if (old) { rig.pos.copy(old.rig.pos); rig.heading = rig.lastHeading = old.rig.heading; rig.t = { ...old.rig.t }; rig.snap(); mind.start('sit'); } else { mind.bed = world.bed; settle(cat); rig.set({ ...rig.t }); mind.update(.016); rig.snap(); }
    scene.add(cat.group); mind.radius = world.radius; mind.blocks = world.blocks; mind.bed = world.bed; cat.setDensity(density); state.cat = k; $('name').textContent = COATS[k].name; document.title = COATS[k].name; save();
  }
  
  // where the kitten is when a place opens: in its bed, or in the middle
  const settle = c => { const b = world.bed; c.rig.pos.set(b?.x ?? 0, 0, b?.z ?? 0); c.rig.heading = c.rig.lastHeading = b?.yaw ?? world.yaw + .35; if (b) c.mind.start('lie'); else if (['bedin', 'bedout'].includes(c.mind.a.name)) c.mind.start('sit'); c.rig.snap(); };
  async function usePlace(id, first) { state.place = id; await world.load(id, p => first && progress(.35 + p * .6)); cam.yaw = world.yaw; toys.ball.radius = world.radius; toys.ball.blocks = world.blocks; if (mind) { for (const c of Object.values(cats)) { c.mind.radius = world.radius; c.mind.blocks = world.blocks; c.mind.bed = world.bed; c.mind.after = null; c.mind.queue = []; } if (playing) toy.show(true, V(0, 1.4, 2)); for (const c of Object.values(cats)) { settle(c); } pal?.settle(); if (present && id === GIFT.place) present.put(world, rig); } save(); }

  /* view */
  const cam = { yaw: world.yaw ?? .5, pitch: .08, dist: 7.4, tgt: V(0, .95, 0), y: .95, want: 0 }; let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, small ? 2 : 2);
  let off = 0; const wide = () => W >= 1000, shift = k => { const s = tab && !wide() ? Math.max(0, $('sheet').offsetHeight - H * .16) * .7 : 0, want = Math.min(80, H * .08) + Math.min(s, H * .13); if (Math.abs(want - off) < .4 && k < 1) return; off += (want - off) * k; camera.setViewOffset(W, H, 0, off, W, H); camera.updateProjectionMatrix(); };
  let tab = null; const size = () => { W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W < H ? 38 : 30; shift(1); }; addEventListener('resize', size);
  let calm = 0, behind = 0; const still = matchMedia('(prefers-reduced-motion:reduce)').matches; // drift round when the kitten has turned its back for a while
  const drift = dt => { if (wrapped) return; calm += dt; const q = cam.yaw - rig.heading - (mind.a.name === 'sleep' ? 1.2 : 0), d = Math.atan2(Math.sin(q), Math.cos(q)); behind = Math.abs(d) > 1.9 ? behind + dt : Math.abs(d) < 1.15 ? 0 : behind; if (still || calm < 5 || behind < 2.2 || pts.size || (playing && playing !== 'ball')) { cam.spin = (cam.spin || 0) * Math.exp(-dt * 3); } else cam.spin = (cam.spin || 0) + (-Math.sign(d) * .42 - (cam.spin || 0)) * Math.min(1, dt * 1.2); cam.yaw += cam.spin * dt; };
  const place = dt => {
    if (dt < 1) drift(dt);
    shift(1 - Math.exp(-dt * 6));
    const c = V(rig.w[B.spine2].x, clamp(rig.w[B.chest].y * .45 + .55, .65, 1.5), rig.w[B.spine2].z); c.lerp(rig.headPoint(0, .12, 0), clamp((6 - cam.dist) / 3, 0, 1)); if (toy.on) { c.lerp(V(toy.pos.x, clamp(toy.pos.y, .3, 2.4), toy.pos.z), .25); c.y += .15; }
    { let w = 0; if (pal?.seen && !pal.away) { const q = pal.rig.at('spine2'); w = clamp((cam.dist - 3.4) / 2.5, 0, 1); c.lerp(V(q.x, c.y, q.z), .45 * w); w *= .10 + clamp(Math.hypot(q.x - rig.pos.x, q.z - rig.pos.z) - 1.2, 0, 5) * .10; } cam.both = (cam.both ?? 0) + (w - (cam.both ?? 0)) * (1 - Math.exp(-dt * 1.6)); }
    cam.tgt.lerp(c, 1 - Math.exp(-dt * 2.6)); const d = cam.dist * (W < H ? (tab ? 1.55 : 1.24) : 1.2) * (1 + cam.both * (W < H ? 1.5 : 1)), cp = Math.cos(cam.pitch); camera.position.set(cam.tgt.x + Math.sin(cam.yaw) * cp * d, Math.max(.22, cam.tgt.y + Math.sin(cam.pitch) * d), cam.tgt.z + Math.cos(cam.yaw) * cp * d); world.keepIn(camera.position, cam.tgt, dt > 1); camera.lookAt(cam.tgt); camera.updateMatrixWorld();
  };

  /* touch: stroke the kitten, steer the wand, or look around */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), pts = new Map(), balls = [['head', .42, 0, .17, .18], ['neck', .3], ['chest', .40, 0, -.1, .05], ['spine2', .40, 0, -.12], ['spine1', .38, 0, -.12], ['pelvis', .38, 0, -.05, -.04], ['tail2', .2], ['tail5', .2], ['pawL', .16], ['pawR', .16], ['radL', .17], ['radR', .17], ['tibL', .22], ['tibR', .22], ['toeL', .16], ['toeR', .16]];
  const sph = new THREE.Sphere(), aim = e => { ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(ptr, camera); };
  const onCat = (e, rig = cat.rig) => { aim(e); if (wrapped) return null; let best = null, bd = 1e9; for (const [n, r, x = 0, y = 0, z = 0] of balls) { if (!rig.at(n)) continue; sph.set(V(x, y, z).applyQuaternion(rig.turn(n)).add(rig.at(n)), r); const p = ray.ray.intersectSphere(sph, V()); if (p) { const d = p.distanceTo(camera.position); if (d < bd) { bd = d; best = { p, n, d }; } } } return best; }, onPal = e => pal ? onCat(e, pal.rig) : null;
  let mode = null, pinch = 0, petSpeed = 0, lastPet = null, strokes = 0, toyMoved = 0;
  const steer = e => { aim(e); const f = camera.getWorldDirection(V()); f.y = 0; f.normalize(); const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(f, V(rig.pos.x, 0, rig.pos.z).addScaledVector(f, -.95)), p = ray.ray.intersectPlane(pl, V()); if (!p) return; const y0 = toy.R || .1; if (p.y < y0) { const g = ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -y0), V()); if (g) p.copy(g); } const l = Math.hypot(p.x, p.z), R = world.radius + 1.2; if (l > R) { p.x *= R / l; p.z *= R / l; } p.y = clamp(p.y, y0, 3.4); toy.aim.set(p.x, p.y + toy.seg * (toy.N - 1), p.z); toyMoved = 99; };
  // where a finger lands on the floor, if the kitten could walk there
  const floorAt = e => { aim(e); const g = ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V()); return g && Math.hypot(g.x, g.z) < world.radius + .6 ? g : null; }; let down = null;
  canvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), on: null };
    voice.wake(); $('say').blur(); pts.set(e.pointerId, e); try { canvas.setPointerCapture(e.pointerId); } catch {} if (pts.size === 2) { mode = 'pinch'; endPet(); const [a, b] = [...pts.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); return; }
    if (toy.on && e.button === 0) { mode = 'toy'; if (playing === 'ball') { aim(e); toy.held = true; toy.pos.copy(ray.ray.at(2.4, V())); } steer(e); return; } const h = e.button === 0 && onCat(e), o = e.button === 0 && onPal(e); if (o && !(h && h.d < o.d)) { mode = 'pal'; petPal(o); } else if (h) { mode = 'pet'; down.on = h.n; pet(h, e); } else { mode = 'look'; if (!$('sheet').hidden) openTab(null); }
  });
  canvas.addEventListener('pointermove', e => {
    const o = pts.get(e.pointerId); if (!o) { if (toy.on) { if (playing !== 'ball') steer(e); } else { aim(e); mind.cursor = ray.ray.at(camera.position.distanceTo(rig.w[B.head]) * .55, V()); if (Math.random() < .06) mind.cursorT = 1.6 + Math.random() * 2; } if (!toy.on) canvas.classList.toggle('pet', wrapped ? (aim(e), present.hit(ray)) : !!onCat(e) || !!onPal(e)); return; } const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY; pts.set(e.pointerId, e);
    if (mode === 'pinch' && pts.size > 1) { const [a, b] = [...pts.values()], q = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); cam.dist = clamp(cam.dist * pinch / q, 2.4, 13); pinch = q; turn(dx * .5, dy * .5); } else if (mode === 'toy') steer(e); else if (mode === 'pet') { const h = onCat(e); h ? pet(h, e) : endPet(true); } else if (mode === 'pal') { const h = onPal(e); if (h) petPal(h); } else if (mode === 'look') turn(dx, dy);
  });
  const turn = (dx, dy) => { calm = 0; cam.yaw -= dx * .0065; cam.pitch = clamp(cam.pitch + dy * .005, -.08, 1.25); }, up = e => {
    const tap = down && e.type === 'pointerup' && pts.size === 1 && performance.now() - down.t < 320 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 9;
    if (wrapped) { if (tap && mode === 'look' && (aim(e), present.hit(ray))) unwrap(); pts.delete(e.pointerId); if (!pts.size) mode = null; return; }
    if (mode === 'toy' && playing === 'ball') { let g = floorAt(e); if (!g) { g = ray.ray.direction.clone().setY(0).setLength(world.radius * .8); } toy.toss(g); voice.tap(false); }
    else if (tap && mode === 'pet' && down.on === 'head' && strokes < 5) { endPet(); if (mind.a.name === 'sleep') mind.ask('yawn'); else if (!mind.a.def.move) mind.start('boop'); voice.trill(); mind.love = Math.min(1, mind.love + .02); bubbleT = 0; TH('boop'); mind.thoughtT = 8; }
    else if (tap && mode === 'pal') mind.ask('hello');
    else if (tap && mode === 'look' && e.button === 0) { const g = floorAt(e); if (g) { ripple(g); const b = world.bed; if (b && Math.hypot(g.x - b.x, g.z - b.z) < 1.9) { mind.after = null; mind.ask('bedin'); mind.queue = [['loaf', { dur: 14 }]]; } else mind.ask(g.distanceTo(rig.pos) > 2 ? 'trot' : 'walk', { to: g }); } }
    pts.delete(e.pointerId); if (!pts.size) { endPet(); mode = null; } else mode = 'look'; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('wheel', e => { e.preventDefault(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .0012), 2.4, 13); }, { passive: false });
  function pet(h) { const U = cat.uniforms; if (lastPet) { const d = h.p.clone().sub(lastPet); if (d.length() > .004) { U.uStroke.value.lerp(d.normalize(), .4); strokes++; } } lastPet = h.p; U.uTouch.value.set(h.p.x, h.p.y, h.p.z, U.uTouch.value.w); mind.petting = true; mind.petAt = h.p; petSpeed = 1; if (strokes === 14) { bubbleT = 0; TH('pet'); if (mind.a.name === 'sleep') mind.ask('stretch'); else if (mind.love > .75 && ['lie', 'loaf'].includes(mind.a.name)) mind.ask('roll', { dur: 8 }); } $('hint').hidden = true; }
  function endPet(soft) { lastPet = null; if (mind) mind.petting = false; petSpeed = 0; if (!soft) strokes = 0; }

  // stroking the visitor
  let palPet = 0, strokedPal = null; function petPal(h) { const U = pal.pup.uniforms; if (strokedPal) { const d = h.p.clone().sub(strokedPal); if (d.length() > .004) U.uStroke.value.lerp(d.normalize(), .4); } strokedPal = h.p; U.uTouch.value.set(h.p.x, h.p.y, h.p.z, U.uTouch.value.w); palPet = .5; pal.pet(h.p); $('hint').hidden = true; }

  const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb3a7, transparent: true, opacity: 0, depthWrite: false })); ring.position.y = -9; ring.renderOrder = 4; scene.add(ring); let ringT = 9; const ripple = g => { ring.position.set(g.x, .16, g.z); ringT = 0; };

  /* the present */
  function wrap() { wrapped = true; document.body.classList.add('wrapped'); $('unwrap').hidden = false; cam.dist = W < H ? 10 : 7.6; cam.pitch = .26; cam.yaw = world.yaw - .10; cat.group.visible = false; mind.auto = false; mind.thoughtT = 1e9; mind.start('wrapped'); rig.snap(); let n = 0; const W8 = ['…mrrp?', 'It’s dark in here. And very papery.', 'I can hear you breathing.', 'Is it Christmas yet?']; present.onwiggle = () => { voice.crunch(); if (n % 2 === 0) { voice.trill(); think(W8[(n / 2) % W8.length], 2.8); } n++; }; }
  function unwrap() { voice.wake(); if (!present?.open()) return; $('unwrap').hidden = true; bubbleT = 0; voice.crunch(); setTimeout(() => voice.crunch(), 500); setTimeout(() => { cat.group.visible = true; }, 1000); mind.start('unbox'); mind.watch = 'you'; mind.watchT = 20; cam.want = 1;
    mind.onlanded = () => { mind.onlanded = null; wrapped = false; present.block(); state.opened = true; save(); mind.purr(1.6); mind.queue = [['sit', { dur: 12 }]]; setTimeout(showNote, 1500); }; }
  function showNote() { document.body.classList.remove('wrapped'); if (!$('note').open) $('note').showModal(); }
  if (present) {
    $('noteTo').textContent = GIFT.to ? `Dear ${GIFT.to},` : 'Hello,'; $('noteText').textContent = GIFT.note; $('noteFrom').textContent = GIFT.from; $('noteBtn').hidden = false; $('noteBtn').onclick = () => { voice.wake(); showNote(); }; $('unwrap').onclick = unwrap;
    $('noteClose').onclick = () => $('note').close(); $('note').onclick = e => { if (e.target === $('note')) $('note').close(); }; $('note').onclose = () => { mind.auto = true; mind.thoughtT = 7; bubbleT = 0; voice.trill(); mind.purr(1.5); think(GIFT.to ? `${GIFT.to}. That’s you! I’m yours now.` : 'That’s you! I’m yours now.', 5); hint(small ? 'Stroke the kitten with a finger, or say hello' : 'Drag on the kitten to stroke it, or say hello'); };
    $('rewrap').onclick = () => { state.opened = false; save(); location.reload(); };
  }

  /* toys */
  function usePlay(k) {
    toy.show(false); playing = k === playing ? '' : k || ''; if (playing) toy = toys[playing]; for (const c of Object.values(cats)) c.mind.toy = toy; toyMoved = 0; $('play').classList.toggle('on', !!playing); canvas.classList.toggle('toy', playing === 'feather' || playing === 'treat'); if (!playing) { hint(''); return; }
    toy.show(true, playing === 'feather' ? rig.local(.9, 2.4, 1.5) : playing === 'ball' ? camera.position.clone().lerp(rig.pos, .35).setY(1.8) : rig.local(0, 1.6, 3)); if (playing === 'ball') toy.toss(rig.local(.8, 0, 2));
    hint({ feather: small ? 'Drag the feather around. Two fingers to look around.' : 'Move the mouse to wave the feather', ball: small ? 'Tap or drag to throw the yarn' : 'Click where you want to throw the yarn', treat: small ? 'Drag the treat. Hold it low to feed, high to make the kitten stand.' : 'Hold the treat low to feed, high to make the kitten stand' }[playing]);
    if (['sleep', 'roll'].includes(mind.a.name)) mind.ask('stand', { dur: .3 }); bubbleT = 0; TH({ feather: 'toy' }[playing] || playing);
  }

  /* panels */
  const TRICKS = ['come', 'walk', 'hop', 'sit', 'lie', 'loaf', 'roll', 'stretch', 'groom', 'washside', 'scratch', 'shake', 'yawn', 'meow', 'knead', 'pounce', 'swat', 'beg', 'arch', 'chase', 'nuzzle', 'sniff', 'sleep'];
  const label = k => k === 'come' ? 'Come here' : ACTIONS[k].label, act = k => { if (k === 'come') mind.come(); else mind.ask(k); bubbleT = Math.min(bubbleT, .1); mind.thoughtT = .7; };
  const DOING = { stand: 'Looking around', sit: 'Sitting', lie: 'Lying down', loaf: 'Being a loaf', sleep: 'Fast asleep', walk: 'Exploring', trot: 'Coming to you', hop: 'Zoomies', stalk: 'Stalking', swatturn: 'On the hunt', pounce: 'Pouncing', swat: 'Swatting', groom: 'Washing', washside: 'Washing', knead: 'Making biscuits', nuzzle: 'Bumping heads', spook: 'Being enormous', hello: 'Saying hello', meet: 'Making friends', wash: 'Washing a friend', rub: 'Leaning in', tailbat: 'After that tail', ambush: 'Up to something', leap: 'Surprise!', tag: 'Chasing', flee: 'Running away', cuddle: 'Curled up', beg: 'Standing tall', arch: 'Being enormous', chase: 'Chasing a tail', meow: 'Talking', bedin: 'Going to bed', bedout: 'Getting up', eat: 'Eating', boop: 'Booped', sniff: 'Sniffing', roll: 'Showing belly', scratch: 'Scratching', shake: 'Shaking off', yawn: 'Yawning', stretch: 'Stretching' };
  function mark(n) { $('mood').textContent = DOING[n] || ''; document.querySelectorAll('.tricks button').forEach(b => b.classList.toggle('on', b.dataset.k === n)); }
  const el = (t, o = {}, ...c) => { const e = document.createElement(t); for (const k in o) k === 'on' ? e.classList.toggle('on', o.on) : k.startsWith('data') || k.startsWith('aria') || k === 'role' || k === 'style' ? e.setAttribute(k, o[k]) : e[k] = o[k]; e.append(...c); return e; };
  function openTab(n) {
    tab = tab === n ? null : n; const s = $('sheet'); s.hidden = !tab; if (tab) $('hint').hidden = true; s.replaceChildren(); document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-expanded', b.dataset.tab === tab)); if (!tab) return;
    if (tab === 'acts') { const g = el('div', { className: 'tricks' }); TRICKS.forEach(k => g.append(el('button', { 'data-k': k, textContent: label(k), on: mind.a.name === k, onclick: () => { voice.wake(); act(k); } }))); s.append(g); const f = el("button", { className: "switch", role: "switch", "aria-checked": mind.auto }, "Does things on its own", el("i")); f.onclick = () => { const v = !mind.auto; for (const c of Object.values(cats)) c.mind.auto = v; if (pal) pal.mind.auto = v; f.setAttribute('aria-checked', v); }; s.append(f); }
    if (tab === 'play') { const g = el('div', { className: 'toys' }); for (const [k, n, d] of [['feather', 'Feather wand', 'M4 20L15 5M15 5c4 1 4 5 2.5 8M17.5 13c-2.5 1.5-2.5 4.5-.5 6.5 2-1.5 2.5-4.5.5-6.5z'], ['ball', 'Ball of yarn', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM5 9c5-1 10 2 13 7M7 6c5 0 10 3 12.500 8M4.500 13c4-.5 8 2 10 6M20 20c-2 1.500-4 1-5-1'], ['treat', 'Fish treat', 'M21 12c-3 5-9 5.500-13 1L3 16.500v-9L8 11c4-4.500 10-4 13 1zM16.500 10.500v.1']]) { const b = el('button', { on: playing === k, onclick: () => { voice.wake(); openTab(null); usePlay(k); } }); b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg><span>${playing === k ? 'Put away' : n}</span>`; g.append(b); } s.append(g, el('p', { className: 'tip', textContent: 'With no toy out, tap the floor to call the kitten there, or tap its nose.' })); }
    if (tab === 'cats') { const g = el('div', { className: 'cards two' }); for (const k in COATS) g.append(el('button', { on: state.cat === k, style: `background-image:url(assets/${k}.webp)`, onclick: async e => { if (state.cat === k) return; const n = e.currentTarget.firstChild; n.textContent = 'Coming…'; await rest(40); await useCat(k); TH('swap'); voice.trill(); tab = null; openTab('cats'); } }, el('span', { textContent: COATS[k].name }))); s.append(g); }
    if (tab === 'friend') s.append(friendPanel());
    if (tab === 'places') { const g = el('div', { className: 'cards' }); for (const p of PLACES) g.append(el('button', { on: state.place === p.id, style: `background-image:url(assets/${p.id}.webp)`, onclick: async e => { if (state.place === p.id) return; e.currentTarget.firstChild.textContent = 'Going…'; await rest(40); await usePlace(p.id); state.light = {}; TH('place'); tab = null; openTab('places'); } }, el('span', { textContent: p.name }))); s.append(g); }
    if (tab === 'light') {
      const L = world.light, m = el('div', { className: 'moods' }), rows = []; for (const k in MOODS) m.append(el('button', { textContent: k, on: L.mood === k, onclick: e => { world.setLight({ ...MOODS[k], ...(k === 'Night' && world.P.start.mood === k ? world.P.start : {}), mood: k }); sync(); TH(k === 'Night' ? 'dark' : 'light'); } })); s.append(m);
      const G = { sun: 'linear-gradient(90deg,#34406b,#f0a25c,#ffe9b8,#f0a25c,#34406b)', warm: 'linear-gradient(90deg,#8fb8ff,#fff4e6,#ff9a4a)', power: 'linear-gradient(90deg,#120c10,#fff)', lamp: 'linear-gradient(90deg,#43303a,#ffbe6b)' };
      for (const [k, n, a, b] of [['power', 'Brightness', .15, 1.6], ['sun', 'Sun position', 0, 1], ['warm', 'Warmth', -1, 1], ['lamp', world.lampName, 0, 1]]) { const i = el('input', { type: 'range', id: 'l-' + k, min: a, max: b, step: .01, value: L[k], 'aria-label': n, style: `--g:${G[k]}`, oninput: () => { world.setLight({ [k]: +i.value, mood: '' }); sync(1); } }); rows.push([k, i]); s.append(el('label', { className: 'row' }, el('span', { textContent: n }), i)); }
      const sync = from => { if (!from) for (const [k, i] of rows) i.value = world.light[k]; [...m.children].forEach(b => b.classList.toggle('on', b.textContent === world.light.mood)); state.light = { ...world.light }; save(); };
    }
  }
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { voice.wake(); openTab(b.dataset.tab); });
  /* a puppy comes to visit */
  let coming = 0, kit = null; const callers = {}, home = { animal: () => cat, answer, world, camera, toy: () => toy, think: palThink, sound: () => state.sound, gone: v => { if (pal !== v) return; goodbye(); bubbleT = 0; TH('alone'); mind.thoughtT = 9; } };
  const goodbye = () => { scene.remove(pal.pup.group); pal = null; coming++; for (const c of Object.values(cats)) { c.mind.pal = null; c.mind.toy = toy; } toys.ball.others = []; $('palLine').hidden = true; $('friend').classList.remove('on'); palT = 0; $('bubble2').classList.remove('show'); if (tab === 'friend') { tab = null; openTab('friend'); } };
  async function visit(k) {
    if (wrapped || pal?.kind === k) return; const n = ++coming; hint('Somebody is on the way…'); await rest(40); try { kit ??= await import('./dog/index.js'); } catch (e) { console.error(e); hint('The puppy couldn’t come. Check your connection and try again.'); return; } if (!Object.hasOwn(kit.COATS, k) || n !== coming) return;
    const known = callers[k]; if (!known) { await rest(40); callers[k] = new Visitor(kit, k, Math.round(strands * .6), home); } if (n !== coming) return; if (pal) goodbye(); const v = pal = callers[k]; if (known) v.enter(); v.mind.auto = mind.auto; v.voice.mute(!state.sound); v.voice.wake(); v.pup.setDensity(density); for (const c of Object.values(cats)) c.mind.pal = v; toys.ball.others = [v.rig];
    $('palLine').textContent = `with ${v.name}`; $('palLine').hidden = false; $('friend').classList.add('on'); mind.watch = 'pal'; mind.watchT = 8; v.voice.bark(2); bubbleT = 0; TH('company'); mind.thoughtT = 9; if (tab === 'friend') { tab = null; openTab('friend'); } prev = performance.now();
  }
  function friendPanel() {
    const g = el('div', { className: 'pals' }), p = t => el('p', { className: 'tip', textContent: t });
    if (!pal) { const c = el('div', { className: 'cards two' }); for (const [k, n] of [['golden', 'Biscuit'], ['beagle', 'Waffles'], ['cavalier', 'Charlie'], ['husky', 'Koda'], ['labrador', 'Pepper']]) c.append(el('button', { style: `background-image:url(assets/${k}.webp)`, onclick: () => { voice.wake(); openTab(null); visit(k); } }, el('span', { textContent: n }))); g.append(el('h2', { textContent: 'Invite a puppy' }), c); return g; }
    const group = (acts, list, f, data) => { const t = el('div', { className: 'tricks' }); list.forEach(k => t.append(el('button', { [data]: k, textContent: acts[k].label, onclick: () => { voice.wake(); f(k); } }))); return t; };
    g.append(el('h2', { textContent: `${COATS[state.cat].name} and ${pal.name}` }), group(ACTIONS, PAL, k => { mind.ask(k); bubbleT = Math.min(bubbleT, .1); mind.thoughtT = .7; }, 'data-k'), el('h2', { textContent: `Ask ${pal.name}` }), group(kit.ACTIONS, kit.PAL, k => { if (!pal || pal.busy(pal.mind)) return; pal.mind.ask(k); palT = 0; bubbleT = Math.min(bubbleT, .1); pal.mind.thoughtT = .7; }, 'data-v'), p(`They get along by themselves. Stroke ${pal.name}, or say “${pal.name}, roll over”.`), el('button', { className: 'plain', type: 'button', textContent: 'Say goodbye', onclick: () => { voice.wake(); pal?.leave(); openTab(null); } })); return g;
  }

  $('photo').onclick = () => { voice.wake(); draw(); const c = document.createElement('canvas'), q = canvas.width / canvas.height, w = Math.min(canvas.width, 1800), h = Math.round(w / q), m = Math.round(Math.min(w, h) * .045), x = c.getContext('2d'); c.width = w + m * 2; c.height = h + m * 4.2; x.fillStyle = '#fffaf6'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, m, m, w, h); x.fillStyle = '#3a2a2c'; x.textBaseline = 'middle'; x.font = `500 ${Math.round(m * 1.35)}px Fredoka, system-ui, sans-serif`; x.fillText(COATS[state.cat].name, m * 1.2, h + m * 2.65); x.font = `500 ${Math.round(m * .7)}px Figtree, system-ui, sans-serif`; x.textAlign = 'right'; x.fillText(new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), w + m * .8, h + m * 2.65);
    const u = c.toDataURL('image/jpeg', .92); $('shotImg').src = u; $('shotSave').href = u; $('shotSave').download = COATS[state.cat].name.toLowerCase() + '.jpg'; $('shot').showModal(); voice.shutter(); };
  $('shotClose').onclick = () => $('shot').close(); $('shot').onclick = e => { if (e.target === $('shot')) $('shot').close(); };
  $('sound').onclick = () => { voice.wake(); state.sound = !state.sound; voice.mute(!state.sound); for (const v of Object.values(callers)) v.voice.mute(!state.sound); $('sound').setAttribute('aria-pressed', state.sound); save(); }; voice.on = state.sound; $('sound').setAttribute('aria-pressed', state.sound);
  let hintT = 0; const hint = t => { $('hint').textContent = t; $('hint').hidden = !t; hintT = 6; };

  /* talking: an instant reaction from the kitten itself, and Claude's idea of its thoughts where the page can ask */
  let sample = null, asked = 0; window.claude?.use?.('sample').then(s => sample = s).catch(() => {});
  const react = r => { mind.love = clamp(mind.love + (r.love || 0), 0, 1); if (r.sound === 'purr') { mind.purr(1.2); voice.trill(); } else if (r.sound && r.sound !== 'none') voice[r.sound]?.(); if (r.act === 'come') mind.come(); else if (ACTIONS[r.act]) mind.ask(r.act); };
  async function hear(text) {
    text = text.trim(); if (!text) return; voice.wake(); rig.twL = rig.twR = 1; mind.watch = 'you'; mind.watchT = 8; const own = pal?.told(text); if (own) { palThink(own, true); return; } const two = pal && together(text); if (two) { mind.ask(two[1]); think(two[2], 5); mind.thoughtT = 12; return; } const r = reply(text, COATS[state.cat].name); if (r.name) { state.person = r.name; save(); } if (/\b(what('?s| is) my name|who am i|remember me|know my name)\b/i.test(text) && state.person) Object.assign(r, { thought: `${state.person}. You’re ${state.person}. I keep it next to the fish thoughts.`, act: 'nuzzle', sound: 'trill' }); mind.purr(.9); mind.thoughtT = 14;
    const local = () => { react(r); think(r.thought, 6); }; if (!sample) { local(); log.push([text, r.thought]); log.splice(0, log.length - 5); return; }
    const first = asked++ === 0; let done = false; if (first) { local(); done = true; } else { think('…', 9); thinking = true; voice.trill(); } const late = first ? 0 : setTimeout(() => { if (!done) { done = true; local(); } }, 7000);
    try {
      const j = await sample.json(prompt(text, { cat: COATS[state.cat].name, kind: COATS[state.cat].kind, place: PLACES.find(p => p.id === state.place).name, light: world.light.mood || 'soft', doing: DOING[mind.a.name] + (pal ? ` (${pal.name}, a puppy, is visiting you)` : ''), love: Math.round(mind.love * 10), play: Math.round(mind.play * 10), energy: Math.round(mind.energy * 10), name: state.person, log }), { cache: false });
      clearTimeout(late); const t = String(j?.thought || '').slice(0, 170); if (!t) throw 0; if (!done) react({ act: ACTS.includes(j.action) ? j.action : null, sound: ['purr', 'meow', 'trill', 'hiss'].includes(j.sound) ? j.sound : null, love: .05 }); done = true; think(t, 7); log.push([text, t]);
    } catch (e) { clearTimeout(late); if (!done) { done = true; local(); } if (e?.code === 'not_granted') sample = null; log.push([text, r.thought]); } log.splice(0, log.length - 5);
  }
  $('talk').onsubmit = e => { e.preventDefault(); const t = $('say').value; $('say').value = ''; hear(t); if (small) $('say').blur(); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (SR) {
    const m = $('mic'); m.hidden = false; let rec = null; m.onclick = () => { voice.wake(); if (rec) { rec.stop(); return; } try { rec = new SR(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; let last = ''; rec.onresult = e => { last = [...e.results].map(r => r[0].transcript).join(' '); $('say').value = last; }; rec.onerror = e => { if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) { m.hidden = true; hint('Voice isn’t available here, so type to the kitten instead.'); } }; rec.onend = () => { rec = null; m.classList.remove('on'); $('say').placeholder = 'Say something to the kitten'; if (last) { $('say').value = ''; hear(last); } }; rec.start(); m.classList.add('on'); $('say').placeholder = 'Listening…'; mind.watch = 'you'; mind.watchT = 9; } catch { rec = null; m.hidden = true; } };
  }
  addEventListener('keydown', e => { if (e.target === $('say') || $('note').open) return; if (e.key === 'Escape') openTab(null); if (e.key === 'ArrowLeft') turn(-30, 0); if (e.key === 'ArrowRight') turn(30, 0); if (e.key === 'ArrowUp') turn(0, 24); if (e.key === 'ArrowDown') turn(0, -24); });

  /* go */
  size(); progress(.12); await rest(30); await usePlace(state.place, true); if (Object.keys(state.light).length) world.setLight(state.light); cam.yaw = world.yaw; progress(.85, 'Fluffing the fur'); await rest(30); await useCat(state.cat); $('noteClose').textContent = `Meet ${COATS[state.cat].name}`; if (present && state.place === GIFT.place) { if (!wrapped) { present.finish(); } present.put(world, rig); if (wrapped) wrap(); } place(9); progress(1);
  let saveT = 0, prev = performance.now(), slow = 0, frames = 0, acc = 0, T = 0; const head = V();
  function step(dt) {
    T += dt; mind.bright = world.bright; mind.update(dt); rig.update(dt); rig.solve(camera); voice.tick(mind.purring, rig.breath);
    if (pal) { pal.update(dt); if (pal) { pal.rig.solve(camera); if (!pal.pup.group.parent) scene.add(pal.pup.group); } }
    if (toy.on && toyMoved < 1 && playing === 'treat') toy.aim.lerp(rig.local(0, 1.45, 2.1), dt * 2); if ((ringT += dt) < .7) { const k = ringT / .7; ring.scale.setScalar(.15 + .5 * k); ring.material.opacity = (1 - k) * .8; } else ring.material.opacity = 0;
    if (toy.on && toyMoved < 1 && playing === 'feather') { const t = T * 1.5, p = rig.local(Math.sin(t) * .8, 2.35 + Math.sin(t * 1.7) * .3, 1.35 + Math.cos(t * .8) * .2); toy.aim.copy(p); }
    if (present) { present.update(dt); present.wear(rig, B, cat); if (cam.want) { cam.dist += (7.0 - cam.dist) * Math.min(1, dt * .6); cam.pitch += (.13 - cam.pitch) * Math.min(1, dt * .6); if (!wrapped && Math.abs(cam.dist - 7) < .05) cam.want = 0; } }
    place(dt); toy.update(dt, camera, rig); if ((saveT += dt) > 15) { saveT = 0; state.love = mind.love; state.seen = Date.now(); save(); } world.update(dt, T, camera, rig, pal?.rig);
    const U = cat.uniforms, tw = U.uTouch.value; tw.w += ((mode === 'pet' && petSpeed ? .46 : 0) - tw.w) * Math.min(1, dt * 7); U.uPix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / (H * ratio); U.uWind.value.copy(world.wind); if (pal) { const P = pal.pup.uniforms, w = P.uTouch.value; if ((palPet -= dt) <= 0) strokedPal = null; w.w += ((palPet > 0 ? .46 : 0) - w.w) * Math.min(1, dt * 7); P.uPix.value = U.uPix.value; P.uWind.value.copy(world.wind); }
    if (mind.purring > .15) { const q = Math.sin(T * 160) * .0035 * mind.purring; rig.w[B.chest].y += q; } $('wave').classList.toggle('on', mind.purring > .2);
    if ((bubbleT -= dt) < 0) $('bubble').classList.remove('show'); if ((palT -= dt) < 0) $('bubble2').classList.remove('show'); if (hintT > 0 && (hintT -= dt) <= 0) $('hint').hidden = true;
    cloud($('bubble'), rig); if (pal) cloud($('bubble2'), pal.rig);
  }
  function cloud(b, rig) {
    head.copy(rig.at('head')); head.y += .82; const far = camera.position.distanceTo(head); head.project(camera); const bw = b.offsetWidth, bh = b.offsetHeight, hx = (head.x * .5 + .5) * W, hy = (.5 - head.y * .5) * H, right = hx > W * .56; let x = right ? hx - bw * .82 : hx - bw * .18, y = hy - bh - 48; { const low = 22 - y, k = clamp(low / 40, 0, 1), s = H / (2 * Math.tan(camera.fov * Math.PI / 360) * far); if (k > 0) { x += (right ? hx - .95 * s - bw - x : hx + .95 * s - x) * k; y = Math.max(y, 22); } } x = clamp(x, 12, W - bw - 12 - (y < 62 ? 54 : 0)); y = clamp(y, W < 700 ? (pal ? 116 : 84) : 22, H - bh - 200); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.style.setProperty('--tail', clamp((hx - x) / bw * 100, 12, 86) + '%'); b.classList.toggle('right', right);
  }
  const draw = () => { lens.m.uniforms.tint.value.copy(world.gradeV); lens.render(scene, camera, camera.position.distanceTo(rig.w[B.head]) * .75 + camera.position.distanceTo(rig.w[B.spine2]) * .25); };
  function frame(now) {
    const real = (now - prev) / 1000, dt = Math.min(.05, real); prev = now; if (dt > 0 && !paused) { step(dt); draw(); } requestAnimationFrame(frame);
    frames++; acc += real; if (acc > 1.6 && !Q.has('fixed')) { const fps = frames / acc; frames = acc = 0; if (document.hidden) return; if (fps < 34) { slow++; if (density > .36) { density = Math.max(.35, density * (fps < 18 ? .5 : .75)); cat.setDensity(density); pal?.pup.setDensity(density); } else if (ratio > 1) { ratio = Math.max(1, ratio - .35); size(); } world.lower(fps); if (slow > 1) lens.quality(slow > 3 ? 0 : 16); } }
  }
  let paused = false; window.kitten = { state, world, cam, voice, scene, camera, renderer, step, get mind() { return mind; }, get rig() { return rig; }, get cat() { return cat; }, get toy() { return toy; }, useCat, usePlace, usePlay, toys, present, unwrap, get wrapped() { return wrapped; }, think, hear, visit, get pal() { return pal; }, render: draw, lens, pause: v => paused = v, ACTIONS };
  // find out what this device can draw before the curtain lifts, so the first moments are smooth
  if (!Q.has('fixed')) { const gl = renderer.getContext(), px = new Uint8Array(4), time = () => { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < 2; i++) { step(.016); draw(); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / 2; };
    for (const ease of [() => { density = .72; cat.setDensity(density); }, () => { ratio = Math.max(1, ratio * .8); size(); lens.quality(16); }, () => { density = .5; cat.setDensity(density); world.lower(20); }, () => { ratio = Math.min(ratio, 1.1); size(); }, () => { density = .35; cat.setDensity(density); world.lower(20); lens.quality(0); }]) { if (time() < 19) break; ease(); await rest(0); } prev = performance.now(); }
  requestAnimationFrame(frame); if (Q.get('visit') && !wrapped) setTimeout(() => visit(Q.get('visit')), 2500); $('veil').classList.add('out'); setTimeout(() => $('veil')?.remove(), 1000);
  if (!wrapped) setTimeout(() => { const days = state.seen ? Math.floor((Date.now() - state.seen) / 864e5) : 0, P = state.person ? state.person + '! ' : ''; think(days > 1 ? `${P}You were gone ${days} days. I counted. On paws.` : P ? P + 'You came back!' : state.visits > 2 ? 'You again! I kept your spot warm.' : pick(THOUGHTS.greet), 5); state.seen = Date.now(); save(); if (!playing) hint(small ? 'Stroke the kitten with a finger, or say hello' : 'Drag on the kitten to stroke it, or say hello'); }, 900);
}
