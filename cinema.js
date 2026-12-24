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
  return `<section class="act right" id="engagements" data-act="ACT IV · COLLISION"><div class="panel wide">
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
/* Reveal a reply word by word, like ChatGPT / Claude. */
function streamText(el, text, onTick) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = text; onTick && onTick(); return Promise.resolve(); }
  const parts = text.match(/\s*\S+/g) || [text], base = Math.max(14, 36 - parts.length / 10);
  let i = 0, out = "";
  el.textContent = ""; el.classList.add("streaming");
  return new Promise((done) => {
    const tick = () => {
      const w = parts[i++]; out += w; el.textContent = out; onTick && onTick();
      if (i >= parts.length) { el.classList.remove("streaming"); return done(); }
      setTimeout(tick, base + Math.random() * 22 + (/[.!?:]\s*$/.test(w) ? 150 : /[,;]$/.test(w) ? 60 : 0) + (/\n/.test(parts[i]) ? 90 : 0));
    };
    tick();
  });
}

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
      const d = await r.json(), reply = d.reply || "Signal lost. Try again.";
      hist.push({ role: "user", content: q }, { role: "assistant", content: reply });
      await streamText(w, reply, () => { log.scrollTop = log.scrollHeight; });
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

  /* two worlds: Earth-like planet (A) and a dark lava world (B) that will collide */
  const RB = 8.5;
  const dirB = new THREE.Vector3(.83, .22, -.52).normalize();
  const bContact = dirB.clone().multiplyScalar(R + RB);
  const bStart = new THREE.Vector3(46, 20, -330);
  const noiseGLSL = `
    float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }`;
  const planetVS = `varying vec3 vPos; varying vec3 vNw; varying vec3 vW;
      void main(){ vPos=position; vNw=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const planetHead = `uniform vec3 uSun; uniform float uTime; uniform float uThreat; uniform float uBreak; uniform float uSeed; varying vec3 vPos; varying vec3 vNw; varying vec3 vW; ${noiseGLSL}`;
  /* the shell dissolves along a noise front as uBreak rises; the inside shows molten lava */
  const dissolveGLSL = `
    float bn=fbm(normalize(vPos)*2.4+uSeed); float thr=mix(-.12,.9,uBreak);
    if(bn<thr) discard;
    float edge=(1.-smoothstep(0.,.06,bn-thr))*step(.001,uBreak);`;
  const tailGLSL = `
    vec3 lava=mix(vec3(1.,.25,.04),vec3(1.,.8,.4),fbm(normalize(vPos)*7.+uTime*.2));
    if(!gl_FrontFacing) col=lava*(1.2+edge); else col+=lava*edge*2.2;
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`;
  const earthBody = `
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
    col+=vec3(1.,.3,.05)*(cr*.9+cr2*.8)*uThreat*(.55+.45*(1.-day));
    col*=1.-uThreat*.28;`;
  const rogueBody = `
    vec3 p=normalize(vPos); float h=fbm(p*2.6+4.);
    vec3 rock=mix(vec3(.035,.025,.03),vec3(.16,.09,.07),smoothstep(.35,.7,h));
    rock=mix(rock,vec3(.28,.2,.16),smoothstep(.68,.85,fbm(p*9.)));
    vec3 n=normalize(vNw); vec3 L=normalize(uSun); float d=dot(n,L); float day=smoothstep(-.05,.35,d);
    vec3 col=rock*(.05+day*1.0);
    float cr=smoothstep(.58,.64,fbm(p*5.2+vec3(uTime*.01))); float cr2=smoothstep(.68,.73,fbm(p*12.+2.));
    col+=vec3(1.,.28,.05)*(cr*1.6+cr2*1.1)*(.8+.3*sin(uTime*1.3+h*9.));
    float rim=pow(1.-max(dot(n,normalize(cameraPosition-vW)),0.),3.); col+=vec3(.9,.22,.08)*rim*.35;`;
  const mkU = (seed) => ({ uSun: { value: SUN }, uTime: { value: 0 }, uThreat: { value: 0 }, uBreak: { value: 0 }, uSeed: { value: seed } });
  const mkMat = (u, body) => new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: planetVS, fragmentShader: `${planetHead} void main(){ ${dissolveGLSL} ${body} ${tailGLSL} }` });
  const seg = small ? 64 : 112;
  const planetU = mkU(0), rogueU = mkU(9.3);
  const earthG = new THREE.Group(), rogueG = new THREE.Group();
  const planet = new THREE.Mesh(new THREE.SphereGeometry(R, seg, seg), mkMat(planetU, earthBody)); earthG.add(planet);
  const rogue = new THREE.Mesh(new THREE.SphereGeometry(RB, seg, seg), mkMat(rogueU, rogueBody)); rogueG.add(rogue);
  const cloudU = { uSun: { value: SUN }, uTime: { value: 0 }, uThreat: { value: 0 }, uFade: { value: 1 } };
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 64, 64), new THREE.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vPos; varying vec3 vNw; void main(){ vPos=position; vNw=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uSun; uniform float uTime; uniform float uThreat; uniform float uFade; varying vec3 vPos; varying vec3 vNw; ${noiseGLSL}
      void main(){ vec3 p=normalize(vPos); float c=fbm(p*3.4+vec3(uTime*.012,0.,uTime*.006)); c=smoothstep(.56,.84,c);
        float d=smoothstep(-.08,.35,dot(normalize(vNw),normalize(uSun)));
        vec3 col=mix(vec3(.92),vec3(.16,.045,.04),uThreat*.92)*(.03+d);
        gl_FragColor=vec4(col,c*.62*(.3+.7*d)*uFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  earthG.add(clouds);
  const mkAtmo = (rad, col, threat) => {
    const u = { uThreat: { value: threat }, uFade: { value: 1 }, uCol: { value: new THREE.Color(...col) } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 64, 64), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uThreat; uniform float uFade; uniform vec3 uCol; varying vec3 vN; void main(){ float i=pow(max(.70-dot(vN,vec3(0.,0.,1.)),0.),3.2);
        vec3 c=mix(uCol,vec3(1.,.12,.08),uThreat); gl_FragColor=vec4(c*i*1.35*uFade,1.); }`,
    }));
    return { u, m };
  };
  const atmoA = mkAtmo(R * 1.085, [.22, .5, 1], 0), atmoB = mkAtmo(RB * 1.09, [1, .22, .08], 0);
  earthG.add(atmoA.m); rogueG.add(atmoB.m);
  /* molten cores revealed as the shells break up */
  const coreGlow = glow("rgba(255,210,140,1)", "rgba(255,80,20,.5)");
  const coreMat = () => new THREE.ShaderMaterial({ uniforms: { uTime: planetU.uTime }, vertexShader: `varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; varying vec3 vPos; ${noiseGLSL}
      void main(){ float n=fbm(normalize(vPos)*4.+uTime*.15); float m=fbm(normalize(vPos)*9.-uTime*.1);
        vec3 c=mix(vec3(.55,.05,.0),vec3(1.,.45,.08),smoothstep(.25,.65,n)); c=mix(c,vec3(1.,.9,.6),smoothstep(.55,.8,m)*.8); c*=.75+n*.8;
        gl_FragColor=vec4(c*1.3,1.); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mkCore = () => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), coreMat());
    const s = sprite(coreGlow, 0xffffff, 3.4, 0); g.add(m, s); g.visible = false; g.userData.s = s; return g;
  };
  const coreA = mkCore(), coreB = mkCore(); earthG.add(coreA); rogueG.add(coreB);
  scene.add(earthG, rogueG);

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

  /* debris: rock chunks + glowing embers thrown out by the collision */
  const ND = small ? 260 : 650, NE = small ? 140 : 340;
  const dGeo = new THREE.IcosahedronGeometry(1, 0);
  const rockMesh = new THREE.InstancedMesh(dGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, flatShading: true }), ND);
  const emberMesh = new THREE.InstancedMesh(dGeo, new THREE.MeshBasicMaterial({ color: 0xffa040 }), NE);
  rockMesh.frustumCulled = emberMesh.frustumCulled = false; rockMesh.visible = emberMesh.visible = false;
  const deb = Array.from({ length: ND }, (_, i) => {
    const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1);
    const d = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th) * .8, Math.cos(ph)).normalize();
    const big = Math.random() < .08, fromA = Math.random() < .5;
    const c = fromA ? new THREE.Color().setHSL(.07 + Math.random() * .1, .12, .1 + Math.random() * .14) : new THREE.Color().setHSL(.02 + Math.random() * .03, .35, .06 + Math.random() * .1);
    rockMesh.setColorAt(i, c);
    return { d, sp: 6 + Math.pow(Math.random(), 1.6) * 72, sz: big ? .8 + Math.random() * 1.3 : .1 + Math.random() * .45,
      ax: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), rs: (Math.random() - .5) * 3,
      off: d.clone().multiplyScalar(1 + Math.random() * 8) };
  });
  scene.add(rockMesh, emberMesh);
  const dummy = new THREE.Object3D(), impact = new THREE.Vector3();

  /* impact flash + shockwaves */
  const impactGlow = sprite(glow("rgba(255,235,200,1)", "rgba(255,110,40,.6)"), 0xffffff, 20, 0); scene.add(impactGlow);
  const mkRing = (c) => { const m = new THREE.Mesh(new THREE.RingGeometry(.975, 1, 128), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); m.visible = false; scene.add(m); return m; };
  const shock = mkRing(0xff7a3a), shock2 = mkRing(0xffd2a0);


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
    const threat = sstep(.4, .62, p) * (1 - sstep(.8, 1, p) * .5);
    const flash = bump(.595, .625, .65, .78, p);
    const shake = bump(.6, .64, .7, .86, p) * (reduce ? 0 : 1);
    const f = Math.pow(sstep(.12, .62, p), 1.5), s = sstep(.62, 1, p), brk = sstep(.62, .82, p) * .96;
    const fade = 1 - sstep(.62, .72, p);

    /* the two worlds: B falls in from the deep, hits A, both shatter */
    earthG.position.copy(dirB).multiplyScalar(-5 * s);
    rogueG.position.lerpVectors(bStart, bContact, f).addScaledVector(dirB, 9 * s);
    earthG.scale.setScalar(1 + brk * .05); rogueG.scale.setScalar(1 + brk * .06);
    planetU.uTime.value = t; planetU.uThreat.value = threat; planetU.uBreak.value = brk;
    rogueU.uTime.value = t; rogueU.uBreak.value = brk;
    cloudU.uTime.value = t; cloudU.uThreat.value = threat; cloudU.uFade.value = fade;
    atmoA.u.uThreat.value = threat; atmoA.u.uFade.value = fade; atmoB.u.uFade.value = fade * (.4 + .6 * f);
    planet.rotation.y = t * .018 + p * .5; clouds.rotation.y = planet.rotation.y * 1.12; rogue.rotation.y = -t * .02 - p * .4;
    const cs = 1 - sstep(.92, 1, p) * .75, cg = sstep(.63, .7, p) * (1 - sstep(.92, 1, p));
    coreA.visible = coreB.visible = brk > .01;
    coreA.scale.setScalar(R * .6 * (1 + s * .35) * cs); coreB.scale.setScalar(RB * .6 * (1 + s * .35) * cs);
    coreA.userData.s.material.opacity = coreB.userData.s.material.opacity = cg;
    impact.lerpVectors(earthG.position, rogueG.position, R / (R + RB));

    /* moon is thrown clear */
    const ma = 3.3 + t * .02 + p * .25;
    moon.position.set(Math.cos(ma) * 34, 3 + Math.sin(ma * 1.3) * 3, Math.sin(ma) * 34 - 6); moon.rotation.y = t * .01;
    tmp.copy(moon.position).normalize(); moon.position.addScaledVector(tmp, s * 150);

    /* debris field */
    const ex = clamp((p - .622) / .378), ease = 1 - Math.pow(1 - ex, 2.4), vis = sstep(0, .03, ex);
    rockMesh.visible = emberMesh.visible = ex > 0;
    if (ex > 0) {
      for (let i = 0; i < ND; i++) {
        const d = deb[i];
        dummy.position.copy(impact).add(d.off).addScaledVector(d.d, d.sp * ease);
        dummy.quaternion.setFromAxisAngle(d.ax, d.rs * ex * 14 + i);
        dummy.scale.setScalar(d.sz * vis); dummy.updateMatrix(); rockMesh.setMatrixAt(i, dummy.matrix);
        if (i < NE) { dummy.scale.setScalar(d.sz * .45 * vis * (1 - sstep(.45, 1, ex))); dummy.updateMatrix(); emberMesh.setMatrixAt(i, dummy.matrix); }
      }
      rockMesh.instanceMatrix.needsUpdate = emberMesh.instanceMatrix.needsUpdate = true;
    }

    /* flash + shockwaves + light */
    impactGlow.position.copy(impact); impactGlow.material.opacity = flash; const ig = 20 + flash * 70 + s * 24; impactGlow.scale.set(ig, ig, 1);
    const ss = clamp((p - .62) / .16), ss2 = clamp((p - .64) / .22);
    shock.visible = ss > 0 && ss < 1; shock.position.copy(impact); shock.lookAt(camera.position); shock.scale.setScalar(1 + ss * 70); shock.material.opacity = (1 - ss) * .85;
    shock2.visible = ss2 > 0 && ss2 < 1; shock2.position.copy(impact); shock2.lookAt(camera.position); shock2.scale.setScalar(1 + ss2 * 110); shock2.material.opacity = (1 - ss2) * .45;
    hotLight.position.copy(impact); hotLight.intensity = (flash * 6 + brk * 1.2 + threat * .3) * 40;
    redNeb.material.opacity = threat * .38;
    sunSprite.material.opacity = .9 - threat * .35;

    /* camera */
    camCurve.getPoint(p, camera.position); lookCurve.getPoint(p, look);
    camera.position.x += Math.sin(t * .31) * .35; camera.position.y += Math.cos(t * .27) * .25;
    if (shake) { camera.position.x += (Math.random() - .5) * shake * 1.1; camera.position.y += (Math.random() - .5) * shake * 1.1; camera.position.z += (Math.random() - .5) * shake * .6; }
    camera.lookAt(look);
    camera.fov = 46 + flash * 6; camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    /* HUD */
    document.body.style.setProperty("--threat", threat.toFixed(3));
    $("meter").style.width = (threat * 100).toFixed(0) + "%";
    $("tLevel").textContent = levels[threat < .12 ? 0 : threat < .45 ? 1 : threat < .8 ? 2 : 3];
    $("tRange").textContent = p < .62 ? "SEPARATION " + Math.round(rogueG.position.distanceTo(earthG.position) * 12000).toLocaleString("en-US") + " KM" : p < .7 ? "CONTACT" : "DEBRIS FIELD EXPANDING";
    $("hint").style.opacity = scrollY > 60 ? 0 : 1;
  }
  frame();
}
