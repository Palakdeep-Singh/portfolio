const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TINTS = ["lavender", "peach", "mint", "sky", "rose"];
const tint = (t, i) => (TINTS.includes(t) ? t : TINTS[i % TINTS.length]);
const pad = (n) => String(n).padStart(2, "0");
const exists = async (url) => { try { return (await fetch(url, { method: "HEAD" })).ok; } catch { return false; } };

/* ---------------------------------------------------------------
   Section renderers. Each takes (section, content, numberLabel).
   To add a new section TYPE, add a function here and register it
   in RENDERERS below. To add a section, edit "sections" in content.json.
---------------------------------------------------------------- */
const head = (s, n) => `<p class="kicker reveal">${pad(n)} · ${esc(s.kicker || s.title)}</p><h2 class="reveal">${esc(s.title)}</h2>`;

const RENDERERS = {
  projects(s, c, n) {
    const items = s.items || [];
    const rest = items.length - 1, span = rest === 4 || rest === 2 ? 3 : rest >= 3 ? 2 : 6;
    const stats = (p) => (p.stats || []).length ? `<div class="cstats">${p.stats.map((m) => `<div><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join("")}</div>` : "";
    const pts = (p) => (p.points || []).length ? `<ul class="cpts">${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
    return `<section id="${esc(s.id)}" class="block wrap">${head(s, n)}
      <div class="grid" style="--s:${span}">${items.map((p, i) => `
        <article class="card reveal ${i === 0 ? "feature " : ""}${tint(p.tint, i)}">
          <div class="cmain">
            <div class="ctop"><span class="ckind">${esc(p.kind || "Project")}</span>${i === 0 ? '<span class="cflag">Featured</span>' : ""}</div>
            ${p.image ? `<img class="shot" src="${esc(p.image)}" alt="${esc(p.title)} screenshot" loading="lazy">` : ""}
            <h3>${esc(p.title)}</h3><p class="cdesc">${esc(p.desc)}</p>
            <div class="tags">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div>
            <div class="acts">
              ${p.demo ? `<a class="abtn dark" href="${esc(p.demo)}" target="_blank" rel="noopener">Live demo ↗</a>` : ""}
              ${p.video ? `<a class="abtn dark" href="${esc(p.video)}" target="_blank" rel="noopener">Watch demo ↗</a>` : ""}
              ${p.link ? `<a class="abtn" href="${esc(p.link)}" target="_blank" rel="noopener">View code ↗</a>` : ""}
              ${!p.link && p.note ? `<span class="cnote">${esc(p.note)}</span>` : ""}
            </div>
          </div>
          ${(p.stats || []).length || (p.points || []).length ? `<div class="cside">${stats(p)}${pts(p)}</div>` : ""}
        </article>`).join("")}</div></section>`;
  },

  cards(s, c, n) {
    return `<section id="${esc(s.id)}" class="block wrap">${head(s, n)}
      <div class="ach">${(s.items || []).map((a, i) => a.details ? `
        <div class="ach-card clickable reveal ${tint(a.tint, i)}" role="button" tabindex="0" data-sec="${esc(s.id)}" data-i="${i}" aria-label="Open details: ${esc(a.title)}">
          <span>${esc(a.meta)}</span><h3>${esc(a.title)}</h3><p>${esc(a.detail)}</p><em class="go">View journey <i>→</i></em></div>` : `
        <div class="ach-card reveal ${tint(a.tint, i)}"><span>${esc(a.meta)}</span><h3>${esc(a.title)}</h3><p>${esc(a.detail)}</p></div>`).join("")}</div></section>`;
  },

  text(s, c, n) {
    const facts = s.facts && s.facts.length
      ? `<aside class="facts reveal"><h4>Quick facts</h4><dl>${s.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join("")}</dl></aside>` : "";
    return `<section id="${esc(s.id)}" class="block narrow">${head(s, n)}
      <div class="about-grid ${facts ? "has-facts" : ""}">
        <div class="about reveal">${(s.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("")}</div>${facts}</div></section>`;
  },

  stats(s, c, n) {
    return `<section id="${esc(s.id)}" class="block wrap">${head(s, n)}
      <div class="numbers" style="--n:${Math.min(4, (s.items || []).length || 1)}">${(s.items || []).map((x, i) => {
        const num = Number(x.value);
        return `<div class="num reveal ${TINTS[i % TINTS.length]}"><b ${Number.isFinite(num) ? `data-count="${num}" data-dec="${esc(x.decimals || 0)}" data-suffix="${esc(x.suffix || "")}"` : ""}>${esc(x.value)}${esc(x.suffix || "")}</b><strong>${esc(x.label)}</strong><span>${esc(x.sub || "")}</span></div>`;
      }).join("")}</div></section>`;
  },

  roadmap(s, c, n) {
    const items = s.items || [];
    const cur = Math.max(0, items.findIndex((x) => x.current));
    return `<section id="${esc(s.id)}" class="block wrap">${head(s, n)}
      ${s.intro ? `<p class="lede reveal roadintro">${esc(s.intro)}</p>` : ""}
      <div class="road hroad" data-cur="${cur}">
        <svg class="roadsvg" aria-hidden="true"><path class="r-base"/><path class="r-inner"/><path class="r-dash"/><path class="r-prog"/><g class="trav"><circle class="glow" r="15"/><circle class="dot" r="6"/></g></svg>
        <div class="rnodes">${items.map((x, i) => `<button type="button" class="rnode ${x.upcoming ? "upcoming" : ""} ${x.current ? "current" : ""}" data-i="${i}" aria-controls="rcard${i}" aria-label="${esc(x.title)}, ${esc(x.when)}"><span class="rb"><b>${i + 1}</b></span><span class="rl"><em>${esc(x.when)}</em><strong>${esc(x.title)}</strong></span></button>`).join("")}</div>
        <div class="rpop" hidden><button type="button" class="rclose" aria-label="Close">&times;</button>${items.map((x, i) => `
        <div class="rcard open ${tint(x.tint, i)} ${x.upcoming ? "upcoming" : ""}" id="rcard${i}" hidden>
          <div class="rtop"><span class="rkind">${esc(x.kind || "")}</span><span class="rwhen">${esc(x.when)}</span></div>
          <h3>${esc(x.title)}</h3><p class="rtext">${esc(x.text)}</p>
          ${(x.stats || []).length ? `<div class="rstats">${x.stats.map((m) => `<div><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join("")}</div>` : ""}
          <div class="rextra">${(x.points || []).length ? `<ul class="rpts">${x.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
          ${(x.tags || []).length ? `<div class="tags rtags">${x.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
          ${(x.stories || []).length || x.link ? `<div class="ractions">${(x.stories || []).map((st) => `<button type="button" class="rbtn rstory" data-sec="${esc(st.section)}" data-i="${esc(st.index)}">${esc(st.label || "Read the full story")} <i>\u2192</i></button>`).join("")}${x.link && x.link.url ? `<a class="rbtn ghostb" href="${esc(x.link.url)}" target="_blank" rel="noopener">${esc(x.link.label || "Open")} <i>\u2197</i></a>` : ""}</div>` : ""}</div>
        </div>`).join("")}</div>
      </div></section>`;
  },

  skills(s, c, n) {
    return `<section id="${esc(s.id)}" class="block narrow">${head(s, n)}
      <div class="skills">${(s.groups || []).map((g) => `
        <div class="skill-row reveal"><h4>${esc(g.group)}</h4><div class="chipset">${(g.items || []).map((i) => `<span>${esc(i)}</span>`).join("")}</div></div>`).join("")}</div></section>`;
  },

  timeline(s, c, n) {
    return `<section id="${esc(s.id)}" class="block narrow">${head(s, n)}
      <div class="timeline">${(s.items || []).map((j) => `
        <div class="job reveal"><div class="when">${esc(j.period)}</div>
        <h3>${esc(j.role)} <em>· ${esc(j.company)}</em></h3>
        <ul>${(j.points || []).map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>`).join("")}</div></section>`;
  },

  resume(s, c, n) {
    const edu = (c.education || []).map((e) => `${e.degree}, ${e.school} (${e.period})`).join(" · ");
    return `<section id="${esc(s.id)}" class="block narrow">
      <div class="resume-card reveal"><div>
        <p class="kicker">${pad(n)} · ${esc(s.kicker || s.title)}</p><h2>${esc(s.title)}</h2>
        <p class="muted">${esc(edu)}</p><p class="muted">${esc(c.availability)}</p></div>
        <div class="resume-actions" id="resumeActions"></div></div>
      <div class="pdf reveal" id="pdfWrap" hidden><iframe src="resume.pdf#toolbar=0&view=FitH" title="Resume PDF"></iframe></div></section>`;
  },

  contact(s, c, n) {
    return `<section id="${esc(s.id)}" class="block wrap center contact">
      <p class="kicker reveal">${pad(n)} · ${esc(s.kicker || s.title)}</p>
      <h2 class="reveal big">${esc(s.title)}</h2>
      <p class="lede reveal">Based in ${esc(c.location)}. The fastest way to reach me is email.</p>
      <div class="cta reveal"><a class="btn primary" href="mailto:${esc(c.email)}">${esc(c.email)}</a>
      ${c.links.map((l) => `<a class="btn ghost" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("")}</div></section>`;
  },
};

const activeSections = (c) => (c.sections || []).filter((s) => s.enabled !== false && RENDERERS[s.type]);

async function init() {
  const c = await (window.__content || fetch("content.json").then((r) => r.json()));
  const secs = activeSections(c);

  document.title = `${c.name} · ${c.role}`;
  $("heroBadge").textContent = c.badge || "";
  $("heroRole").textContent = c.role;
  $("heroStats").innerHTML = (c.heroStats || []).map((s) => `<div><b data-count="${esc(s.value)}" data-dec="${esc(s.decimals || 0)}" data-suffix="${esc(s.suffix || "")}">${esc(s.value)}${esc(s.suffix || "")}</b><span>${esc(s.label)}</span></div>`).join("");
  if (!(c.heroStats || []).length) $("heroStats").remove();
  $("heroLinks").innerHTML = [...c.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} <i>↗</i></a>`), `<a href="mailto:${esc(c.email)}">Email <i>↗</i></a>`, `<a href="/cinema">Cinema mode <i>↗</i></a>`].join("");
  $("heroTag").textContent = c.tagline;
  $("chatTitle").textContent = `${c.name.split(" ")[0]}'s assistant`;
  $("footName").textContent = `© ${new Date().getFullYear()} ${c.name}`;

  typewriter($("typedText"), `Hi, I'm ${c.name}`);
  heroCard(c);
  $("marquee").innerHTML = (() => { const h = (c.marquee || []).map((w) => `<span>${esc(w)}</span>`).join(""); return h + h; })();
  $("bento").innerHTML = (c.highlights || []).map((h) => `
    <div class="tile reveal ${esc(h.tint || "")}"><span>${esc(h.label)}</span><b>${esc(h.value)}</b><small>${esc(h.sub || "")}</small></div>`).join("");

  // sections, nav and side index all come from the same list
  $("sections").innerHTML = secs.map((s, i) => RENDERERS[s.type](s, c, i + 1)).join("");
  $("navLinks").innerHTML = secs.filter((s) => s.nav !== false).map((s) => `<a href="#${esc(s.id)}">${esc(s.navLabel || s.kicker || s.title)}</a>`).join("");
  $("railL").innerHTML = [{ id: "intro", kicker: "Intro" }, ...secs].map((s, i) =>
    `<a href="#${esc(s.id)}" data-s="${esc(s.id)}"><b>${pad(i)}</b><span>${esc(s.navLabel || s.kicker || s.title)}</span></a>`).join("");
  $("railR").innerHTML = `<i></i><a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` +
    c.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label.toUpperCase())}</a>`).join("") + `<i></i>`;
  if (!secs.some((s) => s.type === "resume")) {
    // No public resume: the hero button becomes a "request by email" link instead
    const rb = document.querySelector('.hero .cta a[href="#resume"]');
    if (rb) {
      rb.href = `mailto:${c.email}?subject=${encodeURIComponent("Resume request")}&body=${encodeURIComponent("Hi " + c.name + ",\n\nCould you please share your resume?\n\nThanks")}`;
      rb.textContent = "Request resume";
    }
  }

  document.documentElement.classList.add("ready");

  if ($("resumeActions")) {
    const hasPdf = await exists("resume.pdf");
    $("resumeActions").innerHTML = hasPdf
      ? `<a class="btn primary" href="resume.pdf" download>Download PDF</a><a class="btn ghost" href="resume.pdf" target="_blank" rel="noopener">Open in new tab</a>`
      : `<span class="muted">Add resume.pdf to this folder to enable download.</span>`;
    $("pdfWrap").hidden = !hasPdf;
  }

  setupNav();
  setupStories(c);
  setupRoads();
  setupCounters();
  setupReveal();
  setupFx();
  setupChat(c);
}

/* Count-up numbers for "stats" sections */
function setupCounters() {
  const els = [...document.querySelectorAll("[data-count]")];
  const fmt = (el, v) => { el.textContent = (+el.dataset.dec ? v.toFixed(+el.dataset.dec) : Math.round(v)) + (el.dataset.suffix || ""); };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || location.search.includes("static")) { els.forEach((el) => fmt(el, +el.dataset.count)); return; }
  els.forEach((el) => fmt(el, 0));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1500;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); fmt(el, to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.4 });
  els.forEach((el) => io.observe(el));
}

/* Horizontal winding route: numbered bubbles on a snake path; hover enlarges, click opens the details below. */
function setupRoads() {
  document.querySelectorAll(".road").forEach((road) => {
    const svg = road.querySelector("svg"), grid = road.querySelector(".rnodes"), nodes = [...road.querySelectorAll(".rnode")];
    const pop = road.querySelector(".rpop"), cards = [...pop.querySelectorAll(".rcard")], mobileMQ = matchMedia("(max-width:720px)");
    const paths = ["r-base", "r-inner", "r-dash", "r-prog"].map((k) => svg.querySelector("." + k));
    const trav = svg.querySelector(".trav");
    const staticMode = location.search.includes("static") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let L = 0, pos = [];

    let openI = -1;
    const place = () => {
      if (openI < 0) return;
      if (mobileMQ.matches) { pop.style.left = pop.style.top = pop.style.width = ""; return; }
      const rr = road.getBoundingClientRect(), nb = nodes[openI].getBoundingClientRect(), W = road.clientWidth;
      const pw = Math.min(600, W - 8), cx = nb.left - rr.left + nb.width / 2, left = Math.max(0, Math.min(W - pw, cx - pw / 2));
      pop.style.width = pw + "px"; pop.style.left = left + "px"; pop.style.top = nb.bottom - rr.top + 8 + "px";
    };
    const close = () => { openI = -1; pop.hidden = true; road.classList.remove("popopen"); document.documentElement.classList.remove("popopen"); nodes.forEach((n) => { n.classList.remove("sel"); n.setAttribute("aria-pressed", "false"); }); };
    const select = (i) => {
      if (openI === i) return close();
      openI = i;
      nodes.forEach((n, k) => { n.classList.toggle("sel", k === i); n.setAttribute("aria-pressed", k === i); });
      cards.forEach((c, k) => { c.hidden = k !== i; });
      pop.hidden = false; road.classList.add("popopen"); document.documentElement.classList.add("popopen"); place();
      if (!mobileMQ.matches) pop.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    nodes.forEach((n, i) => n.addEventListener("click", () => select(i)));
    pop.querySelector(".rclose").addEventListener("click", close);
    document.addEventListener("click", (e) => { if (openI >= 0 && !e.target.closest(".rpop, .rnode")) close(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && openI >= 0) close(); });

    const build = () => {
      const W = road.clientWidth, cols = W < 520 ? 2 : W < 860 ? 3 : 4;
      grid.style.setProperty("--cols", cols);
      nodes.forEach((n, i) => { const r = Math.floor(i / cols), k = i % cols; n.style.gridRow = r + 1; n.style.gridColumn = r % 2 ? cols - k : k + 1; });
      const H = road.offsetHeight, rr = road.getBoundingClientRect();
      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const pts = nodes.map((n) => { const b = n.querySelector(".rb").getBoundingClientRect(); return { x: b.left - rr.left + b.width / 2, y: b.top - rr.top + b.height / 2 }; });
      const T = W / (2 * cols) * 1.05 + 4, first = pts[0], last = pts[pts.length - 1];
      let d = `M ${first.x - 50} ${first.y} L ${first.x} ${first.y}`;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (Math.abs(a.y - b.y) < 4) { const dx = b.x - a.x, w = (i % 2 ? 1 : -1) * 15; d += ` C ${a.x + dx * 0.33} ${a.y + w}, ${a.x + dx * 0.66} ${b.y - w}, ${b.x} ${b.y}`; }
        else { const out = (a.x > W / 2 ? 1 : -1) * T; d += ` C ${a.x + out} ${a.y}, ${b.x + out} ${b.y}, ${b.x} ${b.y}`; }
      }
      const lastRow = Math.floor((pts.length - 1) / cols);
      d += ` L ${last.x + (lastRow % 2 ? -50 : 50)} ${last.y}`;
      paths.forEach((p) => p.setAttribute("d", d));
      L = paths[3].getTotalLength(); paths[3].style.strokeDasharray = L;
      pos = pts.map((p) => { let best = 0, bd = 1e12; for (let l = 0; l <= L; l += 3) { const q = paths[3].getPointAtLength(l), dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (dd < bd) { bd = dd; best = l; } } return best; });
      place(); update();
    };

    const update = () => {
      if (!L) return;
      const top = road.getBoundingClientRect().top + scrollY;
      let p = staticMode ? 1 : (scrollY + innerHeight * 0.7 - top) / road.offsetHeight;
      p = Math.max(0, Math.min(1, p));
      paths[3].style.strokeDashoffset = L * (1 - p);
      const pt = paths[3].getPointAtLength(L * p);
      trav.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      nodes.forEach((n, i) => n.classList.toggle("on", L * p >= pos[i] - 3));
    };

    build();
    { const q = new URLSearchParams(location.search).get("open"); if (q !== null && nodes[+q]) select(+q); }
    addEventListener("scroll", update, { passive: true });
    new ResizeObserver(build).observe(road);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  });
}

/* Detail view: any card item with a "details" object opens as a story sheet. */
function setupStories(c) {
  const modal = $("modal"), body = $("mBody");
  let lastFocus = null;
  const list = (arr, cls = "") => arr && arr.length ? arr : [];

  const render = (item) => {
    const d = item.details || {};
    const sub = [item.meta, d.role].filter(Boolean).join(" · ");
    body.innerHTML = `
      <div class="mhead ${tint(item.tint, 0)}">
        <span class="mmeta">${esc(sub)}</span>
        <h3 id="mTitle">${esc(item.title)}</h3>
        ${d.result ? `<p class="mresult">${esc(d.result)}</p>` : ""}
      </div>
      <div class="mbody">
        ${list(d.stats).length ? `<div class="mstats">${d.stats.map((x) => `<div><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join("")}</div>` : ""}
        ${list(d.summary).map((p) => `<p class="msum">${esc(p)}</p>`).join("")}
        ${list(d.journey).length ? `<h4>The journey</h4><ol class="steps">${d.journey.map((s) => `<li><i></i><div><span>${esc(s.when)}</span><p>${esc(s.text)}</p></div></li>`).join("")}</ol>` : ""}
        ${list(d.sections).map((x) => `<h4>${esc(x.heading)}</h4>${x.text ? `<p class="msum">${esc(x.text)}</p>` : ""}${list(x.bullets).length ? `<ul class="mlist">${x.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}`).join("")}
        ${list(d.highlights).length ? `<h4>${esc(d.highlightsTitle || "Highlights")}</h4><ul class="mlist">${d.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        ${list(d.tags).length ? `<div class="tags mtags">${d.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
        ${d.link && d.link.url ? `<a class="btn primary" href="${esc(d.link.url)}" target="_blank" rel="noopener">${esc(d.link.label || "Learn more")}</a>` : ""}
      </div>`;
  };
  const open = (el) => {
    const sec = (c.sections || []).find((s) => s.id === el.dataset.sec);
    const item = sec && sec.items && sec.items[Number(el.dataset.i)];
    if (!item) return;
    lastFocus = el; render(item);
    modal.hidden = false; document.body.style.overflow = "hidden";
    modal.querySelector(".sheet").scrollTop = 0;
    requestAnimationFrame(() => modal.classList.add("show"));
    $("mClose").focus();
  };
  const close = () => {
    modal.classList.remove("show"); document.body.style.overflow = "";
    setTimeout(() => { modal.hidden = true; }, 220);
    if (lastFocus) lastFocus.focus();
  };
  document.addEventListener("click", (e) => {
    const card = e.target.closest(".ach-card.clickable, .rstory");
    if (card) return open(card);
    if (e.target === modal || e.target.closest("#mClose")) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".ach-card.clickable")) { e.preventDefault(); open(e.target); }
  });
  // deep link: yoursite.com/#story=achievements-0 opens that card's journey
  const m = location.hash.match(/^#story=([\w-]+)-(\d+)$/);
  if (m) { const el = document.querySelector(`.ach-card.clickable[data-sec="${m[1]}"][data-i="${m[2]}"]`); if (el) open(el); }
}

/* Types the text, holds, deletes, and repeats. */
function typewriter(el, text) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || location.search.includes("static")) { el.textContent = text; return; }
  let i = 0, dir = 1;
  const tick = () => {
    i += dir;
    el.textContent = text.slice(0, i);
    let wait = dir === 1 ? 85 : 38;
    if (dir === 1 && i === text.length) { dir = -1; wait = 2400; }
    else if (dir === -1 && i === 0) { dir = 1; wait = 600; }
    setTimeout(tick, wait);
  };
  setTimeout(tick, 500);
}

async function heroCard(c) {
  $("pName").textContent = c.name;
  $("pSub").textContent = c.badge || c.role;
  $("pStatus").textContent = /internship/i.test(c.availability) ? "Open to internships" : "Available";
  $("avatar").textContent = c.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  for (const f of ["photo.jpg", "photo.png", "photo.jpeg", "photo.webp"]) {
    if (await exists(f)) { $("avatar").innerHTML = `<img src="${f}" alt="${esc(c.name)}">`; break; }
  }
  const h = c.highlights || [];
  $("pMeta").innerHTML = [h[1], h[2]].filter(Boolean).map((x) => `<div><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join("");
  [["chip1", 0], ["chip2", 1]].forEach(([id, i]) => {
    const x = (c.heroChips || [])[i];
    if (x) $(id).innerHTML = `<b>${esc(x.value)}</b><span>${esc(x.label)}</span>`; else $(id).style.display = "none";
  });
}

function setupReveal() {
  const nav = $("nav"), bar = $("progress");
  const onScroll = () => {
    nav.classList.toggle("scrolled", scrollY > 8);
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const links = [...document.querySelectorAll("#railL a")];
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.dataset.s === e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((a) => { const s = document.getElementById(a.dataset.s); if (s) spy.observe(s); });

  if (location.search.includes("static")) {
    document.documentElement.classList.add("static");
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.1 });
  document.querySelectorAll(".reveal").forEach((el) => {
    const sib = [...el.parentElement.children].filter((n) => n.classList.contains("reveal"));
    el.style.transitionDelay = `${Math.min(sib.indexOf(el), 5) * 90}ms`;
    io.observe(el);
  });
}

function setupChat(c) {
  const chat = $("chat"), msgs = $("msgs"), input = $("chatInput");
  const history = [];
  const first = c.name.split(" ")[0];
  const open = () => { chat.hidden = false; $("fab").hidden = true; input.focus(); };
  const close = () => { chat.hidden = true; $("fab").hidden = false; };
  ["fab", "navAsk", "heroAsk"].forEach((id) => $(id).addEventListener("click", open));
  $("chatClose").addEventListener("click", close);
  if (location.hash === "#chat") open();

  const add = (text, who) => {
    const d = document.createElement("div");
    d.className = `m ${who}`; d.textContent = text;
    msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d;
  };
  add(`Hi! I'm ${first}'s assistant. Ask me about their experience, projects, skills or availability.`, "bot");

  const suggestions = ["What are their strongest skills?", "Tell me about their projects", "Which hackathons?", "Are they available to join?", "How can I contact them?"];
  $("chips").innerHTML = suggestions.map((s) => `<button type="button">${esc(s)}</button>`).join("");
  $("chips").addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") send(e.target.textContent); });

  async function send(q) {
    q = q.trim(); if (!q) return;
    input.value = ""; add(q, "user");
    const typing = add("Thinking…", "bot"); typing.classList.add("typing");
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q, history: history.slice(-6) }) });
      const data = await r.json();
      typing.classList.remove("typing");
      const reply = data.reply || "Sorry, something went wrong.";
      history.push({ role: "user", content: q }, { role: "assistant", content: reply });
      await streamText(typing, reply, () => { msgs.scrollTop = msgs.scrollHeight; });
    } catch {
      typing.classList.remove("typing");
      typing.textContent = `I couldn't reach the assistant. You can email ${c.email}.`;
    }
    msgs.scrollTop = msgs.scrollHeight;
  }
  $("chatForm").addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });
}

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

init().catch((e) => { console.error(e); document.documentElement.classList.add("ready"); });
setTimeout(() => document.documentElement.classList.add("ready"), 4000);

/* Mobile menu + roadmap "Read more" toggles */
function setupNav() {
  const nav = $("nav"), btn = $("navToggle");
  if (btn) {
    const set = (open) => { nav.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); };
    btn.addEventListener("click", () => set(!nav.classList.contains("open")));
    $("navLinks").addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
    addEventListener("resize", () => { if (innerWidth > 900) set(false); });
  }
}

/* Background network, cursor spotlight, parallax, nav glide, magnetic buttons */
function setupFx() {
  const still = location.search.includes("static") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;

  /* 1. drifting node network behind the whole page */
  const cv = $("bg"), ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, nodes = [], mx = -999, my = -999, running = true;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(70, Math.max(22, (W * H) / 26000)));
    nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22, r: Math.random() * 1.4 + .8 }));
  };
  const LINK = 150;
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    for (const p of nodes) {
      if (!still) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
    }
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) { ctx.strokeStyle = `rgba(0,113,227,${(1 - d / LINK) * .22})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      const dm = Math.hypot(a.x - mx, a.y - my);
      if (dm < 190) { ctx.strokeStyle = `rgba(0,113,227,${(1 - dm / 190) * .34})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mx, my); ctx.stroke(); }
      ctx.fillStyle = dm < 190 ? "rgba(0,113,227,.7)" : "rgba(29,29,31,.28)";
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
    }
  };
  size(); draw();
  if (!still) {
    const loop = () => { if (running) draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", () => { running = !document.hidden; });
  }
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { size(); draw(); }, 150); });

  if (still || !fine) { initNavGlide(); return; }

  /* 2. cursor-follow spotlight on cards and the hero banner */
  const SPOT = ".card, .tile, .ach-card, .rcard, .num, .hero-panel, .facts, .skill-row";
  let raf = 0, last = null;
  addEventListener("pointermove", (e) => {
    mx = e.clientX; my = e.clientY; last = e;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const ev = last, t = ev.target.closest && ev.target.closest(SPOT);
      if (t) { const r = t.getBoundingClientRect(); t.style.setProperty("--mx", ev.clientX - r.left + "px"); t.style.setProperty("--my", ev.clientY - r.top + "px"); }
      const hero = document.querySelector(".hero");
      const hr = hero.getBoundingClientRect();
      if (hr.bottom > 0 && hr.top < innerHeight) {
        const px = (ev.clientX / innerWidth - .5), py = (ev.clientY / innerHeight - .5);
        hero.style.setProperty("--px", px.toFixed(3)); hero.style.setProperty("--py", py.toFixed(3));
        const hp = hero.querySelector(".hero-panel");
        if (hp) { const pr = hp.getBoundingClientRect(); hp.style.setProperty("--mx", ev.clientX - pr.left + "px"); hp.style.setProperty("--my", ev.clientY - pr.top + "px"); }
      }
    });
  }, { passive: true });
  addEventListener("pointerleave", () => { mx = my = -999; });

  /* 3. scroll parallax: banner art and copy glide at different speeds */
  const art = document.querySelector(".hero-art"), copy = document.querySelector(".hero-copy"), orbs = document.querySelectorAll(".orb");
  const par = () => {
    const y = scrollY;
    if (y < innerHeight * 1.2) { root.style.setProperty("--hy", (y * .12).toFixed(1) + "px"); root.style.setProperty("--hc", (y * -.04).toFixed(1) + "px"); }
    orbs.forEach((o, i) => o.style.translate = `0 ${(y * (i ? -.05 : .07)).toFixed(1)}px`);
  };
  addEventListener("scroll", par, { passive: true }); par();

  /* 4. magnetic buttons */
  document.addEventListener("pointermove", (e) => {
    const b = e.target.closest && e.target.closest(".btn, .pill, .fab, .abtn, .rbtn");
    document.querySelectorAll(".mag").forEach((m) => { if (m !== b) { m.style.transform = ""; m.classList.remove("mag"); } });
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.classList.add("mag");
    b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 8}px,${((e.clientY - r.top) / r.height - .5) * 8}px)`;
  }, { passive: true });

  initNavGlide();
}

/* sliding underline in the nav that follows hover and the section in view */
function initNavGlide() {
  const wrap = $("navLinks"); if (!wrap) return;
  const ind = document.createElement("span"); ind.className = "nav-ind"; wrap.appendChild(ind);
  const links = [...wrap.querySelectorAll("a")];
  let active = null;
  const to = (a) => {
    if (!a) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1; ind.style.width = a.offsetWidth + "px"; ind.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  links.forEach((a) => { a.addEventListener("mouseenter", () => to(a)); a.addEventListener("focus", () => to(a)); });
  wrap.addEventListener("mouseleave", () => to(active));
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { active = links.find((a) => a.getAttribute("href") === "#" + e.target.id) || null; to(active); links.forEach((a) => a.classList.toggle("on", a === active)); }
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) spy.observe(s); });
  addEventListener("resize", () => to(active));
}
