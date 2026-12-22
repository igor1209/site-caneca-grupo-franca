import * as THREE from 'three';
import Lenis from 'lenis';
import { buildMug, beanGeometry } from './mug.js?v=14';

const TAU = Math.PI * 2;
const { clamp, lerp } = THREE.MathUtils;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// stacked composition: phones and tall narrow windows. The same query switches the layout in style.css
const stacked = matchMedia('(max-width: 1000px) and (max-aspect-ratio: 1/1)'), phone = () => stacked.matches;

/* ---------- text ---------- */
// headlines: each line rises out of its own mask, leaning like the cedilla and then standing up
$$('[data-split]').forEach(h => {
  h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i)
    .map((l, i) => `<span class="ln"><span style="--d:${150 + i * 90}ms">${l}</span></span>`).join('');
});
// statements: the ink reaches one word at a time as the chapter scrolls
const inked = $$('.statement').map(el => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  return { chapter: el.closest('section'), grid: el.parentElement, words: [...el.children], n: -1 };
});
$$('section, footer').forEach(s => $$('.rv', s).forEach((el, i) => el.style.setProperty('--d', `${i * 80}ms`)));
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.2 });
$$('.rv, [data-split]').forEach(el => io.observe(el));

/* ---------- reservation by WhatsApp ---------- */
$$('[data-order]').forEach(a => a.addEventListener('click', () => {
  const n = a.dataset.order === '2' ? 'duas Canecas França (R$ 139)' : 'uma Caneca França (R$ 79)';
  const body = `Olá! Quero reservar ${n}.`;
  a.href = `https://wa.me/5581992781701?text=${encodeURIComponent(body)}`;
}));

/* ---------- scroll ---------- */
// wheel scrolling glides; touch keeps the phone's own scrolling
const lenis = new Lenis({ lerp: .09, anchors: true });

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('#stage'), antialias: true, alpha: true });
let ratio = Math.min(devicePixelRatio, 2), slow = 0;
renderer.setPixelRatio(ratio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 12);
const viewH = 2 * 12 * Math.tan(THREE.MathUtils.degToRad(15));

const mug = buildMug(document.documentElement.dataset.mug, renderer);
scene.environment = mug.env;
scene.add(mug.group);
mug.pose(0, 1, 0, 0, 0);
// the pair sold as "Duas": own materials, so the section cut in the main mug never slices them
const twin = mug.group.clone();
twin.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = null; } });
const twins = [twin, twin.clone()]; scene.add(...twins);

const key = new THREE.DirectionalLight(0xfff1e0, 2.4);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.normalBias = .03; key.shadow.bias = -.0006;
Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 20 });
const rim = new THREE.DirectionalLight(0xffffff, 1.4);
scene.add(key, key.target, rim);

/* contact shadow: travels with the mug's foot, so it always lies on the table the mug stands on */
const soft = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(.45, 'rgba(0,0,0,.3)'); r.addColorStop(.75, 'rgba(0,0,0,.08)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
})();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.4), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, toneMapped: false }));
ground.rotation.x = -Math.PI / 2; ground.renderOrder = -1;
const table = new THREE.Group(); table.add(ground); scene.add(table);

/* steam: noise that climbs from the coffee, sways and thins out; grey, so it also reads on the white shape */
const steam = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.4), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { t: { value: 0 }, o: { value: 0 }, lean: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform float t, o, lean;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ return n(p)*.55 + n(p*2.1+7.)*.28 + n(p*4.3+3.)*.17; }
    void main(){
      float y = v.y, x = v.x - .5 + lean * y * y, T = mod(t, 600.);
      x += (fbm(vec2(3., y*2.4 - T*.62)) - .5) * .62 * y + sin(y*5. - T*1.5) * .03 * y;
      float w = mix(.17, .34, y);
      float curl = fbm(vec2(x*4. + 5., y*2.6 - T*.8));
      float a = smoothstep(w, 0., abs(x)) * smoothstep(.34, .74, fbm(vec2(x*5.5 + curl*1.3, y*3. - T*.95)));
      a *= smoothstep(0., .1, y) * smoothstep(1., .3, y);
      gl_FragColor = vec4(vec3(.74), a * o);
    }` }));
steam.renderOrder = 3; scene.add(steam);

/* coffee beans: a ring around the mug in the second chapter, a slow fall behind the close */
const N = phone() ? 38 : 84;
const beans = new THREE.InstancedMesh(beanGeometry(), new THREE.MeshPhysicalMaterial({ color: 0x3b2013, roughness: .5, clearcoat: .35, clearcoatRoughness: .4 }), N);
beans.frustumCulled = false; scene.add(beans);
const rnd = (a, b) => a + Math.random() * (b - a);
const seed = Array.from({ length: N }, () => ({ a: rnd(0, TAU), r: rnd(1.75, 2.75), h: rnd(-.32, .32), v: rnd(.16, .3), s: rnd(.075, .15), x: rnd(phone() ? -.6 : -.08, .6), y: rnd(0, 1), z: rnd(-4, 1.6), f: rnd(.03, .07),
  ax: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), w: rnd(.3, 1.1), late: rnd(0, .5) }));
const dummy = new THREE.Object3D(), ringTilt = new THREE.Euler(.36, 0, .42), away = new THREE.Vector2();

/* ---------- scroll choreography ---------- */
// x,y: position in viewport fractions; s: scale; rx/ry/rz: radians; la: where the key light stands
// k: open wedge 0..1; c: coffee 0..1; e: cork gap; g: table shadow; st: steam; orb/fall: beans
const D = mug.dir;
const rest = { x: .5, y: .5, s: 1, rx: .2, ry: 0, rz: 0, la: 0, k: 0, c: 1, e: 0, g: 0, st: 0, orb: 0, fall: 0 };
// every scene is a list of [progress, pose]; a pose inherits the one before it. m: phone overrides for the whole scene
const S = {
  hero: { m: { x: .5, y: .76, s: .78 }, a: [
    [0, { x: .70, y: .55, s: 1.05, rx: .55, ry: -.2, rz: -.12, st: .8 }],
    [1, { x: .60, y: .5, s: 1.0, rx: .3, ry: .65, rz: 0, st: 0, la: .6 }]] },
  intro: { m: { x: .5, y: .5, s: .72 }, a: [
    [0, { x: .56, y: .45, s: .85, rx: .18, ry: 1.8, la: .8, orb: 1 }],
    [.75, { ry: 3.05, la: -.1 }],
    [1, { x: .58, ry: 3.45, rx: .08, orb: .5 }]] },
  base: { m: { x: .52, y: .46, s: .56 }, a: [
    [0, { x: .67, y: .5, s: .95, rx: -.55, ry: 5.1, rz: .2, c: 0, e: 1.15, la: -.3, orb: 0 }],
    [.6, { s: 1.0, ry: 6, e: 0, rx: -.85 }],
    [1, { s: 1.05, rx: -1.0, ry: TAU + .15, la: .1 }]] },
  corte: { m: { x: .47, y: .51, s: .74 }, a: [
    [0, { x: .68, y: .52, s: 1.2, rx: .3, ry: TAU + .35, rz: 0, c: 0, g: 1, la: -.2 }],
    [.5, { k: 1, ry: TAU + .9, s: 1.3 }],
    [.9, { c: 1 }],
    [1, {}]] },
  preco: { m: { x: .64, y: .47, s: .5 }, a: [[0, { x: .71, y: .5, s: .8, rx: .3, ry: 2 * TAU + .2, rz: -.05, g: .8 }]] },
  fim: { m: { x: .5, y: .56, s: .43 }, a: [[0, { x: .72, y: .33, s: .82, rx: .28, ry: 3 * TAU - .2, rz: -.06, st: 1, fall: 1, la: .4 }]] },
};
let anchors = [], tops = {}, phonePlans = 0, fit = 1, shelf = { y: .5, s: .8 };
function measure() {
  const vh = innerHeight; anchors = []; tops = {};
  // the mug is sized by the window's height; in a window less wide than a laptop's it shrinks to leave the text its column
  fit = phone() ? 1 : clamp(innerWidth / vh / 1.6, .5, 1);
  const max = document.documentElement.scrollHeight - vh;
  // pricing on wide screens: the mugs take the free height between each plan's text and its price
  const box = $('#preco'), from = Math.max(...$$('.plan-for').map(e => e.offsetTop + e.offsetHeight)), to = Math.min(...$$('.plan-foot').map(e => e.offsetTop));
  shelf = { y: ((from + to) / 2 - box.offsetTop - box.offsetHeight / 2) / vh + .5, s: Math.min((to - from) / vh * viewH / 3, viewH * innerWidth / vh * 5 / 12 / 5.5, .95) }; // 5.5: width of the pair, handle and side air included
  $$('[data-scene]').forEach(el => {
    const id = el.dataset.scene, d = S[id], top = el.offsetTop, run = Math.max(el.offsetHeight - vh, 0);
    tops[id] = { top, run, mid: top + el.offsetHeight / 2 - vh / 2 };
    let p = { ...rest };
    d.a.forEach(([t, st]) => {
      p = { ...p, ...st };
      const at = { ...p, ...(phone() ? d.m : 0) }; at.ry *= D; at.s *= fit;
      if (id === 'preco' && phone()) {
        // stacked plans on a phone: the mug sits between name and price, and the pair arrives with "Duas"
        for (const [sel, turn] of [['.plan-one', 0], ['.plan-two', .1 * D]]) {
          const q = $(sel), y = q.offsetTop + q.offsetHeight / 2 - vh / 2;
          // near the middle of the screen the mug rides with the plan, so it never stops over the price
          const a = $('.plan-for', q), up = a.offsetTop + a.offsetHeight, down = $('.plan-foot', q).offsetTop; // the free height between text and price
          for (const o of [-.2, -.15, .15, .2]) anchors.push({ y: y + o * vh, st: { ...at, x: turn ? .5 : at.x, y: ((up + down) / 2 - y) / vh - o, s: Math.min(at.s, (down - up) / vh * viewH / 3), ry: at.ry + turn } });
          if (turn) phonePlans = y;
        }
      } else if (id === 'preco') anchors.push({ y: tops[id].mid, st: { ...at, ...shelf } });
      // the footer ends the page, so its pose lands when the page can scroll no further
      else if (id === 'fim') {
        anchors.push({ y: Math.min(top, max), st: at });
        if (top < max) anchors.push({ y: max, st: { ...at, y: at.y - (max - top) / vh } });
      }
      else anchors.push({ y: top + run * t, st: at });
    });
  });
  anchors.sort((p, q) => p.y - q.y); curve();
  tops.max = max;
  renderer.setSize(innerWidth, vh, false);
  camera.aspect = innerWidth / vh; camera.updateProjectionMatrix();
}
const smooth = t => t * t * (3 - 2 * t);
// one curve through every pose (monotone cubic): the mug passes a pose without braking on it, and never overshoots a value
function curve() {
  const n = anchors.length, h = anchors.map((p, i) => i < n - 1 ? Math.max(anchors[i + 1].y - p.y, 1) : 1);
  anchors.forEach((p, i) => {
    p.m = {};
    for (const k in p.st) {
      const a = i && (p.st[k] - anchors[i - 1].st[k]) / h[i - 1], b = i < n - 1 && (anchors[i + 1].st[k] - p.st[k]) / h[i];
      const u = 2 * h[i] + (h[i - 1] || 0), v = h[i] + 2 * (h[i - 1] || 0);
      p.m[k] = a * b > 0 ? (u + v) / (u / a + v / b) : 0;
    }
  });
}
function target(y) {
  const i = anchors.findIndex(a => y <= a.y);
  if (i < 1) return anchors[i ? anchors.length - 1 : 0].st;
  const p = anchors[i - 1], q = anchors[i], h = Math.max(q.y - p.y, 1), t = (y - p.y) / h, t2 = t * t, t3 = t2 * t, o = {};
  for (const k in p.st) o[k] = (2 * t3 - 3 * t2 + 1) * p.st[k] + (t3 - 2 * t2 + t) * h * p.m[k] + (3 * t2 - 2 * t3) * q.st[k] + (t3 - t2) * h * q.m[k];
  return o;
}
addEventListener('resize', measure); addEventListener('load', measure); document.fonts.ready.then(measure);
measure();

/* ---------- hand: the light follows the pointer, and the mug can be grabbed and spun ---------- */
const ptr = { x: 0, y: 0, tx: 0, ty: 0 }, spin = { off: 0, v: 0, on: false, px: 0 };
const at = new THREE.Vector3();
const overMug = e => {
  at.copy(mug.group.position).project(camera);
  const r = cur.s * 1.35 / viewH * innerHeight;
  return Math.hypot(e.clientX - (at.x + 1) / 2 * innerWidth, e.clientY - (1 - at.y) / 2 * innerHeight) < r && !e.target.closest('a, button, .bar');
};
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { ptr.tx = e.clientX / innerWidth - .5; ptr.ty = e.clientY / innerHeight - .5; }
  if (spin.on) { const d = (e.clientX - spin.px) / innerWidth * (phone() ? 7 : 9); spin.px = e.clientX; spin.off += d; spin.v = lerp(spin.v, d * 60, .4); }
  else if (e.pointerType === 'mouse') document.documentElement.classList.toggle('grab', overMug(e));
});
addEventListener('pointerdown', e => {
  if (!overMug(e)) return;
  spin.on = true; spin.px = e.clientX; spin.v = 0; document.documentElement.classList.add('grabbing');
});
const drop = () => { spin.on = false; document.documentElement.classList.remove('grabbing'); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

const near = { one: 0, two: 0, tone: 0, ttwo: 0 }; // the mugs of the plan under the pointer lean in
for (const k of ['one', 'two']) for (const [ev, v] of [['pointerenter', 1], ['pointerleave', 0], ['focusin', 1], ['focusout', 0]])
  $('.plan-' + k).addEventListener(ev, () => { near['t' + k] = v; });

/* ---------- frame ---------- */
const hero = $('.hero'), mark = $('.foot-mark');
const start = target(scrollY), cur = { ...start, s: start.s * .55, y: start.y - .22, ry: start.ry - 2.6 * D };
let last = performance.now(), prevY = scrollY, vel = 0, boot = 0, pair = 0, kick = 0, kickV = 0, wasGap = 0, prevRy = cur.ry;
const slosh = { x: 0, z: 0, vx: 0, vz: 0 };

function page(y, vh) {
  // hero: the slanted white shape grows until it is the ground of the next chapter
  const h = clamp((y - tops.hero.top) / (tops.hero.run || 1), 0, 1);
  hero.style.setProperty('--p', h.toFixed(4)); hero.classList.toggle('gone', h > .5);
  for (const o of inked) {
    const s = tops[o.chapter.dataset.scene];
    // leaving: the words fade before they can cross the dark mug
    o.grid.style.opacity = (1 - clamp((y - s.top - s.run) / (vh * .3), 0, 1)).toFixed(3);
    const n = Math.round(clamp((y - s.top + vh * .45) / (vh * .45 + s.run * .45), 0, 1) * o.words.length);
    if (n !== o.n) { o.words.forEach((w, i) => w.classList.toggle('on', i < n)); o.n = n; }
  }
  mark.style.setProperty('--p', clamp((y - (tops.max - vh * .55)) / (vh * .5), 0, 1).toFixed(4));
}

function frame(now) {
  const gap = now - last, dt = Math.min(gap / 1000, .05); last = now;
  lenis.raf(now);
  // the glide's own position keeps fractions of a pixel; scrollY is rounded and makes slow moves shiver
  const y = lenis.animatedScroll, vh = innerHeight, t = target(y), f = 1 - Math.exp(-dt * 6.5);
  for (const k in t) cur[k] += (t[k] - cur[k]) * f;
  page(y, vh);

  vel += (clamp((y - prevY) / Math.max(dt, .008) / vh, -4, 4) - vel) * (1 - Math.exp(-dt * 8)); prevY = y;
  ptr.x += (ptr.tx - ptr.x) * f; ptr.y += (ptr.ty - ptr.y) * f;
  boot = Math.min(boot + dt / 1.6, 1); const lit = smooth(boot);

  // thrown spin runs down, then the mug settles back to the pose the page asks for
  if (!spin.on) {
    spin.off += spin.v * dt; spin.v *= Math.exp(-dt * 2.2);
    const home = Math.round(spin.off / TAU) * TAU;
    if (Math.abs(spin.v) < 1.2) spin.off += (home - spin.off) * (1 - Math.exp(-dt * 2.4));
  }
  // the cork closing on the ceramic knocks the mug, once, and the spring absorbs it
  if (wasGap > .05 && cur.e <= .05) kickV = 1.5;
  kickV += (-kick * 260 - kickV * 13) * dt; kick += kickV * dt;
  wasGap = cur.e;

  const viewW = viewH * camera.aspect;
  const bob = Math.sin(now / 900) * .04 * (1 - cur.g);
  const off = (y - tops.preco.mid) / vh;
  pair += ((phone() && Math.abs(y - phonePlans) < vh * .38) - pair) * f;
  near.one += (near.tone * (Math.abs(off) < .6) - near.one) * f; near.two += (near.ttwo - near.two) * f;

  const g = mug.group;
  g.position.set((cur.x - .5) * viewW - pair * .465, (.5 - cur.y) * viewH + bob + kick * .5, 0);
  g.scale.setScalar(cur.s * (1 + near.one * .08));
  g.rotation.set(cur.rx + ptr.y * .22 + vel * .035, cur.ry + spin.off + ptr.x * .4, cur.rz - vel * .02 * D);

  // coffee answers the mug's own movement
  const turn = clamp((g.rotation.y - prevRy) / Math.max(dt, .008), -9, 9); prevRy = g.rotation.y;
  slosh.vx += (-slosh.x * 90 - slosh.vx * 3.4 + vel * 2.4) * dt; slosh.vz += (-slosh.z * 90 - slosh.vz * 3.4 + turn * 1.3) * dt;
  slosh.x = clamp(slosh.x + slosh.vx * dt, -.09, .09); slosh.z = clamp(slosh.z + slosh.vz * dt, -.09, .09);
  mug.pose(clamp(cur.k, 0, 1), clamp(cur.c, 0, 1), Math.max(cur.e, 0) - kick * .25, slosh.x, slosh.z);

  twins.forEach((m, i) => {
    if (phone()) {
      // one mug on screen: its twin steps out from behind it when "Duas" arrives
      m.visible = !i && pair > .02; if (!m.visible) return;
      m.position.set(g.position.x + pair * 1.66 * cur.s, g.position.y + .1 * pair, -.9);
      m.scale.setScalar(cur.s * smooth(clamp(pair, 0, 1))); m.rotation.set(g.rotation.x, g.rotation.y + (1 - pair) * 2.4 + .3, g.rotation.z);
    } else {
      // wide screens: the pair belongs to the "Duas" field and scrolls with it
      m.visible = Math.abs(off) < 1.2; if (!m.visible) return;
      const side = i ? 1 : -1, size = shelf.s * (1 + near.two * .08);
      m.position.set(-.265 * viewW + side * 1.02 * size, (off + .5 - shelf.y) * viewH + side * .05 + Math.sin(now / 900 + i) * .025, i ? -.6 : 0);
      m.scale.setScalar(size); m.rotation.set(.3 + ptr.y * .22, (.12 - side * .1) + off * side * 1.8 + ptr.x * .4, side * .05);
    }
  });

  table.visible = cur.g > .02;
  table.position.copy(g.position); table.rotation.set(g.rotation.x, 0, g.rotation.z); table.scale.copy(g.scale);
  ground.position.set(.16, -mug.height / 2 - .01, -.1); ground.material.opacity = cur.g * (1 - pair * .5) * smooth(clamp((g.rotation.x - .08) / .2, 0, 1));

  steam.visible = cur.st > .02;
  if (steam.visible) {
    const u = steam.material.uniforms; u.t.value = now / 1000; u.o.value = cur.st * lit * .75; u.lean.value = clamp(ptr.x * .3 - vel * .05, -.3, .3);
    steam.position.set(0, mug.height * .36, 0).applyEuler(g.rotation).multiplyScalar(cur.s).add(g.position);
    steam.position.y += 1.5 * cur.s; steam.scale.setScalar(cur.s);
  }

  const ob = clamp(cur.orb, 0, 1), fa = clamp(cur.fall, 0, 1), time = now / 1000;
  beans.visible = ob > .01 || fa > .01;
  if (beans.visible) {
    for (let i = 0; i < N; i++) {
      const b = seed[i]; let k;
      if (ob > fa) {
        k = smooth(clamp((ob - b.late) / .5, 0, 1));
        const a = b.a + time * b.v + y / vh * 1.1, r = b.r * lerp(1.5, 1, k) * (phone() ? .82 : 1);
        dummy.position.set(Math.cos(a) * r, b.h, Math.sin(a) * r).applyEuler(ringTilt).multiplyScalar(cur.s).add(g.position);
      } else {
        k = smooth(clamp((fa - b.late) / .5, 0, 1));
        const far = 1 - b.z / 12, fy = ((b.y - time * b.f - y / vh * .22) % 1 + 1) % 1;
        dummy.position.set(b.x * viewW * far, (fy - .5) * viewH * 1.25 * far, b.z);
        // beans make way for the pointer
        away.set(dummy.position.x - ptr.x * viewW * far, dummy.position.y + ptr.y * viewH * far);
        const d = away.length() || 1, push = Math.exp(-d * d * .9) * 1.1 * (ptr.tx || ptr.ty ? 1 : 0);
        dummy.position.x += away.x / d * push; dummy.position.y += away.y / d * push;
      }
      dummy.quaternion.setFromAxisAngle(b.ax, b.a + time * b.w + y / vh * 1.6);
      dummy.scale.setScalar(b.s * k * (ob > fa ? cur.s : 1.15)); dummy.updateMatrix(); beans.setMatrixAt(i, dummy.matrix);
    }
    beans.instanceMatrix.needsUpdate = true;
  }

  // the key light walks around the mug with the page and leans toward the pointer
  const la = cur.la + ptr.x * .8;
  key.position.set(g.position.x - 4 * Math.cos(la) + 6 * Math.sin(la), 6 - ptr.y * 3, 6 * Math.cos(la) + 4 * Math.sin(la));
  key.target.position.copy(g.position); rim.position.set(5, 1, -4);
  key.intensity = 2.4 * lit; rim.intensity = 1.4 * (.35 + .65 * lit); scene.environmentIntensity = mug.envIntensity * (.12 + .88 * lit);

  // a computer that cannot keep up gets fewer pixels instead of fewer frames
  if (gap > 20 && gap < 80) slow++; else if (slow) slow--;
  if (slow > 45 && ratio > .75) { renderer.setPixelRatio(ratio = Math.max(ratio * .8, .75)); slow = 0; }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
