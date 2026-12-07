/* Roti Bank (Roti Foundation Mumbai) website — site script. No dependencies. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MEAL = 40;     // one meal; used to show what a gift becomes, not as a minimum
  const MIN_GIFT = 1;  // any amount is welcome; ₹1 is the smallest payment Razorpay takes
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
  // English only at launch. When the switcher returns, read the saved choice again:
  // let lang = localStorage.getItem("rb-lang") || "en";
  let lang = "en";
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

    const render = (fromInput) => {
      const kids = Math.floor(state.amount / MEAL);
      chips.forEach(c => c.setAttribute("aria-pressed", String(+c.dataset.amt === state.amount)));
      segs.forEach(s => s.setAttribute("aria-pressed", String(s.dataset.freq === state.freq)));
      if (input && !fromInput) input.value = state.amount ? inr(state.amount) : "";
      if (freqIn) freqIn.value = state.freq;
      const kidsTxt = `${inr(kids)} ${kids === 1 ? t("calc.child") : t("calc.children")}`;
      if (out("children")) out("children").textContent = kids ? kidsTxt : state.amount ? t("calc.part") : "—";
      if (out("line")) out("line").textContent = !state.amount ? t("calc.min")
        : kids === 0 ? t("calc.part_line")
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
      if (state.amount < MIN_GIFT) { e.preventDefault(); toast(t("calc.min")); input?.focus(); return; }
      if (root.getAttribute("action")) {
        e.preventDefault();
        location.href = `${root.getAttribute("action")}?amount=${state.amount}`;
      }
    });
    document.addEventListener("rb:lang", () => render());
    root._calc = state;
    root._render = render;
    render();
  }
  $$("[data-calc]").forEach(r => new Calc(r));

  /* ================= GIVE PAGE ================= */
  // Payments run through Razorpay Checkout. The page never sees the secret key: it asks the
  // server for an order (api/create-order), opens Razorpay, then asks the server to check the
  // payment signature (api/verify-payment) before it says thank you.
  // build.py sets data-mode="demo" on preview builds (nothing is charged) and "live" with --live.
  // See docs/razorpay-integration.md.
  const PAY = {
    mode: document.documentElement.dataset.mode === "live" ? "live" : "demo",
    orderUrl: "/api/create-order",
    verifyUrl: "/api/verify-payment",
    checkoutJs: "https://checkout.razorpay.com/v1/checkout.js"
  };
  const gf = $("#give-form");
  if (gf) {
    const sum = k => $(`[data-sum="${k}"]`);
    let last = { amount: 1000, freq: "once", kids: 25, kidsTxt: "25 children" };
    gf.addEventListener("calc:change", e => {
      last = e.detail;
      // Under ₹40 there is no whole meal to count, so show the amount and what it goes towards.
      sum("kids").textContent = last.kids ? inr(last.kids) : "₹" + inr(last.amount);
      sum("kids-l").textContent = last.kids ? `${last.kids === 1 ? "child" : "children"} get a fresh, nutritious meal today` : t("calc.part_line");
      sum("amount").textContent = "₹" + inr(last.amount);
      sum("total").textContent = "₹" + inr(last.amount);
      plates(sum("plates"), last.kids, 60);
      const payAmt = $("#pay-amt");
      if (payAmt) payAmt.textContent = "₹" + inr(last.amount);
    });

    // field validation (name, PAN and address are needed for the 80G receipt)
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
    const pan = $("#pan"), mob = $("#mobile"), email = $("#email"), nm = $("#name"), pin = $("#pin");
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    pan?.addEventListener("input", () => { pan.value = pan.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10); validate(pan, v => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v), "PAN looks like ABCDE1234F"); });
    mob?.addEventListener("input", () => { mob.value = mob.value.replace(/\D/g, "").slice(-10); validate(mob, v => /^[6-9]\d{9}$/.test(v), "Enter a 10-digit mobile number"); });
    email?.addEventListener("input", () => validate(email, v => EMAIL_RE.test(v), "Check the email address"));
    pin?.addEventListener("input", () => { pin.value = pin.value.replace(/\D/g, "").slice(0, 6); validate(pin, v => /^[1-9]\d{5}$/.test(v), "PIN code is 6 digits"); });
    gf._render && gf._render();

    // Typing into a field clears its error; the checks above then run again (capture runs first).
    const clearErr = e => {
      const f = e.target.closest(".field, .check");
      if (!f || !f.classList.contains("invalid")) return;
      f.classList.remove("invalid");
      e.target.removeAttribute("aria-invalid");
      const h = $(".hint", f);
      if (h && h.dataset.base !== undefined) h.textContent = h.dataset.base;
    };
    gf.addEventListener("input", clearErr, true);
    gf.addEventListener("change", clearErr, true);

    const btn = $("#pay-btn"), msgEl = $("#pay-msg");
    const btnLabel = btn.innerHTML;
    const busy = on => {
      btn.disabled = on;
      btn.setAttribute("aria-busy", String(on));
      if (on) { btn.textContent = "Opening secure payment…"; return; }
      btn.innerHTML = btnLabel;
      $("#pay-amt").textContent = "₹" + inr(last.amount);
    };
    const say = (html, kind = "error") => { msgEl.innerHTML = html; msgEl.dataset.kind = kind; msgEl.hidden = !html; };
    const val = id => ($("#" + id)?.value || "").trim();

    const donor = () => ({
      amount: last.amount,
      name: nm.value.trim(),
      email: email.value.trim(),
      phone: mob.value,
      pan: pan.value,
      address: [val("addr").split(/\s*\n\s*/).join(", "), val("city"), pin.value].filter(Boolean).join(", ")
    });

    const thankYou = (ref, d) => {
      const first = d.name.split(/\s+/)[0];
      const kidsWord = `${inr(last.kids)} ${last.kids === 1 ? t("calc.child") : t("calc.children")}`;
      const msg = last.kids ? t("give.thanks_once", { kids: kidsWord }) : t("give.thanks_part");
      $("[data-r=thanks]").innerHTML = `${first.replace(/[<>&"]/g, "")}, ` + (lang === "en" ? msg.charAt(0).toLowerCase() + msg.slice(1) : msg);
      $("[data-r=name]").textContent = d.name;
      $("[data-r=email]").textContent = d.email;
      $("[data-r=amount]").textContent = "₹" + inr(d.amount);
      $("[data-r=meals]").textContent = last.kids ? inr(last.kids) + (last.kids === 1 ? " meal" : " meals") : t("calc.part");
      $("[data-r=date]").textContent = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
      $("[data-r=no]").textContent = ref;
      $("#give-flow").hidden = true;
      $("#success").hidden = false;
      scrollTo({ top: $("#success").offsetTop - 90, behavior: reduced ? "auto" : "smooth" });
      $("#success .success")?.focus({ preventScroll: true });
    };

    const loadCheckout = () => window.Razorpay ? Promise.resolve() : new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = PAY.checkoutJs; s.onload = ok; s.onerror = () => fail(new Error("checkout.js"));
      document.head.appendChild(s);
    });
    const postJSON = async (url, body) => {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(data.error || `HTTP ${r.status}`), { data });
      return data;
    };
    const BANK = ' You can also give by <a href="#bank">bank transfer</a>.';

    const payLive = async d => {
      busy(true);
      let order;
      try {
        await loadCheckout();
        order = await postJSON(PAY.orderUrl, d);
      } catch (err) {
        busy(false);
        say("Online payment isn’t available right now, and no money was taken. Please try again in a few minutes." + BANK);
        return;
      }
      const rzp = new window.Razorpay({
        key: order.key_id,
        order_id: order.order_id,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Roti Foundation Mumbai",
        description: last.kids ? `${inr(last.kids)} ${last.kids === 1 ? "meal" : "meals"} · Roti Bank` : "Towards a child’s meal · Roti Bank",
        image: location.origin + "/assets/img/logo.webp",
        prefill: { name: d.name, email: d.email, contact: "+91" + d.phone },
        notes: { purpose: "Donation" },
        theme: { color: "#2453E0" },
        handler: async resp => {
          say("Confirming your payment…", "info");
          try {
            await postJSON(PAY.verifyUrl, resp);
            say("");
            thankYou(resp.razorpay_payment_id, d);
          } catch (err) {
            busy(false);
            say(`We couldn’t confirm this payment on our side. If money has left your account, please don’t pay again: email <a href="mailto:teamrotibank@gmail.com">teamrotibank@gmail.com</a> with your payment ID <b>${String(resp.razorpay_payment_id || "").replace(/[^\w-]/g, "")}</b> and we’ll sort it out.`);
          }
        },
        modal: {
          ondismiss: () => { busy(false); if (msgEl.dataset.kind !== "error") say("Payment window closed. No money was taken.", "info"); }
        }
      });
      rzp.on("payment.failed", r => {
        const why = (r && r.error && r.error.description) || "The payment didn’t go through.";
        say(`${why.replace(/[<>&]/g, "")} No money was taken. You can try again, or use another method.` + BANK);
      });
      say("");
      rzp.open();
    };

    const payDemo = d => {
      busy(true);
      setTimeout(() => thankYou("DEMO-" + String(Math.floor(Math.random() * 9000) + 1000), d), 1100);
    };

    gf.addEventListener("submit", e => {
      e.preventDefault();
      say("");
      // Show the problem under the field itself (not only in a toast), then take the donor there.
      const stop = (el, msg) => {
        const f = el?.closest(".field, .check");
        if (f) {
          f.classList.add("invalid");
          let h = $(".hint", f);
          if (!h && f.classList.contains("field")) { h = document.createElement("p"); h.className = "hint"; f.appendChild(h); }
          if (h) {
            if (h.dataset.base === undefined) h.dataset.base = h.textContent;
            h.textContent = msg;
            if (!h.id && el.id) { h.id = el.id + "-hint"; el.setAttribute("aria-describedby", h.id); }
          }
          el.setAttribute("aria-invalid", "true");
        }
        toast(msg);
        el?.focus();
      };
      if (last.amount < MIN_GIFT) return stop($("input[name=amount]", gf), t("calc.min"));
      if (nm.value.trim().split(/\s+/).length < 2) return stop(nm, "Please enter your full name, as on your PAN");
      if (!/^[6-9]\d{9}$/.test(mob.value)) return stop(mob, "Please add a valid 10-digit mobile number");
      if (!EMAIL_RE.test(email.value.trim())) return stop(email, "Please add your email, so we can send your 80G receipt");
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.value)) return stop(pan, "Please add your PAN, so we can issue your 80G receipt");
      if (val("addr").length < 6) return stop($("#addr"), "Please add your address: flat or house number, building and area");
      if (!val("city")) return stop($("#city"), "Please add your city");
      if (!/^[1-9]\d{5}$/.test(pin.value)) return stop(pin, "Please add your 6-digit PIN code");
      if (!$("#consent").checked) return stop($("#consent"), "Please tick the box to agree to how we use your details");
      const d = donor();
      PAY.mode === "live" ? payLive(d) : payDemo(d);
    });
    $("#again")?.addEventListener("click", () => location.reload());
  }

  /* A link to a question (e.g. /give#refunds) opens its answer */
  const openHash = () => {
    const d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (d && d.tagName === "DETAILS") { d.open = true; d.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }); }
  };
  addEventListener("hashchange", openHash);
  openHash();

  /* ---------------- forms that email the team ---------------- */
  // form[data-send] posts to api/send-form, which emails the team. If email isn't set up there
  // (or the network fails), a form with data-mailto opens the visitor's email app instead.
  const mailtoForm = f => {
    const lines = $$("input, select, textarea", f).filter(el => el.name !== "company" && (el.type === "checkbox" || el.type === "radio" ? el.checked : el.value.trim())).map(el => {
      const label = el.type === "checkbox" || el.type === "radio" ? el.closest("fieldset")?.querySelector("legend") : el.id && $(`label[for="${el.id}"]`, f);
      return `${label ? label.textContent.trim() : el.name}: ${el.value.trim()}`;
    });
    location.href = `mailto:${f.dataset.mailto}?subject=${encodeURIComponent(f.dataset.subject || "")}&body=${encodeURIComponent(lines.join("\n"))}`;
  };
  $$("form[data-send], form[data-mailto]").forEach(f => f.addEventListener("submit", async e => {
    e.preventDefault();
    const out = $(".form-msg", f), btn = $("[type=submit]", f), label = btn.innerHTML;
    const show = (msg, kind) => { if (!out) return toast(msg); out.textContent = msg; out.dataset.kind = kind; out.hidden = false; };
    if (out) out.hidden = true;
    if (!f.reportValidity()) return;
    // data-one-of="email,whatsapp": at least one of these fields must be filled in
    const oneOf = (f.dataset.oneOf || "").split(",").filter(Boolean).map(n => f.elements[n]).filter(Boolean);
    if (oneOf.length && !oneOf.some(el => el.value.trim())) { show("Please add an email address or a WhatsApp number.", "error"); oneOf[0].focus(); return; }
    if (!f.dataset.send) return mailtoForm(f);
    const body = { form: f.dataset.send };
    new FormData(f).forEach((v, k) => { body[k] = k in body ? [].concat(body[k], v) : v; });
    $$("input[type=checkbox]", f).forEach(c => { if (c.name && !(c.name in body)) body[c.name] = []; });
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      const r = await fetch("/api/send-form", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { f.reset(); show(f.dataset.done || "Thank you. It reached our team.", "ok"); }
      else if (r.status === 400 && j.error) show(j.error, "error");
      // 503: this server doesn't send email (yet). The visitor's own email app takes over, calmly.
      else if (r.status === 503 && f.dataset.mailto) { show("Your email app should open with your details filled in. Please press send there, and it will reach our team.", "info"); mailtoForm(f); }
      else throw new Error(j.error || `HTTP ${r.status}`);
    } catch {
      // Never fail silently: say so, and offer the visitor's own email app with everything filled in.
      show("This didn’t reach us. " + (f.dataset.mailto ? "Your email app should open with your details: please press send there. " : "")
        + "You can also write to teamrotibank@gmail.com or call +91 86555 80001.", "error");
      if (f.dataset.mailto) mailtoForm(f);
    } finally {
      btn.disabled = false; btn.innerHTML = label;
    }
  }));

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
