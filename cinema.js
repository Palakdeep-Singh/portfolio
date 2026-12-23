import * as THREE from "./vendor/three.module.min.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const Q = new URLSearchParams(location.search);
const STATIC = Q.has("static");
let FORCE_P = Q.has("p") ? Math.max(0, Math.min(1, +Q.get("p"))) : null;
if (STATIC) document.documentElement.classList.add("static");
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (a, b, c, d, x) => sstep(a, b, x) * (1 - sstep(c, d, x));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = innerWidth < 760;

/* =====================================================================
   STORY (HTML overlay built from content.json)
   ===================================================================== */
const c = await (await fetch("content.json")).json();
const sec = (id) => c.sections.find((s) => s.id === id && s.enabled !== false);
const pad = (n) => String(n).padStart(2, "0");
const chips = (a) => (a || []).length ? `<div class="chips">${a.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : "";

function heroAct() {
  const stats = (c.heroStats || []).map((s) => `<div><b data-count="${esc(s.value)}">${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("");
  return `<section class="act" id="top" data-act="ACT I · TRANSMISSION">
    <div class="panel">
      <p class="tag rv">Incoming transmission</p>
      <h1 class="name rv" data-t="${esc(c.name)}">${esc(c.name)}</h1>
      <p class="sub rv"><span id="typed"></span><i class="caret"></i></p>
      <p class="lead rv">${esc(c.tagline)}</p>
      <div class="cta rv"><a class="btn solid" href="#dossier">Begin descent ↓</a><button class="btn" id="heroComms" type="button">Open comms</button></div>
      <div class="herostats rv">${stats}</div>
    </div></section>`;
}

function dossierAct() {
  const s = sec("about"); if (!s) return "";
  const facts = (s.facts || []).map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join("");
  return `<section class="act" id="dossier" data-act="ACT II · THE SUBJECT"><div class="dossier">
    <div><p class="tag rv">Subject file</p><h2 class="title rv">The <span>subject</span></h2>
    ${(s.paragraphs || []).map((p) => `<p class="rv">${esc(p)}</p>`).join("")}</div>
    <dl class="readout rv"><h4>FILE // ${esc(c.name.toUpperCase())}</h4>${facts}</dl></div></section>`;
}

function opsAct() {
  const s = sec("projects"); if (!s) return "";
  const cards = s.items.map((p, i) => `<article class="card rv ${i === 0 ? "feature" : ""}">
    <div><p class="op">OP-${pad(i + 1)}${i === 0 ? " · FEATURED" : ""}</p><h3>${esc(p.title)}</h3><p class="kind">${esc(p.kind || "")}</p>
    <p>${esc(p.desc)}</p>${chips(p.tags)}
    ${p.link ? `<a class="go" href="${esc(p.link)}" target="_blank" rel="noopener">View code ↗</a>` : p.note ? `<span class="go muted">${esc(p.note)}</span>` : ""}</div>
    <div>${(p.stats || []).length ? `<div class="cstat">${p.stats.map((m) => `<div><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join("")}</div>` : ""}
    ${(p.points || []).length ? `<ul style="margin-top:14px">${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>
  </article>`).join("");
  return `<section class="act" id="operations" data-act="ACT III · OPERATIONS"><div class="panel wide">
    <p class="tag rv">Operations</p><h2 class="title rv">What I <span>built</span></h2><div class="cards">${cards}</div></div></section>`;
}

function rows(items, mode) {
  return items.map((a) => {
    const d = a.details || {};
    const when = a.meta || a.when || "";
    const head = a.title;
    const res = d.result || a.detail || a.text || "";
    const sum = (d.summary || []).slice(0, 1).map((p) => `<p>${esc(p)}</p>`).join("") || (a.text ? `<p>${esc(a.text)}</p>` : "");
    const stats = (d.stats || a.stats || []);
    const pts = a.points || (d.journey || []).slice(0, 4).map((j) => `${j.when}: ${j.text}`);
    return `<details class="row rv"><summary><span class="when">${esc(when)}</span><span><h4>${esc(head)}</h4><span class="res">${esc(res)}</span></span><span class="plus">+</span></summary>
      <div class="body">${sum}${stats.length ? `<div class="stats">${stats.map((m) => `<div><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join("")}</div>` : ""}
      ${pts && pts.length ? `<ul>${pts.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${chips(d.tags || a.tags)}</div></details>`;
  }).join("");
}

function incursionAct() {
  const s = sec("achievements"); if (!s) return "";
  return `<section class="act right" id="engagements" data-act="ACT IV · INCURSION"><div class="panel wide">
    <p class="tag rv">Under fire</p><h2 class="title rv">Held the <span>line</span></h2>
    <p class="lead rv" style="margin-bottom:30px">Hackathons and competitions, the engagements that tested the work. Tap any entry for the debrief.</p>
    <div class="log-list">${rows(s.items, "ach")}</div></div></section>`;
}

function flightAct() {
  const s = sec("roadmap"); if (!s) return "";
  return `<section class="act" id="flight" data-act="ACT V · FLIGHT LOG"><div class="panel wide">
    <p class="tag rv">Flight log</p><h2 class="title rv">The <span>route</span></h2>
    <div class="log-list">${rows(s.items, "road")}</div></div></section>`;
}

function systemsAct() {
  const sk = sec("skills"), nums = sec("numbers");
  const groups = sk ? sk.groups.map((g) => `<div class="sys rv"><h5>${esc(g.group)}</h5>${chips(g.items)}</div>`).join("") : "";
  const big = nums ? (c.heroStats || []).map((s) => `<div class="rv"><b data-count="${esc(s.value)}">${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("") : "";
  return `<section class="act" id="systems" data-act="ACT VI · SYSTEMS"><div class="panel wide">
    <p class="tag rv">Systems online</p><h2 class="title rv">The <span>toolkit</span></h2>
    <div class="systems">${groups}</div><div class="bignums">${big}</div></div></section>`;
}

function contactAct() {
  const links = c.links.map((l) => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("");
  const mail = `mailto:${esc(c.email)}?subject=${encodeURIComponent("Resume request")}`;
  return `<section class="act center" id="contact" data-act="FINAL · OPEN CHANNEL"><div class="panel">
    <p class="tag rv">Open channel</p><h2 class="title rv">Let's <span>talk</span></h2>
    <p class="lead rv">${esc(c.availability || "")}</p>
    <a class="email rv" href="mailto:${esc(c.email)}">${esc(c.email)}</a>
    <div class="cta rv"><a class="btn solid" href="${mail}">Request resume</a>${links}<button class="btn" id="finalComms" type="button">Ask the assistant</button></div>
    <p class="foot rv">END OF TRANSMISSION · <a href="/">CLASSIC PORTFOLIO</a></p></div></section>`;
}

$("story").innerHTML = [heroAct(), dossierAct(), opsAct(), incursionAct(), flightAct(), systemsAct(), contactAct()].join("");
$("brandName").textContent = c.name.toUpperCase();
$("introName").textContent = c.name.toUpperCase();
document.title = `${c.name} | Cinematic Portfolio`;

/* typewriter */
const phrases = [c.role, c.badge, "Top 5 · India Innovates 2026", "Open to internships"].filter(Boolean);
(function type() {
  const el = $("typed"); if (!el) return;
  if (STATIC) { el.textContent = phrases[0]; return; }
  let i = 0, j = 0, del = false;
  const tick = () => {
    const w = phrases[i];
    el.textContent = w.slice(0, j);
    if (!del && j === w.length) { del = true; return setTimeout(tick, 1900); }
    if (del && j === 0) { del = false; i = (i + 1) % phrases.length; return setTimeout(tick, 350); }
    j += del ? -1 : 1; setTimeout(tick, del ? 22 : 52);
  };
  tick();
})();

/* reveal + act tracking + count-up */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll(".rv").forEach((el, i) => { if (STATIC) el.classList.add("in"); else io.observe(el); });
const actEls = [...document.querySelectorAll(".act")];
const actIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $("tAct").textContent = e.target.dataset.act; }), { rootMargin: "-45% 0px -45% 0px" });
actEls.forEach((el) => actIO.observe(el));
const cnt = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return; cnt.unobserve(e.target);
  const el = e.target, to = +el.dataset.count; if (!isFinite(to) || STATIC) return;
  const t0 = performance.now(); const step = (t) => { const p = clamp((t - t0) / 1600); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => cnt.observe(el));

/* test hook: ?y=PX previews the story at a scroll offset without real scrolling (used for screenshots) */
let FORCE_Y = null;
if (Q.has("y")) { FORCE_Y = +Q.get("y"); $("story").style.transform = `translateY(${-FORCE_Y}px)`; }

/* scroll position -> film progress. Anchors tie each act to a moment in the 3D story,
   so the incursion peaks while the "Held the line" section is on screen. */
let anchors = [[0, 0], [1, 1]];
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
function computeAnchors() {
  const ids = ["top", "dossier", "operations", "engagements", "flight", "systems", "contact"];
  const ps = [0, .1, .25, .55, .84, .93, .985];
  const base = $("story").offsetTop, a = [];
  ids.forEach((id, i) => { const el = $(id); if (el) a.push([Math.max(0, el.offsetTop + base - (i ? innerHeight * .35 : 0)), ps[i]]); });
  a.push([maxScroll(), 1]);
  for (let i = 1; i < a.length; i++) if (a[i][0] <= a[i - 1][0]) a[i][0] = a[i - 1][0] + 1;
  anchors = a;
}
const mapP = (y) => {
  if (y <= anchors[0][0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    const [y0, p0] = anchors[i], [y1, p1] = anchors[i + 1];
    if (y <= y1) return p0 + (p1 - p0) * ((y - y0) / (y1 - y0));
  }
  return 1;
};
computeAnchors(); addEventListener("resize", computeAnchors); addEventListener("load", computeAnchors);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(computeAnchors);
setTimeout(computeAnchors, 800);
setTimeout(() => $("intro").classList.add("gone"), STATIC || FORCE_P !== null ? 50 : 2600);

/* =====================================================================
   COMMS (assistant)
   ===================================================================== */
{
  const box = $("comms"), log = $("log"), input = $("commsInput"), hist = [];
  const open = () => { box.hidden = false; input.focus(); }, close = () => { box.hidden = true; };
  ["commsBtn", "heroComms", "finalComms"].forEach((id) => $(id) && $(id).addEventListener("click", open));
  $("commsClose").addEventListener("click", close);
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  const add = (t, who) => { const d = document.createElement("div"); d.className = `msg ${who}`; d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
  add(`Channel open. I'm ${c.name.split(" ")[0]}'s assistant. Ask about projects, hackathons, skills or availability.`, "bot");
  const qs = ["Strongest skills?", "Tell me about the projects", "Which hackathons?", "Available to join?"];
  $("quick").innerHTML = qs.map((q) => `<button type="button">${esc(q)}</button>`).join("");
  $("quick").addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") send(e.target.textContent); });
  async function send(q) {
    q = q.trim(); if (!q) return; input.value = ""; add(q, "me");
    const w = add("Receiving…", "bot");
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q, history: hist.slice(-6) }) });
      const d = await r.json(); w.textContent = d.reply || "Signal lost. Try again.";
      hist.push({ role: "user", content: q }, { role: "assistant", content: w.textContent });
    } catch { w.textContent = "Signal lost. Try again."; }
    log.scrollTop = log.scrollHeight;
  }
  $("commsForm").addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });
}

/* =====================================================================
   3D SCENE
   ===================================================================== */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $("gl"), antialias: !small, powerPreference: "high-performance" });
} catch (e) { renderer = null; }
if (!renderer) { document.body.classList.add("nogl"); console.warn("WebGL unavailable"); }
else initScene();

function initScene() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.6));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000004);
  const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 2000);

  const SUN = new THREE.Vector3(1, 0.32, 0.55).normalize();
  const R = 10;

  /* helpers */
  const glow = (inner, mid = null) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, inner); if (mid) gr.addColorStop(.35, mid); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv);
  };
  const sprite = (tex, color, size, op = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: op }));
    s.scale.set(size, size, 1); return s;
  };
  const texWhite = glow("rgba(255,255,255,1)", "rgba(255,255,255,.35)");

  /* stars */
  {
    const n = small ? 1800 : 4200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 600 + Math.random() * 500, th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1);
      pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)], i * 3);
      const k = .55 + Math.random() * .45, tint = Math.random();
      col.set(tint < .15 ? [k, k * .8, k * .7] : tint < .4 ? [k * .75, k * .85, k] : [k, k, k], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: .95 })));
  }
  /* nebula glows */
  const nebula = [
    [-380, 120, -700, "rgba(40,90,200,.9)", 1100, .22], [420, -90, -800, "rgba(20,140,160,.8)", 900, .16], [60, 260, -900, "rgba(120,60,200,.7)", 1000, .12],
  ].map(([x, y, z, c0, s, o]) => { const sp = sprite(glow(c0), 0xffffff, s, o); sp.position.set(x, y, z); scene.add(sp); return sp; });
  const redNeb = sprite(glow("rgba(255,30,40,.9)"), 0xffffff, 1300, 0); redNeb.position.set(0, -40, -600); scene.add(redNeb);

  /* sun */
  const sunSprite = sprite(glow("rgba(255,244,220,1)", "rgba(255,190,120,.45)"), 0xffffff, 520, .9);
  sunSprite.position.copy(SUN).multiplyScalar(700); scene.add(sunSprite);
  const sunLight = new THREE.DirectionalLight(0xfff0dd, 3.4); sunLight.position.copy(SUN).multiplyScalar(100); scene.add(sunLight);
  scene.add(new THREE.AmbientLight(0x1a2438, 0.7));
  const hotLight = new THREE.PointLight(0xff3040, 0, 120, 1.6); scene.add(hotLight);

  /* planet */
  const noiseGLSL = `
    float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }`;
  const planetU = { uSun: { value: SUN }, uTime: { value: 0 }, uThreat: { value: 0 } };
  const planet = new THREE.Mesh(new THREE.SphereGeometry(R, small ? 64 : 112, small ? 64 : 112), new THREE.ShaderMaterial({
    uniforms: planetU,
    vertexShader: `varying vec3 vPos; varying vec3 vNw; varying vec3 vW;
      void main(){ vPos=position; vNw=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uTime; uniform float uThreat; varying vec3 vPos; varying vec3 vNw; varying vec3 vW;
      ${noiseGLSL}
      void main(){
        vec3 p=normalize(vPos); float h=fbm(p*2.2);
        float land=smoothstep(.535,.565,h);
        vec3 ocean=mix(vec3(.004,.028,.085),vec3(.014,.11,.22),smoothstep(.28,.5,h));
        float lat=abs(p.y);
        vec3 landc=mix(vec3(.045,.11,.04),vec3(.26,.21,.12),smoothstep(.56,.70,h)); landc=mix(landc,vec3(.34,.32,.29),smoothstep(.68,.8,h));
        landc=mix(landc,vec3(.82,.86,.9),smoothstep(.84,.96,lat+(h-.5)*.3));
        vec3 base=mix(ocean,landc,land);
        vec3 n=normalize(vNw); vec3 L=normalize(uSun);
        float d=dot(n,L); float day=smoothstep(-.06,.32,d);
        vec3 col=base*(.03+day*1.05);
        vec3 V=normalize(cameraPosition-vW); vec3 Hh=normalize(L+V);
        col+=(1.-land)*pow(max(dot(n,Hh),0.),70.)*.55*day;
        float city=smoothstep(.60,.78,fbm(p*15.+3.))*land*(1.-smoothstep(-.02,.2,d));
        col+=vec3(1.,.70,.32)*city*.95*(1.-uThreat*.75);
        float tw=exp(-pow((d)*5.,2.))*.35; col+=vec3(.9,.35,.15)*tw*(1.-land*.3)*.35;
        float cr=smoothstep(.60,.66,fbm(p*6.5+vec3(uTime*.015)));
        float cr2=smoothstep(.70,.74,fbm(p*14.+7.));
        col+=vec3(1.,.14,.04)*(cr*1.5+cr2*1.2)*uThreat*(.55+.45*(1.-day));
        col*=1.-uThreat*.28;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(planet);
  const cloudU = { uSun: { value: SUN }, uTime: { value: 0 }, uThreat: { value: 0 } };
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 64, 64), new THREE.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vPos; varying vec3 vNw; void main(){ vPos=position; vNw=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uSun; uniform float uTime; uniform float uThreat; varying vec3 vPos; varying vec3 vNw; ${noiseGLSL}
      void main(){ vec3 p=normalize(vPos); float c=fbm(p*3.4+vec3(uTime*.012,0.,uTime*.006)); c=smoothstep(.56,.84,c);
        float d=smoothstep(-.08,.35,dot(normalize(vNw),normalize(uSun)));
        vec3 col=mix(vec3(.92),vec3(.16,.045,.04),uThreat*.92)*(.03+d);
        gl_FragColor=vec4(col,c*.62*(.3+.7*d));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(clouds);
  const atmoU = { uThreat: { value: 0 } };
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.085, 64, 64), new THREE.ShaderMaterial({
    uniforms: atmoU, transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uThreat; varying vec3 vN; void main(){ float i=pow(max(.70-dot(vN,vec3(0.,0.,1.)),0.),3.2);
      vec3 c=mix(vec3(.22,.5,1.),vec3(1.,.12,.08),uThreat); gl_FragColor=vec4(c*i*1.35,1.); }`,
  }));
  scene.add(atmo);

  /* moon */
  const moonTex = (() => {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const g = cv.getContext("2d");
    g.fillStyle = "#8a8d93"; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) { const v = 90 + Math.random() * 90; g.fillStyle = `rgba(${v},${v},${v + 4},.12)`; g.fillRect(Math.random() * 512, Math.random() * 256, Math.random() * 20 + 2, Math.random() * 14 + 2); }
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512, y = Math.random() * 256, r = Math.random() * 14 + 3;
      const gr = g.createRadialGradient(x, y, r * .2, x, y, r); gr.addColorStop(0, "rgba(40,40,46,.55)"); gr.addColorStop(.8, "rgba(40,40,46,.25)"); gr.addColorStop(1, "rgba(220,220,225,.35)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.7, 64, 64), new THREE.MeshStandardMaterial({ map: moonTex, roughness: 1, metalness: 0, bumpMap: moonTex, bumpScale: 2.2 }));
  scene.add(moon);

  /* fleet */
  const shipMat = new THREE.MeshStandardMaterial({ color: 0x15171d, metalness: .85, roughness: .32, emissive: 0x250306, emissiveIntensity: .8 });
  const trailTex = (() => {
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,90,40,0)"); gr.addColorStop(1, "rgba(255,170,110,1)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = "destination-in";
    const hz = g.createLinearGradient(0, 0, 64, 0); hz.addColorStop(0, "rgba(0,0,0,0)"); hz.addColorStop(.5, "rgba(0,0,0,1)"); hz.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = hz; g.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(cv);
  })();
  const redGlow = glow("rgba(255,80,50,1)", "rgba(255,40,30,.4)");
  const ships = [];
  const NS = small ? 9 : 16;
  const shipGeo = (() => {
    const body = new THREE.ConeGeometry(.42, 3.6, 4); body.rotateX(Math.PI / 2);
    const wing = new THREE.BoxGeometry(3, .07, 1); wing.translate(0, 0, -.7);
    const fin = new THREE.BoxGeometry(.07, .7, .9); fin.translate(0, .3, -1.1);
    return [body, wing, fin];
  })();
  for (let i = 0; i < NS; i++) {
    const g = new THREE.Group();
    shipGeo.forEach((geo) => g.add(new THREE.Mesh(geo, shipMat)));
    const eng = sprite(redGlow, 0xffffff, 2.4, .95); eng.position.z = -1.9; g.add(eng);
    [-1.5, 1.5].forEach((x) => { const l = sprite(redGlow, 0xffffff, .55, 1); l.position.set(x, 0, -.9); g.add(l); });
    const tg = new THREE.PlaneGeometry(.55, 22); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -11 - 1.8);
    const tr = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: .8 }));
    g.add(tr);
    const sc = .7 + Math.random() * .7; g.scale.setScalar(sc);
    const a = Math.random() * 6.283;
    const start = new THREE.Vector3(70 + Math.random() * 60, -30 + Math.random() * 70, -150 - Math.random() * 90);
    const dir = new THREE.Vector3(.25 + Math.random() * .85, -.35 + Math.random() * .9, -.25 + Math.random() * .85).normalize();
    const end = dir.clone().multiplyScalar(17 + Math.random() * 12);
    ships.push({ g, start, end, a, k: i / NS, wob: Math.random() * 6.283, trail: tr });
    scene.add(g);
  }

  /* mothership */
  const mother = new THREE.Group();
  {
    const hull = new THREE.Mesh(new THREE.SphereGeometry(8, 64, 32), shipMat); hull.scale.set(1, .2, 1); mother.add(hull);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(10.5, .55, 14, 96), shipMat); ring.rotation.x = Math.PI / 2; mother.add(ring);
    const spikeG = new THREE.ConeGeometry(.55, 4.6, 6); spikeG.translate(0, 2.3, 0);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.283, s = new THREE.Mesh(spikeG, shipMat);
      s.position.set(Math.cos(a) * 10.6, 0, Math.sin(a) * 10.6); s.rotation.z = -Math.cos(a) * 1.15; s.rotation.x = Math.sin(a) * 1.15; mother.add(s);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff2a38 })); core.position.y = -1.9; mother.add(core);
    const cg = sprite(redGlow, 0xffffff, 26, .95); cg.position.y = -1.9; mother.add(cg);
    const lg = new THREE.BufferGeometry(), lp = [];
    for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; lp.push(Math.cos(a) * 10.6, .1, Math.sin(a) * 10.6); }
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    mother.add(new THREE.Points(lg, new THREE.PointsMaterial({ color: 0xff3a3a, size: 3, sizeAttenuation: false })));
    mother.userData.core = core; mother.userData.cg = cg;
  }
  scene.add(mother);

  /* beam + impact */
  const beamU = { uI: { value: 0 }, uTime: { value: 0 } };
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 4.2, 1, 32, 1, true), new THREE.ShaderMaterial({
    uniforms: beamU, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uI; uniform float uTime; varying vec2 vUv;
      void main(){ float f=.55+.45*sin(vUv.y*60.-uTime*14.); float e=pow(1.-abs(vUv.x-.5)*0., 1.);
        float a=uI*(.35+.65*vUv.y)*(.6+.4*f); gl_FragColor=vec4(vec3(1.,.2,.14)*(1.4+vUv.y),a*.8); }`,
  }));
  beam.visible = false; scene.add(beam);
  const impactGlow = sprite(glow("rgba(255,170,120,1)", "rgba(255,50,30,.55)"), 0xffffff, 12, 0); scene.add(impactGlow);
  const shock = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 96), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(shock);

  /* camera path */
  const camCurve = new THREE.CatmullRomCurve3([
    [2, 3, 72], [-18, 6, 56], [-34, 8, 36], [-10, 15, 34], [26, 13, 38], [9, 5, 25], [2, -3, 34], [0, 0, 70],
  ].map((a) => new THREE.Vector3(...a)), false, "catmullrom", .5);
  const lookCurve = new THREE.CatmullRomCurve3([
    [-9, 0, 0], [-8, 0, 0], [-16, 1, 0], [4, 4, -2], [12, 6, -6], [5, 3, 0], [0, 0, 0], [0, 0, 0],
  ].map((a) => new THREE.Vector3(...a)), false, "catmullrom", .5);

  /* loop */
  const p0 = FORCE_P ?? clamp(mapP(FORCE_Y ?? scrollY));
  const state = { p: p0, sp: p0 };
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), look = new THREE.Vector3();
  let running = true; document.addEventListener("visibilitychange", () => { running = !document.hidden; });
  addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

  const levels = ["LOW", "ELEVATED", "SEVERE", "CRITICAL"];
  function frame() {
    requestAnimationFrame(frame); if (!running) return;
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    const target = FORCE_P ?? clamp(mapP(FORCE_Y ?? scrollY));
    state.p = target; state.sp += (target - state.sp) * (1 - Math.exp(-dt * (reduce ? 20 : 3.2)));
    const p = state.sp;
    const threat = sstep(.46, .68, p) * (1 - sstep(.8, 1, p) * .55);
    const hit = bump(.6, .66, .76, .82, p);
    const shake = bump(.63, .68, .72, .8, p) * (reduce ? 0 : 1);

    planetU.uTime.value = t; planetU.uThreat.value = threat; cloudU.uTime.value = t; cloudU.uThreat.value = threat; atmoU.uThreat.value = threat;
    planet.rotation.y = t * .018 + p * .5; clouds.rotation.y = planet.rotation.y * 1.12;

    /* moon */
    const ma = 3.3 + t * .02 + p * .25;
    moon.position.set(Math.cos(ma) * 34, 3 + Math.sin(ma * 1.3) * 3, Math.sin(ma) * 34 - 6); moon.rotation.y = t * .01;

    /* fleet */
    const out = sstep(.9, 1, p);
    ships.forEach((s, i) => {
      const a0 = .16 + s.k * .22, tt = sstep(a0, a0 + .34, p);
      s.g.position.lerpVectors(s.start, s.end, tt);
      s.g.position.x += Math.sin(t * .8 + s.wob) * .6 * tt; s.g.position.y += Math.cos(t * .6 + s.wob) * .5 * tt;
      if (out > 0) s.g.position.lerp(s.start, out);
      tmp.copy(s.end).sub(s.start).normalize().multiplyScalar(out > 0 ? -1 : 1);
      look.copy(s.g.position).add(tmp);
      s.g.lookAt(look);
      s.trail.material.opacity = .85 * (1 - tt * .55) * (out > 0 ? 1 : 1);
      s.trail.scale.z = 1 - tt * .45;
    });

    /* mothership */
    const arrive = sstep(.3, .62, p), leave = sstep(.88, 1, p);
    mother.position.set(120, 40, -220).lerp(tmp.set(24, 12, 2), arrive).lerp(tmp.set(130, 50, -260), leave);
    mother.rotation.y = t * .06; mother.rotation.z = Math.sin(t * .3) * .04;
    const msc = 1.15; mother.scale.setScalar(msc);
    mother.userData.cg.material.opacity = .6 + .4 * Math.sin(t * 3) * .5 + hit * .4;

    /* beam / impact */
    const bI = bump(.58, .64, .78, .84, p);
    beam.visible = bI > .01;
    const shipDir = mother.position.clone().normalize();
    const surf = shipDir.clone().multiplyScalar(R * 1.01);
    const from = mother.position.clone().add(new THREE.Vector3(0, -2, 0));
    const len = from.distanceTo(surf);
    beam.position.copy(from).add(surf).multiplyScalar(.5);
    beam.quaternion.setFromUnitVectors(up, from.clone().sub(surf).normalize());
    beam.scale.set(1, len, 1);
    beamU.uI.value = bI * (.8 + .2 * Math.sin(t * 22)); beamU.uTime.value = t;
    impactGlow.position.copy(surf); impactGlow.material.opacity = bI * (.7 + hit * .3 + .15 * Math.sin(t * 30)); const ig = 9 + hit * 10; impactGlow.scale.set(ig, ig, 1);
    const ss = clamp((p - .66) / .14);
    shock.visible = ss > 0 && ss < 1; shock.position.copy(surf); shock.lookAt(surf.clone().multiplyScalar(2));
    shock.scale.setScalar(1 + ss * 22); shock.material.opacity = (1 - ss) * .9;
    hotLight.position.copy(mother.position).add(new THREE.Vector3(0, -4, 0)); hotLight.intensity = (.4 + bI * 5) * 40;
    redNeb.material.opacity = threat * .38;
    sunSprite.material.opacity = .9 - threat * .35;

    /* camera */
    camCurve.getPoint(p, camera.position); lookCurve.getPoint(p, look);
    camera.position.x += Math.sin(t * .31) * .35; camera.position.y += Math.cos(t * .27) * .25;
    if (shake) { camera.position.x += (Math.random() - .5) * shake * 1.1; camera.position.y += (Math.random() - .5) * shake * 1.1; camera.position.z += (Math.random() - .5) * shake * .6; }
    camera.lookAt(look);
    camera.fov = 46 + hit * 6; camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    /* HUD */
    document.body.style.setProperty("--threat", threat.toFixed(3));
    $("meter").style.width = (threat * 100).toFixed(0) + "%";
    $("tLevel").textContent = levels[threat < .12 ? 0 : threat < .45 ? 1 : threat < .8 ? 2 : 3];
    $("tRange").textContent = "RANGE " + Math.round(384400 * (1 - p * .96)).toLocaleString("en-US") + " KM";
    $("hint").style.opacity = scrollY > 60 ? 0 : 1;
  }
  frame();
}
