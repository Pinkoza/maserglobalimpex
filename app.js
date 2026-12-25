/* ===== Settings ===== */
const WA_NUMBER = "17788035408";          // digits only, with country code
const GA_ID = "";                         // paste your Google Analytics ID here, e.g. "G-XXXXXXX". Empty = no tracking.

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const waUrl = t => "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(t);

/* Tracking: does nothing until GA_ID is set */
if (GA_ID) {
  const s = document.createElement("script"); s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID; document.head.append(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date()); gtag("config", GA_ID);
}
const track = (name, data) => { if (window.gtag) gtag("event", name, data || {}); };

/* Keep the first campaign tags of the visit, so an inquiry can be traced to its post, email or ad */
const TAGS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
let tags = {};
try { tags = JSON.parse(sessionStorage.getItem("mgi-tags") || "{}"); } catch (e) {}
if (!Object.keys(tags).length) {
  const q = new URLSearchParams(location.search);
  TAGS.forEach(k => { if (q.get(k)) tags[k] = q.get(k).slice(0, 100); });
  try { sessionStorage.setItem("mgi-tags", JSON.stringify(tags)); } catch (e) {}
}

document.addEventListener("click", e => {
  const a = e.target.closest("a"); if (!a) return;
  const ev = a.href.startsWith("https://wa.me/") ? "whatsapp_click" : a.protocol === "tel:" ? "call_click" : a.protocol === "mailto:" ? "email_click" : "";
  if (ev) track(ev, { asset_id: tags.utm_content || "" });
});

/* Menu */
$("#menuBtn").addEventListener("click", () => $("#menuBtn").setAttribute("aria-expanded", $("#mainNav").classList.toggle("open")));

/* Forms: posted to Netlify, which saves each one and emails it */
$$("form.quote").forEach(form => {
  TAGS.forEach(k => { if (form.elements[k]) form.elements[k].value = tags[k] || ""; });
  const err = form.querySelector(".err"), btn = form.querySelector("button[type=submit]"), label = btn.textContent;
  const showError = parts => { err.replaceChildren(...parts); err.hidden = false; };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const bad = [...form.elements].filter(x => x.willValidate && (!x.checkValidity() || (x.required && !x.value.trim())));
    [...form.elements].forEach(x => x.removeAttribute("aria-invalid"));
    if (bad.length) {
      bad.forEach(x => x.setAttribute("aria-invalid", "true"));
      showError(["Please check: " + bad.map(x => x.dataset.name).join(", ") + "."]);
      bad[0].focus(); track("form_error", { form: form.name }); return;
    }
    err.hidden = true; btn.disabled = true; btn.textContent = "Sending...";
    const data = new FormData(form);
    try {
      const r = await fetch(form.dataset.post, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(data).toString() });
      if (!r.ok) throw new Error(r.status);
      track("form_submit_received", { form: form.name, asset_id: tags.utm_content || "" });
      const box = document.createElement("div"); box.className = "sent"; box.tabIndex = -1; box.setAttribute("role", "status");
      const h = document.createElement("h3"); h.textContent = "Received. Thank you, " + data.get("name").trim() + ".";
      const p = document.createElement("p"); p.textContent = "We will reply to " + data.get("email").trim() + " within 48 hours, usually the same day. Need us sooner? Call or WhatsApp 778-803-5408.";
      box.append(h, p); form.replaceWith(box); box.focus();
    } catch (x) {
      const text = [...data].filter(([k, v]) => v && !/^(form-name|subject|page|website-url|utm_)/.test(k)).map(([k, v]) => k + ": " + v).join("\n");
      const link = (t, h) => { const a = document.createElement("a"); a.textContent = t; a.href = h; return a; };
      showError(["Your inquiry was not sent. Your details are still here. Try again, ",
        link("send it on WhatsApp", waUrl(text)), " or ",
        link("send it by email", "mailto:info@maserglobalimpex.com?subject=" + encodeURIComponent(data.get("subject")) + "&body=" + encodeURIComponent(text)), "."]);
      track("form_error", { form: form.name });
    } finally { btn.disabled = false; btn.textContent = label; }
  });
});

/* Quote form: preselect the category from ?category= */
const cat = $("#f-cat"), want = new URLSearchParams(location.search).get("category");
if (cat && want) { const o = [...cat.options].find(o => o.dataset.id === want); if (o) cat.value = o.value; }

/* Products: filter and search */
if ($("#prodSearch")) {
  let f = "all";
  const run = () => {
    const q = $("#prodSearch").value.trim().toLowerCase(); let any = false;
    $$(".cat").forEach(c => {
      let n = 0;
      c.querySelectorAll("li").forEach(li => { li.hidden = !!q && !li.firstElementChild.textContent.toLowerCase().includes(q); if (!li.hidden) n++; });
      c.hidden = !(f === "all" || c.id === f) || !n; if (!c.hidden) any = true;
    });
    $("#prodEmpty").hidden = any;
    $$("[data-f]").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === f));
  };
  $$("[data-f]").forEach(b => b.addEventListener("click", () => { f = b.dataset.f; run(); }));
  $("#prodSearch").addEventListener("input", run);
  const byHash = () => { const h = location.hash.slice(1); if ($$(".cat").some(c => c.id === h)) { f = h; run(); } };
  addEventListener("hashchange", byHash); byHash();
}

/* ===== 3D card tilt (mouse only) ===== */
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let tiltEl = null;
function resetTilt(){ if(tiltEl){ tiltEl.style.transform = ""; tiltEl.classList.remove("tilting"); tiltEl = null; } }
if(!reduceMotion){
  document.addEventListener("pointermove", e => {
    if(e.pointerType !== "mouse") return;
    const el = e.target.closest(".tilt");
    if(el !== tiltEl) resetTilt();
    if(!el) return;
    tiltEl = el; el.classList.add("tilting");
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.transform = `perspective(900px) rotateX(${(-y*7).toFixed(2)}deg) rotateY(${(x*9).toFixed(2)}deg) translateZ(6px)`;
  });
  document.addEventListener("pointerleave", resetTilt);
}

