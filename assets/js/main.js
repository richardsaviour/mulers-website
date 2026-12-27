/* MULERS — site behaviour. No dependencies. */
(() => {
  "use strict";
  const cfg = window.MULERS_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- config into the page ---------- */
  const priceText = typeof cfg.price === "number" && cfg.price > 0
    ? "₦" + cfg.price.toLocaleString("en-NG")
    : "Price soon";
  $$("[data-price]").forEach(el => (el.textContent = priceText));
  if (cfg.colourName) $$("[data-colour]").forEach(el => (el.textContent = cfg.colourName));
  $$("[data-year]").forEach(el => (el.textContent = new Date().getFullYear()));

  /* ---------- light / dark theme ---------- */
  const root = document.documentElement;
  const themeBtn = $("[data-theme-toggle]");
  const themeMeta = $('meta[name="theme-color"]');
  const applyTheme = (t, save) => {
    root.dataset.theme = t;
    if (themeMeta) themeMeta.content = t === "dark" ? "#0B0B0C" : "#ffffff";
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
    if (save) { try { localStorage.setItem("mulers-theme", t); } catch (e) {} }
  };
  applyTheme(root.dataset.theme === "dark" ? "dark" : "light", false);
  themeBtn?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true));
  // follow the phone/computer setting until the visitor picks one
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", e => {
    let saved = null; try { saved = localStorage.getItem("mulers-theme"); } catch (_) {}
    if (!saved) applyTheme(e.matches ? "dark" : "light", false);
  });

  /* ---------- intro film ---------- */
  const intro = $(".intro");
  const film = $("[data-intro]");
  const filmBtn = $("[data-intro-toggle]");
  if (intro && film) {
    if (window.matchMedia("(max-width: 699px)").matches) film.poster = "assets/video/hero-square-poster.webp";
    let userPaused = false;
    const setPaused = paused => {
      intro.classList.toggle("is-paused", paused);
      filmBtn?.setAttribute("aria-label", paused ? "Play video" : "Pause video");
    };
    const play = () => { const p = film.play(); if (p && p.catch) p.catch(() => setPaused(true)); };
    if (reduce) { film.removeAttribute("autoplay"); film.pause(); userPaused = true; setPaused(true); }
    filmBtn?.addEventListener("click", () => {
      if (film.paused) { userPaused = false; play(); setPaused(false); }
      else { userPaused = true; film.pause(); setPaused(true); }
    });
    // save battery: pause while scrolled out of view
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => {
      if (userPaused) return;
      if (e.isIntersecting) play(); else film.pause();
    }, { threshold: 0.15 }).observe(intro);
  }

  /* ---------- nav border on scroll ---------- */
  const nav = $(".nav");
  const onScroll = () => nav && nav.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- hero: tilt + parallax ---------- */
  const stage = $("[data-stage]");
  const shoe = $("[data-tilt]");
  const word = $("[data-parallax]");
  if (stage && shoe && !reduce) {
    let tx = 0, ty = 0, cx = 0, cy = 0, scrollY = 0, raf = 0;
    const render = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      shoe.style.transform = `rotateY(${cx * 18}deg) rotateX(${-cy * 12}deg) translate3d(${cx * 14}px, ${cy * 10}px, 0)`;
      if (word) word.style.transform =
        `translate(calc(-50% + ${-cx * 30 - scrollY * 0.35}px), calc(-50% + ${-cy * 16}px))`;
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(render);
      else raf = 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(render); };
    shoe.style.transition = "none";
    if (finePointer) {
      stage.addEventListener("pointermove", e => {
        const r = stage.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        kick();
      });
      stage.addEventListener("pointerleave", () => { tx = 0; ty = 0; kick(); });
    } else if ("DeviceOrientationEvent" in window && typeof DeviceOrientationEvent.requestPermission !== "function") {
      // Android & co: tilt the phone to tilt the shoe. (iOS needs a permission prompt; we skip it.)
      window.addEventListener("deviceorientation", e => {
        if (e.gamma == null) return;
        tx = Math.max(-1, Math.min(1, e.gamma / 30));
        ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
        kick();
      }, { passive: true });
    }
    window.addEventListener("scroll", () => {
      scrollY = Math.min(window.scrollY, 900);
      kick(); // render always paints at least one frame
    }, { passive: true });
  }

  /* hotspots: tap to toggle on touch */
  $$(".hotspot").forEach(h => h.addEventListener("click", () => {
    const open = !h.classList.contains("is-open");
    $$(".hotspot.is-open").forEach(o => o.classList.remove("is-open"));
    h.classList.toggle("is-open", open);
  }));

  /* ---------- reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add("is-in"));

  /* ---------- sticky buy bar ---------- */
  const buybar = $("[data-buybar]");
  const heroBuy = $(".hero__buy");
  const orderSec = $("#order");
  if (buybar && heroBuy && "IntersectionObserver" in window) {
    let heroVisible = true, footerVisible = false;
    const sync = () => buybar.classList.toggle("is-visible", !heroVisible && !footerVisible);
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting || e.boundingClientRect.top > 0; sync(); }).observe(heroBuy);
    const foot = $(".footer");
    if (foot) new IntersectionObserver(([e]) => { footerVisible = e.isIntersecting; sync(); }).observe(foot);
  }

  /* ---------- angle viewer ---------- */
  const viewer = $("[data-viewer]");
  if (viewer) {
    const imgs = $$("img", viewer);
    const tabs = $$(".viewer__tabs button");
    let idx = Math.max(0, imgs.findIndex(i => i.classList.contains("is-active")));
    const show = n => {
      n = (n + imgs.length) % imgs.length;
      if (n === idx) return;
      const prev = imgs[idx];
      prev.classList.remove("is-active");
      prev.classList.add("is-leaving");
      setTimeout(() => prev.classList.remove("is-leaving"), 500);
      imgs[n].classList.add("is-active");
      tabs.forEach((t, i) => t.setAttribute("aria-pressed", String(i === n)));
      idx = n;
    };
    tabs.forEach((t, i) => t.addEventListener("click", () => show(i)));
    viewer.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") { show(idx + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { show(idx - 1); e.preventDefault(); }
    });
    let startX = null;
    viewer.addEventListener("pointerdown", e => { startX = e.clientX; });
    viewer.addEventListener("pointerup", e => {
      if (startX == null) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
      startX = null;
    });
    viewer.addEventListener("pointercancel", () => (startX = null));
  }

  /* ---------- checkout ---------- */
  const dlg = $("[data-checkout]");
  if (!dlg) return;
  const form = $("[data-form]", dlg);
  const stepForm = $('[data-step="form"]', dlg);
  const stepDone = $('[data-step="done"]', dlg);
  const sizesBox = $("[data-sizes]", dlg);
  const errSize = $('[data-err="size"]', dlg);
  const errForm = $('[data-err="form"]', dlg);
  const submitBtn = $('button[type="submit"]', form);

  (cfg.sizes || []).forEach(s => {
    const label = document.createElement("label");
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "size", value: s });
    const span = document.createElement("span");
    span.textContent = s.replace(/^EU\s*/, "");
    label.title = s;
    label.append(input, span);
    sizesBox.append(label);
  });
  const legend = $("legend", dlg);
  if (legend && (cfg.sizes || [])[0]?.startsWith("EU")) legend.textContent = "Size (EU)";

  const setStep = name => {
    stepForm.hidden = name !== "form";
    stepDone.hidden = name !== "done";
  };
  const open = () => {
    setStep("form");
    errSize.hidden = errForm.hidden = true;
    errForm.textContent = "Please fill in every field.";
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    document.documentElement.style.overflow = "hidden";
  };
  const close = () => { dlg.open && dlg.close(); };
  dlg.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); }); // click on backdrop
  $$("[data-buy]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); open(); }));
  $("[data-close]", dlg)?.addEventListener("click", close);

  const code = () => {
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
    const buf = new Uint32Array(5);
    crypto.getRandomValues(buf);
    return "MLR-" + Array.from(buf, n => A[n % A.length]).join("");
  };
  const done = (title, text, orderCode = "") => {
    $("[data-done-title]", dlg).textContent = title;
    $("[data-done-text]", dlg).textContent = text;
    $("[data-done-code]", dlg).textContent = orderCode;
    setStep("done");
    $("[data-close]", dlg).focus();
  };

  let paystackLoading = null;
  const loadPaystack = () => paystackLoading ||= new Promise((res, rej) => {
    if (window.PaystackPop) return res();
    const s = Object.assign(document.createElement("script"), { src: "https://js.paystack.co/v1/inline.js", async: true });
    s.onload = res;
    s.onerror = () => { paystackLoading = null; rej(new Error("Paystack failed to load")); };
    document.head.append(s);
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    let ok = true;
    errSize.hidden = !!data.size;
    if (!data.size) ok = false;
    $$("input[required]", form).forEach(inp => {
      const bad = !inp.value.trim() || (inp.type === "email" && !/^\S+@\S+\.\S+$/.test(inp.value));
      inp.setAttribute("aria-invalid", String(bad));
      if (bad) ok = false;
    });
    errForm.hidden = ok || !data.size;
    if (!ok) {
      const first = !data.size ? $("input[name=size]", form) : $('[aria-invalid="true"]', form);
      first?.focus();
      return;
    }

    const price = Number(cfg.price);
    if (!cfg.paystackPublicKey || !(price > 0)) {
      done("Almost there",
        "Online checkout is being switched on right now. Please check back very soon — your size and details will be needed again when it goes live.");
      return;
    }

    const ref = code();
    submitBtn.disabled = true;
    try {
      await loadPaystack();
      const handler = window.PaystackPop.setup({
        key: cfg.paystackPublicKey,
        email: data.email.trim(),
        amount: Math.round(price * 100),
        currency: cfg.currency || "NGN",
        ref,
        metadata: {
          order_code: ref,
          custom_fields: [
            ["Size", data.size], ["Name", data.name], ["Phone", data.phone],
            ["Address", data.address], ["City", data.city], ["State", data.state],
          ].map(([display_name, value]) => ({
            display_name, variable_name: display_name.toLowerCase(), value: String(value).trim(),
          })),
        },
        callback: resp => {
          done("Payment received",
            "Thank you. Keep this order code — we'll call you on " + data.phone.trim() +
            " to confirm your address before our rider heads out.", resp.reference || ref);
        },
        onClose: () => { submitBtn.disabled = false; },
      });
      handler.openIframe();
    } catch (err) {
      errForm.textContent = "We couldn't reach Paystack. Check your connection and try again.";
      errForm.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });
})();
