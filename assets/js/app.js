(function () {
  "use strict";

  const D = window.DISHA;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const money = (n) => n.toLocaleString("en-US");

  /* ---------- WhatsApp ---------- */
  const waLink = (text) => "https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(text);
  const generalMsg = "أهلاً " + D.brand + " 👑\nعايز أستفسر عن المنتجات المتاحة والأسعار.";

  function wireStaticWa() {
    $$("[data-wa]").forEach((a) => {
      if (a.dataset.wa === "general") {
        a.href = waLink(generalMsg);
      }
    });
  }

  /* ---------- Products ---------- */
  const byId = (id) => D.products.find((p) => p.id === id);
  const grid = $("#grid");
  let filter = "all";

  function cardHTML(p) {
    const cat = D.categories[p.cat] || "";
    return (
      '<article class="card" data-id="' + p.id + '">' +
        '<div class="card__media">' +
          '<img src="' + p.img + '" alt="' + p.name + '" width="900" height="1125" loading="lazy">' +
          (p.tag ? '<span class="card__tag">' + p.tag + "</span>" : "") +
          '<button class="card__quick" data-open="' + p.id + '" aria-label="تفاصيل ' + p.name + '">تفاصيل</button>' +
        "</div>" +
        '<div class="card__body">' +
          '<p class="card__cat">' + cat + "</p>" +
          '<h3 class="card__name">' + p.name + "</h3>" +
          '<div class="card__foot">' +
            '<div class="card__price">' + (p.compare ? "<s>" + money(p.compare) + "</s>" : "") +
              "<b>" + money(p.price) + "</b> <span>ج.م</span></div>" +
            '<button class="card__add" data-add="' + p.id + '" aria-label="ضيف ' + p.name + ' للسلة">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2"/></svg>' +
            "</button>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function render() {
    const list = filter === "all" ? D.products : D.products.filter((p) => p.cat === filter);
    grid.innerHTML = list.map(cardHTML).join("");
    observeReveal();
  }

  /* ---------- Filters ---------- */
  $("#filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    filter = btn.dataset.filter;
    $$("#filters .chip").forEach((c) => {
      const on = c === btn;
      c.classList.toggle("is-on", on);
      c.setAttribute("aria-selected", on ? "true" : "false");
    });
    render();
  });

  $$(".cat").forEach((a) => {
    a.addEventListener("click", () => {
      const cat = a.dataset.cat;
      const btn = $('#filters [data-filter="' + cat + '"]');
      if (btn) btn.click();
    });
  });

  /* ---------- Cart ---------- */
  const KEY = "disha-cart-v1";
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter((l) => byId(l.id) && l.qty > 0);

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} };
  const count = () => cart.reduce((n, l) => n + l.qty, 0);
  const total = () => cart.reduce((n, l) => n + byId(l.id).price * l.qty, 0);

  function addToCart(id, silent) {
    const line = cart.find((l) => l.id === id);
    if (line) line.qty += 1; else cart.push({ id: id, qty: 1 });
    save(); syncCart();
    if (!silent) toast("تمت الإضافة للسلة ✓");
  }

  function setQty(id, qty) {
    const line = cart.find((l) => l.id === id);
    if (!line) return;
    line.qty = qty;
    if (line.qty <= 0) cart = cart.filter((l) => l.id !== id);
    save(); syncCart();
  }

  function syncCart() {
    const n = count();
    $("#cartCount").textContent = n;
    $("#cartCount").classList.toggle("is-live", n > 0);
    $("#drawerCount").textContent = n;

    const items = $("#cartItems");
    const empty = $("#cartEmpty");
    const foot = $("#cartFoot");

    if (!cart.length) {
      items.innerHTML = "";
      empty.hidden = false;
      foot.hidden = true;
      return;
    }
    empty.hidden = true;
    foot.hidden = false;
    items.innerHTML = cart.map((l) => {
      const p = byId(l.id);
      return (
        '<div class="line" data-line="' + p.id + '">' +
          '<img src="' + p.img + '" alt="' + p.name + '" width="80" height="100" loading="lazy">' +
          '<div class="line__info">' +
            '<p class="line__name">' + p.name + "</p>" +
            '<p class="line__price">' + money(p.price) + " ج.م</p>" +
            '<div class="qty">' +
              '<button data-qty="-" data-id="' + p.id + '" aria-label="تقليل">−</button>' +
              "<span>" + l.qty + "</span>" +
              '<button data-qty="+" data-id="' + p.id + '" aria-label="زيادة">+</button>' +
            "</div>" +
          "</div>" +
          '<button class="line__del" data-del="' + p.id + '" aria-label="حذف">×</button>' +
        "</div>"
      );
    }).join("");
    $("#cartTotal").textContent = money(total());
  }

  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    if (add) { addToCart(add.dataset.add); return; }

    const q = e.target.closest("[data-qty]");
    if (q) {
      const line = cart.find((l) => l.id === q.dataset.id);
      if (line) setQty(q.dataset.id, line.qty + (q.dataset.qty === "+" ? 1 : -1));
      return;
    }
    const del = e.target.closest("[data-del]");
    if (del) { setQty(del.dataset.del, 0); return; }

    const open = e.target.closest("[data-open]");
    if (open) { openModal(open.dataset.open); return; }

    if (e.target.closest("[data-close-drawer]")) { closeDrawer(); return; }
  });

  /* ---------- Drawer ---------- */
  const drawer = $("#drawer");
  const overlay = $("#overlay");

  function openDrawer() {
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("is-on"));
    document.body.classList.add("is-locked");
  }
  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    overlay.classList.remove("is-on");
    setTimeout(() => { overlay.hidden = true; }, 260);
    document.body.classList.remove("is-locked");
  }
  $("#cartBtn").addEventListener("click", openDrawer);
  $("#drawerClose").addEventListener("click", closeDrawer);
  overlay.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeDrawer(); closeModal(); }
  });

  /* ---------- Checkout ---------- */
  const form = $("#checkout");
  const cartBody = $("#cartBody");
  const cartFoot = $("#cartFoot");

  $("#toCheckout").addEventListener("click", () => {
    cartBody.hidden = true;
    cartFoot.hidden = true;
    form.hidden = false;
    drawer.classList.add("is-checkout");
    drawer.scrollTop = 0;
  });
  $("#checkoutBack").addEventListener("click", () => {
    form.hidden = true;
    cartBody.hidden = false;
    cartFoot.hidden = !cart.length;
    drawer.classList.remove("is-checkout");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!cart.length) return;
    const fd = new FormData(form);
    const name = (fd.get("name") || "").toString().trim();
    const phone = (fd.get("phone") || "").toString().trim();
    const gov = (fd.get("gov") || "").toString().trim();
    const address = (fd.get("address") || "").toString().trim();
    const note = (fd.get("note") || "").toString().trim();

    if (name.length < 3) { toast("اكتب الاسم بالكامل"); form.name.focus(); return; }
    if (!/^01[0-9]{9}$/.test(phone.replace(/[^0-9]/g, ""))) { toast("اكتب رقم موبايل مصري صحيح (11 رقم)"); form.phone.focus(); return; }
    if (!gov) { toast("اختار المحافظة"); form.gov.focus(); return; }
    if (address.length < 8) { toast("اكتب العنوان بالتفصيل"); form.address.focus(); return; }

    const lines = cart.map((l) => {
      const p = byId(l.id);
      return "• " + p.name + " × " + l.qty + " = " + money(p.price * l.qty) + " ج.م";
    }).join("\n");

    const msg =
      "أوردر جديد من موقع " + D.brand + " 👑\n\n" +
      lines + "\n\n" +
      "الإجمالي: " + money(total()) + " ج.م\n" +
      "الشحن: يتحدد حسب المحافظة\n\n" +
      "الاسم: " + name + "\n" +
      "الموبايل: " + phone + "\n" +
      "المحافظة: " + gov + "\n" +
      "العنوان: " + address +
      (note ? "\nملاحظات: " + note : "");

    window.open(waLink(msg), "_blank");
    toast("فتحنا واتساب — ابعت الرسالة وهنأكد معاك ✓");
    form.reset();
    cart = [];
    save(); syncCart();
    setTimeout(() => {
      form.hidden = true;
      cartBody.hidden = false;
      cartFoot.hidden = true;
      drawer.classList.remove("is-checkout");
      closeDrawer();
    }, 900);
  });

  /* ---------- Modal ---------- */
  const modal = $("#modal");
  let modalId = null;

  function openModal(id) {
    const p = byId(id);
    if (!p) return;
    modalId = id;
    $("#modalImg").src = p.img;
    $("#modalImg").alt = p.name;
    $("#modalCat").textContent = D.categories[p.cat] || "";
    $("#modalTitle").textContent = p.name;
    $("#modalDesc").textContent = p.desc;
    $("#modalPrice").textContent = money(p.price);
    $("#modalWa").href = waLink("أهلاً " + D.brand + " 👑\nعايز أستفسر عن: " + p.name + " (" + money(p.price) + " ج.م)");
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add("is-on"));
    document.body.classList.add("is-locked");
  }
  function closeModal() {
    modal.classList.remove("is-on");
    setTimeout(() => { modal.hidden = true; }, 220);
    if (!drawer.classList.contains("is-open")) document.body.classList.remove("is-locked");
  }
  $("#modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  $("#modalAdd").addEventListener("click", () => {
    if (modalId) addToCart(modalId);
    closeModal();
    setTimeout(openDrawer, 240);
  });

  /* ---------- Toast ---------- */
  let toastT;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("is-on"), 2400);
  }

  /* ---------- Header / menu ---------- */
  const header = $("#header");
  const onScroll = () => header.classList.toggle("is-stuck", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $("#burger");
  const nav = $("#nav");
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    burger.classList.toggle("is-on", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      nav.classList.remove("is-open");
      burger.classList.remove("is-on");
      burger.setAttribute("aria-expanded", "false");
    }
  });

  /* ---------- Reveal ---------- */
  let io = null;
  function observeReveal() {
    if (!("IntersectionObserver" in window)) {
      $$(".card, .cat, .why__card").forEach((el) => el.classList.add("is-in"));
      return;
    }
    if (!io) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    }
    $$(".card, .cat, .why__card, .offer__media, .offer__copy, .contact__card").forEach((el) => {
      if (!el.classList.contains("is-in")) io.observe(el);
    });
  }

  /* ---------- Boot ---------- */
  $("#year").textContent = new Date().getFullYear();
  wireStaticWa();
  render();
  syncCart();
  observeReveal();

  window.addEventListener("load", () => {
    const pre = $("#preloader");
    if (pre) setTimeout(() => pre.classList.add("is-done"), 260);
  });
  setTimeout(() => { const pre = $("#preloader"); if (pre) pre.classList.add("is-done"); }, 2200);

  /* ---------- Remote catalog (Supabase, managed from the admin panel) ---------- */
  function applyRemote(list) {
    if (!Array.isArray(list) || !list.length) return;
    D.products.length = 0;
    list.forEach((p) => D.products.push({
      id: p.id, name: p.name, cat: p.cat, price: Number(p.price) || 0,
      compare: Number(p.compare) || 0, tag: p.tag || "", desc: p.desc || "", img: p.img || ""
    }));
    cart = cart.filter((l) => byId(l.id) && l.qty > 0);
    save();
    wireStaticWa();
    render();
    syncCart();
  }

  function loadCatalog() {
    const cfg = window.DISHA_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
    const url = cfg.supabaseUrl.replace(/\/$/, "") +
      "/rest/v1/products?select=*&order=position.asc,created_at.asc";
    fetch(url, {
      headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + cfg.supabaseAnonKey },
      cache: "no-store"
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(applyRemote)
      .catch(() => {});
  }
  loadCatalog();
})();
