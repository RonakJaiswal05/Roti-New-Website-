/* Roti Foundation Mumbai Website 2.0 — site script (demo build). No dependencies. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MEAL = 40;
  const inr = n => Math.round(n).toLocaleString("en-IN");
  const intl = n => Math.round(n).toLocaleString("en-US");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- toast ---------------- */
  const toastEl = $(".toast");
  let toastT;
  const toast = msg => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 3200);
  };
  window.rbToast = toast;

  /* ---------------- i18n ---------------- */
  const I = window.I18N || { en: {} };
  let lang = localStorage.getItem("rb-lang") || "en";
  const t = (key, vars = {}) => {
    let s = (I[lang] && I[lang][key]) || I.en[key] || key;
    for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };
  const applyLang = l => {
    lang = I[l] ? l : "en";
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach(el => {
      if (el.dataset.en === undefined) el.dataset.en = el.textContent;
      const v = lang !== "en" && I[lang][el.dataset.i18n];
      el.textContent = v || el.dataset.en;
    });
    $$("[data-i18n-html]").forEach(el => {
      if (el.dataset.enHtml === undefined) el.dataset.enHtml = el.innerHTML;
      const v = lang !== "en" && I[lang][el.dataset.i18nHtml];
      el.innerHTML = v || el.dataset.enHtml;
    });
    $$(".lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    localStorage.setItem("rb-lang", lang);
    document.dispatchEvent(new CustomEvent("rb:lang"));
  };
  $$(".lang button").forEach(b => b.addEventListener("click", () => applyLang(b.dataset.lang)));
  applyLang(lang);

  /* ---------------- header + menu ---------------- */
  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const menuBtn = $(".menu-btn"), nav = $("#site-nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", () => {
      const open = menuBtn.getAttribute("aria-expanded") !== "true";
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("open", open);
      document.body.classList.toggle("nav-open", open);
    });
    nav.addEventListener("click", e => { if (e.target.closest("a")) menuBtn.click(); });
  }

  /* ---------------- sticky mobile give ---------------- */
  const sticky = $(".sticky-give");
  if (sticky && !document.body.classList.contains("give")) {
    const band = $(".cta-band");
    const upd = () => {
      const past = scrollY > 520;
      const nearBand = band && band.getBoundingClientRect().top < innerHeight;
      sticky.classList.toggle("show", past && !nearBand);
    };
    addEventListener("scroll", upd, { passive: true });
    upd();
  } else if (sticky) document.body.classList.add("no-sticky");

  /* ---------------- reveal + counters ---------------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      if (el.classList.contains("reveal")) el.classList.add("in");
      if (el.dataset.count) countUp(el);
      io.unobserve(el);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: .12 }) : null;
  // Meals counter: counts up to the latest published total (from the fact sheet) and stops there.
  // It never estimates or projects beyond the published figure.
  const countUp = el => {
    const end = +el.dataset.count;
    if (reduced || !end) { el.textContent = intl(end); return; }
    const dur = 2200, t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = intl(end * e);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = intl(end);
    };
    requestAnimationFrame(tick);
  };
  $$(".reveal, [data-count]").forEach(el => io ? io.observe(el) : (el.classList.add("in"), el.dataset.count && countUp(el)));

  /* ---------------- copy buttons + demo forms ---------------- */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    const txt = b.dataset.copy || (b.dataset.copyFrom && $(b.dataset.copyFrom)?.innerText) || "";
    navigator.clipboard?.writeText(txt.trim()).then(() => toast("Copied to clipboard"), () => toast("Press Ctrl+C to copy"));
  });
  $$("[data-demo-form]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    toast(f.dataset.demoForm || "Sent (demo). In the live site this goes to the Roti Foundation Mumbai team.");
    f.reset();
  }));

  /* ---------------- ₹40 calculator ---------------- */
  const plates = (el, n, max) => {
    if (!el) return;
    const k = Math.min(n, max);
    el.innerHTML = "<i></i>".repeat(Math.max(k, 1));
    if (n === 0) el.firstChild.className = "off";
  };
  function Calc(root) {
    const input = $("input[name=amount]", root);
    const freqIn = $("input[name=freq]", root);
    const chips = $$("[data-amt]", root);
    const segs = $$("[data-freq]", root);
    const out = k => $(`[data-out="${k}"]`, root);
    const q = new URLSearchParams(location.search);
    const state = { amount: +(input?.value || 1000), freq: "once" };
    if (q.get("amount")) state.amount = Math.max(0, parseInt(q.get("amount"), 10) || 0);
    if (q.get("children")) state.amount = (parseInt(q.get("children"), 10) || 1) * MEAL;
    if (q.get("freq") === "monthly") state.freq = "monthly";

    const render = (fromInput) => {
      const kids = Math.floor(state.amount / MEAL);
      chips.forEach(c => c.setAttribute("aria-pressed", String(+c.dataset.amt === state.amount)));
      segs.forEach(s => s.setAttribute("aria-pressed", String(s.dataset.freq === state.freq)));
      if (input && !fromInput) input.value = state.amount ? inr(state.amount) : "";
      if (freqIn) freqIn.value = state.freq;
      const kidsTxt = `${inr(kids)} ${kids === 1 ? t("calc.child") : t("calc.children")}`;
      if (out("children")) out("children").textContent = kids ? kidsTxt : "—";
      if (out("line")) out("line").textContent = kids === 0 ? t("calc.min")
        : state.freq === "monthly" ? t("calc.line_monthly", { meals: inr(kids * 12) }) : t("calc.line_once");
      if (out("cta")) out("cta").textContent = t(state.freq === "monthly" ? "calc.give_m" : "calc.give", { amt: inr(state.amount) });
      plates($(".plates", root), kids, 20);
      root.dispatchEvent(new CustomEvent("calc:change", { bubbles: true, detail: { ...state, kids, kidsTxt } }));
    };
    chips.forEach(c => c.addEventListener("click", () => { state.amount = +c.dataset.amt; render(); }));
    segs.forEach(s => s.addEventListener("click", () => { state.freq = s.dataset.freq; render(); }));
    input?.addEventListener("input", () => {
      const digits = input.value.replace(/[^\d]/g, "").slice(0, 8);
      state.amount = +digits || 0;
      input.value = digits ? inr(+digits) : "";
      render(true);
    });
    root.addEventListener("submit", e => {
      if (state.amount < MEAL) { e.preventDefault(); toast(t("calc.min")); input?.focus(); return; }
      if (root.getAttribute("action")) {
        e.preventDefault();
        location.href = `${root.getAttribute("action")}?amount=${state.amount}&freq=${state.freq}`;
      }
    });
    document.addEventListener("rb:lang", () => render());
    root._calc = state;
    root._render = render;
    render();
  }
  $$("[data-calc]").forEach(r => new Calc(r));

  /* ================= GIVE PAGE ================= */
  const gf = $("#give-form");
  if (gf) {
    const sum = k => $(`[data-sum="${k}"]`);
    let last = { amount: 1000, freq: "once", kids: 25, kidsTxt: "25 children" };
    gf.addEventListener("calc:change", e => {
      last = e.detail;
      sum("kids").textContent = inr(last.kids);
      sum("kids-l").textContent = last.freq === "monthly"
        ? `${last.kids === 1 ? "child" : "children"} fed every month, ${inr(last.kids * 12)} meals a year`
        : `${last.kids === 1 ? "child" : "children"} get a fresh, nutritious meal today`;
      sum("amount").textContent = "₹" + inr(last.amount);
      sum("freq").textContent = last.freq === "monthly" ? "Monthly, UPI Autopay" : "One time";
      sum("total").textContent = "₹" + inr(last.amount) + (last.freq === "monthly" ? " / month" : "");
      plates(sum("plates"), last.kids, 60);
      $("#pay-amt").textContent = "₹" + inr(last.amount);
      const auto = $("#pm-autopay");
      if (auto) {
        if (last.freq === "monthly") { auto.checked = true; } else if (auto.checked) { $("#pm-upi").checked = true; }
        updPay();
      }
    });

    // occasion
    const occ = $("#occ-toggle");
    occ?.addEventListener("change", () => { $("#occ-fields").hidden = !occ.checked; });
    if (new URLSearchParams(location.search).get("occasion") && occ) { occ.checked = true; $("#occ-fields").hidden = false; }

    // field validation (every donation gets a receipt, so name, PAN and address are always required)
    const validate = (input, ok, msg) => {
      const f = input.closest(".field");
      const hint = $(".hint", f);
      if (hint && hint.dataset.base === undefined) hint.dataset.base = hint.textContent;
      const good = ok(input.value.trim());
      f.classList.toggle("invalid", !good && input.value !== "");
      f.classList.toggle("valid", good);
      if (hint) hint.textContent = !good && input.value !== "" ? msg : hint.dataset.base;
      return good;
    };
    const pan = $("#pan"), mob = $("#mobile"), email = $("#email"), nm = $("#name");
    pan?.addEventListener("input", () => { pan.value = pan.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10); validate(pan, v => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v), "PAN looks like ABCDE1234F"); });
    mob?.addEventListener("input", () => { mob.value = mob.value.replace(/\D/g, "").slice(0, 10); validate(mob, v => /^[6-9]\d{9}$/.test(v), "Enter a 10-digit mobile number"); });
    email?.addEventListener("input", () => validate(email, v => /^\S+@\S+\.\S+$/.test(v), "Check the email address"));
    const pin = $("#pin");
    pin?.addEventListener("input", () => { pin.value = pin.value.replace(/\D/g, "").slice(0, 6); validate(pin, v => /^[1-9]\d{5}$/.test(v), "PIN code is 6 digits"); });

    // OTP (demo)
    const otpBtn = $("#otp-btn"), otpRow = $("#otp-row");
    let verified = false;
    otpBtn?.addEventListener("click", () => {
      if (!/^[6-9]\d{9}$/.test(mob.value)) { toast("Enter your 10-digit mobile number first"); mob.focus(); return; }
      otpRow.hidden = false; $("#otp").focus();
      toast("Demo OTP sent: type any 4 digits");
    });
    $("#otp")?.addEventListener("input", e => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4);
      if (e.target.value.length === 4) {
        verified = true; otpRow.hidden = true;
        otpBtn.textContent = "Verified ✓"; otpBtn.disabled = true;
        mob.closest(".field").classList.add("valid");
        toast("Mobile verified. Your receipts will come to this number on WhatsApp.");
      }
    });

    // payment method
    const updPay = () => {
      const m = ($("input[name=pay]:checked") || {}).value;
      $("#upi-box").hidden = !(m === "upi" || m === "autopay");
      $("#autopay-note").hidden = m !== "autopay";
      $("#card-box").hidden = m !== "card";
    };
    $$("input[name=pay]").forEach(r => r.addEventListener("change", updPay));
    updPay();
    gf._render && gf._render();

    // submit → success
    gf.addEventListener("submit", e => {
      e.preventDefault();
      if (last.amount < MEAL) { toast("The smallest gift is ₹40, one meal"); return; }
      const need = (el, msg) => { if (el && !el.value.trim()) { toast(msg); el.focus(); return true; } return false; };
      if (nm.value.trim().split(/\s+/).length < 2) { toast("Please enter your full name, as on your PAN"); nm.focus(); return; }
      if (!/^[6-9]\d{9}$/.test(mob.value)) { toast("Please add a valid mobile number"); mob.focus(); return; }
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.value)) { toast("Please add your PAN. Every donation receives an 80G receipt"); pan.focus(); return; }
      if (need($("#addr1"), "Please add your flat or house number and building")) return;
      if (need($("#addr2"), "Please add your street and area")) return;
      if (need($("#city"), "Please add your city")) return;
      if (need($("#state"), "Please choose your state")) return;
      if (!/^[1-9]\d{5}$/.test(pin.value)) { toast("Please add your 6-digit PIN code"); pin.focus(); return; }
      if (!$("#consent").checked) { toast("Please agree to the privacy notice"); return; }
      const btn = $("#pay-btn");
      btn.disabled = true; btn.innerHTML = "Processing payment (demo)…";
      setTimeout(() => {
        const first = nm.value.trim().split(/\s+/)[0];
        const kidsWord = `${inr(last.kids)} ${last.kids === 1 ? t("calc.child") : t("calc.children")}`;
        const msg = t(last.freq === "monthly" ? "give.thanks_monthly" : "give.thanks_once", { kids: kidsWord });
        $("[data-r=thanks]").innerHTML = `${first}, ` + (lang === "en" ? msg.charAt(0).toLowerCase() + msg.slice(1) : msg);
        $("[data-r=name]").textContent = nm.value.trim();
        $("[data-r=pan]").textContent = pan.value.replace(/^(\w{2})\w{6}(\w{2})$/, "$1••••••$2");
        $("[data-r=addr]").textContent = `${$("#city").value.trim()}, ${$("#state").value} ${pin.value}`;
        $("[data-r=amount]").textContent = "₹" + inr(last.amount) + (last.freq === "monthly" ? " (monthly)" : "");
        $("[data-r=meals]").textContent = inr(last.kids) + " meals";
        $("[data-r=date]").textContent = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
        const receiptNo = "DEMO-" + String(Math.floor(Math.random() * 9000) + 1000);
        $("[data-r=no]").textContent = receiptNo;
        // Keep the visitor's own demo gift in this browser so "My account" can show it.
        try {
          const gifts = JSON.parse(localStorage.getItem("rb-demo-gifts") || "[]");
          gifts.unshift({ amount: last.amount, freq: last.freq, kids: last.kids, date: new Date().toISOString(), no: receiptNo });
          localStorage.setItem("rb-demo-gifts", JSON.stringify(gifts.slice(0, 20)));
        } catch (err) { /* storage unavailable: nothing to save */ }
        $("[data-r=mob]").textContent = "+91 ••••• " + mob.value.slice(-5);
        $("[data-r=wa-kids]").textContent = inr(last.kids);
        $("[data-r=wa-name]").textContent = first;
        $("#give-flow").hidden = true;
        $("#success").hidden = false;
        scrollTo({ top: $("#success").offsetTop - 90, behavior: reduced ? "auto" : "smooth" });
      }, 1300);
    });
    $("#again")?.addEventListener("click", () => location.reload());
  }

  /* ================= CSR proposal builder ================= */
  // Only ₹40-a-meal arithmetic. SCHOOL is the average partner school size:
  // 18,000+ children across 53 schools (Samachar Issue 88) ≈ 340.
  const bld = $("#builder");
  if (bld) {
    const SCHOOL = 340;
    const amt = $("#b-amount"), city = $("#b-city"), co = $("#b-company"), lbl = $("#b-amount-l");
    const P = k => $$(`[data-p="${k}"]`, bld);
    const set = (k, v) => P(k).forEach(el => el.textContent = v);
    const fmtCr = n => n >= 1e7 ? `₹${(n / 1e7).toFixed(n % 1e7 ? 2 : 0)} crore` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1).replace(/\.0$/, "")} lakh` : "₹" + inr(n);
    const steps = [SCHOOL * MEAL, 100000, 500000, 1000000, 2500000, 5000000, 10000000, 25000000, 50000000, 100000000];
    const upd = () => {
      const v = steps[+amt.value];
      const meals = Math.floor(v / MEAL);
      lbl.textContent = fmtCr(v);
      set("amount", fmtCr(v));
      set("meals", inr(meals));
      set("schooldays", inr(Math.floor(meals / SCHOOL)));
      set("company", co.value.trim() || "Your company");
      set("city", city.value);
      set("date", new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }));
      $$("[data-preset]", bld).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.preset === +amt.value)));
    };
    [amt, city, co].forEach(el => el.addEventListener("input", upd));
    $$("[data-preset]", bld).forEach(b => b.addEventListener("click", () => { amt.value = b.dataset.preset; upd(); }));
    $$("[data-tier]").forEach(b => b.addEventListener("click", () => { amt.value = b.dataset.tier; upd(); }));
    $("#b-print")?.addEventListener("click", () => {
      document.body.classList.add("printing-proposal");
      window.print();
      setTimeout(() => document.body.classList.remove("printing-proposal"), 500);
    });
    upd();
  }

  /* ================= Volunteer shifts ================= */
  const cal = $("#shift-cal");
  if (cal) {
    const list = $("#shift-list");
    // Kinds of shift only. Real places, times and seat counts come from the Volunteer Hub;
    // the demo never shows invented seat numbers or timings.
    const places = [
      ["School meal distribution", "A partner school in Mumbai"],
      ["Hospital meals", "Outside a Mumbai hospital"],
      ["Kitchen and packing", "Our Mumbai kitchen"]
    ];
    const days = [];
    const d = new Date();
    while (days.length < 14) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) days.push(new Date(d)); }
    let sel = 0;
    const draw = () => {
      cal.innerHTML = days.map((x, i) => `<button type="button" aria-pressed="${i === sel}"><small>${x.toLocaleDateString("en-IN", { weekday: "short" })}</small><b>${x.getDate()}</b></button>`).join("");
      $$("button", cal).forEach((b, i) => b.addEventListener("click", () => { sel = i; draw(); }));
      const day = days[sel];
      list.innerHTML = places.map(p => `<div class="shift"><div><b>${p[0]}</b><small>${p[1]}</small></div>
          <button type="button" class="btn btn-sm btn-primary" data-book="${p[0]}|${p[1]}">Book</button></div>`).join("");
      $$("[data-book]", list).forEach(b => b.addEventListener("click", () => {
        const [kind, where] = b.dataset.book.split("|");
        const when = day.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
        $("#shift-confirm").hidden = false;
        $("#sc-text").innerHTML = `✅ Request received: <b>${kind}</b>, ${when}. ${where}.<br>📍 We'll confirm the place, timing and dress code on WhatsApp, and remind you before your shift.`;
        b.textContent = "Booked ✓"; b.disabled = true;
        toast("Shift request sent (demo).");
      }));
    };
    draw();
  }

  /* ================= Ration drive kit ================= */
  const df = $("#drive-form");
  if (df) {
    const P = k => $(`[data-d="${k}"]`);
    const upd = () => {
      const fd = new FormData(df);
      const kg = +(fd.get("kg") || 0);
      P("name").textContent = fd.get("name") || "Your society's ration drive";
      P("place").textContent = fd.get("place") || "Your building, Mumbai";
      P("kg").textContent = inr(kg);
      const end = fd.get("end");
      P("end").textContent = end ? new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "long" }) : "the closing date";
      // A new drive starts at zero; the kitchen's weigh-in fills this in.
      P("got").textContent = "0";
      $("#drive-bar").style.width = "0";
    };
    df.addEventListener("input", upd);
    df.addEventListener("submit", e => { e.preventDefault(); toast("Drive page created (demo). Share it on WhatsApp to start collecting."); });
    upd();
  }

  /* ================= My account (only the visitor's own demo gifts) ================= */
  const acct = $("#acct");
  if (acct) {
    let gifts = [];
    try { gifts = JSON.parse(localStorage.getItem("rb-demo-gifts") || "[]"); } catch (err) { gifts = []; }
    const has = gifts.length > 0;
    $("#acct-empty").hidden = has;
    $("#acct-full").hidden = !has;
    if (has) {
      const meals = gifts.reduce((a, g) => a + (g.kids || 0), 0);
      const given = gifts.reduce((a, g) => a + (g.amount || 0), 0);
      const monthly = gifts.filter(g => g.freq === "monthly");
      const fmtDate = iso => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
      $("[data-a=meals]").textContent = inr(meals);
      $("[data-a=gifts]").textContent = inr(gifts.length);
      $("[data-a=given]").textContent = "₹" + inr(given);
      $("[data-a=monthly]").textContent = inr(monthly.length);
      $("[data-a=share]").textContent = `I've fed ${inr(meals)} ${meals === 1 ? "child" : "children"} with Roti Foundation Mumbai.`;
      $("[data-a=share-btn]").dataset.copy = `I've fed ${inr(meals)} ${meals === 1 ? "child" : "children"} with Roti Foundation Mumbai. ₹40 feeds a child: rotibankfoundation.org/give`;
      $("[data-a=receipts]").innerHTML = gifts.map(g => `<li><span>${fmtDate(g.date)} · ₹${inr(g.amount)}${g.freq === "monthly" ? " a month" : ""}<small>${g.no} · ${inr(g.kids)} meals · 80G</small></span><span class="pill">PDF</span></li>`).join("");
      const plan = $("#acct-plan");
      if (monthly.length) {
        plan.hidden = false;
        $("[data-a=plan]").textContent = `₹${inr(monthly[0].amount)} a month · ${inr(monthly[0].kids)} children`;
      }
    }
    $("#acct-clear")?.addEventListener("click", () => { localStorage.removeItem("rb-demo-gifts"); location.reload(); });
  }

  /* ================= Mumbai schools map ================= */
  $$(".mmap").forEach(box => {
    const svg = $(".mumbai-map", box), tip = $(".mm-tip", box), wrap = $(".mm-map", box);
    const pins = $$(".pin", svg), items = $$(".mm-list li", box);
    const clear = () => { pins.forEach(p => p.classList.remove("on")); items.forEach(i => i.classList.remove("on")); svg.classList.remove("dim"); tip.hidden = true; };
    const show = (i, scroll) => {
      clear();
      const pin = pins[i], item = items.find(li => li.dataset.i === String(i));
      if (!pin) return;
      pin.classList.add("on"); item?.classList.add("on");
      const [name, area] = pin.getAttribute("aria-label").split(/, (?=[^,]+$)/);
      tip.innerHTML = `${name}<small>${area}</small>`;
      const pr = pin.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      tip.style.left = Math.min(Math.max(pr.left - wr.left + pr.width / 2, 120), wr.width - 120) + "px";
      tip.style.top = (pr.top - wr.top + pr.height / 2) + "px";
      tip.hidden = false;
      if (scroll && item) item.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    };
    pins.forEach(p => {
      p.addEventListener("mouseenter", () => show(+p.dataset.i, true));
      p.addEventListener("focus", () => show(+p.dataset.i, true));
      p.addEventListener("click", () => show(+p.dataset.i, true));
    });
    items.forEach(li => {
      li.addEventListener("mouseenter", () => show(+li.dataset.i));
      li.addEventListener("focus", () => show(+li.dataset.i));
      li.addEventListener("click", () => show(+li.dataset.i));
    });
    $$("[data-area]", box).forEach(h => h.addEventListener("click", () => {
      clear(); svg.classList.add("dim");
      $$("li", h.parentElement).forEach(li => { li.classList.add("on"); pins[+li.dataset.i]?.classList.add("on"); });
    }));
    box.addEventListener("mouseleave", clear);
  });

  /* ================= Gallery filters ================= */
  const gal = $(".gallery");
  if (gal) {
    const btns = $$(".gal-filters [data-filter]");
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      $$("figure", gal).forEach(f => { f.hidden = b.dataset.filter !== "all" && f.dataset.cat !== b.dataset.filter; });
    }));
  }

  /* ================= Samachar cover fallback ================= */
  const coverFail = img => {
    const t = img.closest(".issue")?.querySelector("b")?.textContent || "";
    const ph = document.createElement("span");
    ph.className = "issue-ph"; ph.setAttribute("aria-hidden", "true");
    ph.innerHTML = "Roti Bank<br>Samachar<small></small>"; ph.querySelector("small").textContent = t;
    img.replaceWith(ph);
  };
  $$(".issue img").forEach(img => {
    if (img.complete && img.naturalWidth === 0) coverFail(img);
    else img.addEventListener("error", () => coverFail(img), { once: true });
  });

  /* ================= Samachar search ================= */
  const sq = $("#sam-q");
  if (sq) sq.addEventListener("input", () => {
    const q = sq.value.toLowerCase();
    $$(".issue").forEach(i => { i.hidden = q && !(i.textContent + " " + (i.closest(".sam-year")?.id || "")).toLowerCase().includes(q); });
    let any = false;
    $$(".sam-year").forEach(y => { const v = $$(".issue", y).some(i => !i.hidden); y.hidden = !v; any = any || v; });
    const e = $(".sam-empty"); if (e) e.hidden = any;
  });
})();
