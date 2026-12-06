(() => {
  const cartKey = "cacao-co-cart-v1";
  let cartQuantities = null;
  let cartQuantitiesPromise = null;
  let motionObserver = null;

  function safeImageUrl(value) {
    try {
      const image = String(value || "").trim();
      if (!image) return "";
      const url = new URL(image);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  }

  function safeLink(value) {
    const link = String(value || "").trim();
    if (/^(https?:\/\/|\/|\.\/|#|[a-z0-9_-]+\.html(?:[?#].*)?$)/i.test(link) && !/^javascript:/i.test(link)) return link;
    return "shop.html";
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  const getProducts = () => window.CacaoDB.getProducts();
  const saveProduct = (product) => window.CacaoDB.saveProduct(product);
  const deleteProduct = (id) => window.CacaoDB.deleteProduct(id);
  const getBanner = () => window.CacaoDB.getBanner();
  const saveBanner = (banner) => window.CacaoDB.saveBanner(banner);

  function formatPrice(price) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(price));
  }

  function getInitialCartQuantity(productId) {
    const id = String(productId);
    return cartQuantities?.get(id) ?? getCart().find((item) => item.id === id)?.quantity ?? 0;
  }

  function quantityControlContents(name, quantity) {
    const safeName = escapeHtml(name);
    if (quantity === 0) {
      return `<button class="cart-control-button cart-control-add" type="button" data-cart-action="increment" aria-label="Add ${safeName} to bag">+</button>`;
    }
    return `<button class="cart-control-button" type="button" data-cart-action="decrement" aria-label="Remove one ${safeName}">−</button>
      <span class="cart-quantity" aria-live="polite">${quantity}</span>
      <button class="cart-control-button" type="button" data-cart-action="increment" aria-label="Add one ${safeName}"${quantity >= 99 ? " disabled" : ""}>+</button>`;
  }

  function quantityControl(product, variant = "card") {
    const quantity = getInitialCartQuantity(product.id);
    const variantClass = variant === "detail" ? " cart-control-detail" : "";
    return `<div class="cart-control${variantClass}${quantity ? " is-added" : ""}" data-cart-control data-product-id="${escapeHtml(product.id)}" data-product-name="${escapeHtml(product.name)}" data-quantity="${quantity}" role="group" aria-label="${escapeHtml(product.name)} quantity">
      ${quantityControlContents(product.name, quantity)}
    </div>`;
  }

  function productCard(product) {
    const image = safeImageUrl(product.image);
    return `<article class="product-card">
      <a class="product-image-link" href="product.html?id=${encodeURIComponent(product.id)}">
        <div class="product-image-wrap"><img class="product-image" src="${escapeHtml(image)}" alt="${escapeHtml(product.name)} chocolate" loading="lazy">${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ""}</div>
      </a>
      <div class="product-meta"><div><a class="product-name" href="product.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name)}</a><span class="product-category">${escapeHtml(product.category)} · ${escapeHtml(product.size)}</span></div><span class="product-price">${formatPrice(product.price)}</span></div>
      ${quantityControl(product)}
    </article>`;
  }

  function getCart() {
    const saved = localStorage.getItem(cartKey);
    if (saved === null) return [];
    const items = JSON.parse(saved);
    return Array.isArray(items) ? items.filter((item) =>
      item && typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99
    ) : [];
  }

  async function getBagItems() {
    const databaseItems = await window.CacaoDB.getCartItems();
    if (databaseItems !== null) {
      const guestItems = getCart();
      if (!guestItems.length) return databaseItems;
      for (const item of guestItems) {
        const merged = await window.CacaoDB.mergeCartItem(item.id, item.quantity);
        if (!merged) throw new Error("Sign in again to move your saved items into your account.");
        localStorage.setItem(cartKey, JSON.stringify(getCart().filter((savedItem) => savedItem.id !== item.id)));
      }
      const mergedItems = await window.CacaoDB.getCartItems();
      await updateCartCount();
      return mergedItems ?? [];
    }
    const products = new Map((await getProducts()).map((product) => [product.id, product]));
    return getCart().map((item) => {
      const product = products.get(item.id);
      return product ? { ...product, quantity: item.quantity } : null;
    }).filter(Boolean);
  }

  async function loadCartQuantities() {
    if (cartQuantities) return cartQuantities;
    if (!cartQuantitiesPromise) {
      cartQuantitiesPromise = (async () => {
        let items = getCart();
        if (window.CacaoDB?.configured && await window.CacaoDB.getSession()) {
          items = await getBagItems();
        }
        cartQuantities = new Map(items.map((item) => [item.id, Math.max(0, Math.min(99, Number(item.quantity) || 0))]));
        return cartQuantities;
      })().catch((error) => {
        cartQuantitiesPromise = null;
        throw error;
      });
    }
    return cartQuantitiesPromise;
  }

  function updateCartControls(productId, quantity) {
    document.querySelectorAll("[data-cart-control]").forEach((control) => {
      if (control.dataset.productId !== productId) return;
      control.dataset.quantity = String(quantity);
      control.classList.toggle("is-added", quantity > 0);
      control.innerHTML = quantityControlContents(control.dataset.productName, quantity);
    });
  }

  async function refreshCartControls() {
    try {
      const quantities = await loadCartQuantities();
      document.querySelectorAll("[data-cart-control]").forEach((control) => {
        const quantity = quantities.get(control.dataset.productId) || 0;
        control.dataset.quantity = String(quantity);
        control.classList.toggle("is-added", quantity > 0);
        control.innerHTML = quantityControlContents(control.dataset.productName, quantity);
      });
    } catch (error) {
      showToast(`Your bag couldn't be checked: ${error.message}`);
    }
  }

  async function setBagItemQuantity(productId, quantity) {
    const requestedQuantity = Number(quantity);
    if (!Number.isFinite(requestedQuantity)) throw new Error("Choose a valid quantity.");
    const nextQuantity = Math.max(0, Math.min(99, Math.trunc(requestedQuantity)));
    if (await window.CacaoDB.setCartItemQuantity(productId, nextQuantity)) {
      await updateCartCount();
      return;
    }
    const cart = getCart().filter((item) => item.id !== productId);
    if (nextQuantity > 0) cart.push({ id: productId, quantity: nextQuantity });
    localStorage.setItem(cartKey, JSON.stringify(cart));
    await updateCartCount();
  }

  async function addCartItemToBag(productId) {
    if (await window.CacaoDB.addCartItem(productId)) return;
    const cart = getCart();
    const existing = cart.find((item) => item.id === productId);
    if (existing) existing.quantity = Math.min(99, existing.quantity + 1);
    else cart.push({ id: productId, quantity: 1 });
    localStorage.setItem(cartKey, JSON.stringify(cart));
  }

  function buildWhatsAppOrderUrl(items) {
    if (!items.length) throw new Error("Add a product to your bag before checking out.");
    const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const message = [
      "Hello Cacao & Co.! I'd like to place an order:",
      "",
      ...items.map((item) => `- ${item.name} x ${item.quantity} — ${formatPrice(item.price * item.quantity)}`),
      "",
      `Total: ${formatPrice(total)}`,
      "",
      "Please confirm availability and delivery details."
    ].join("\n");
    return `https://wa.me/971522240750?text=${encodeURIComponent(message)}`;
  }

  async function updateCartCount() {
    let count = getCart().reduce((total, item) => total + item.quantity, 0);
    try {
      count = (await window.CacaoDB.getCartCount()) ?? count;
    } catch (error) {
      showToast(`Bag could not be refreshed: ${error.message}`);
    }
    document.querySelectorAll("#cart-count").forEach((element) => {
      const nextCount = String(count);
      if (element.textContent === nextCount) return;
      element.textContent = nextCount;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      element.classList.remove("is-counting");
      void element.offsetWidth;
      element.classList.add("is-counting");
    });
  }

  function animateChocolateToBag(button) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bagTarget = document.querySelector("#cart-count") || document.querySelector(".bag-link");
    if (reducedMotion || !bagTarget || typeof Element.prototype.animate !== "function") {
      return { finished: Promise.resolve(), cancel() {} };
    }

    const start = button.getBoundingClientRect();
    const destination = bagTarget.getBoundingClientRect();
    const startX = start.left + start.width / 2;
    const startY = start.top + start.height / 2;
    const endX = destination.left + destination.width / 2;
    const endY = destination.top + destination.height / 2;
    const flight = document.createElement("span");
    flight.className = "chocolate-flight";
    flight.setAttribute("aria-hidden", "true");
    for (let index = 0; index < 4; index += 1) {
      flight.append(document.createElement("i"));
    }
    document.body.append(flight);

    [...flight.children].forEach((piece, index) => {
      piece.animate(
        [{ opacity: 0, transform: "scale(.65)" }, { opacity: 1, transform: "scale(1)" }],
        { duration: 280, delay: 190 + index * 45, easing: "ease-out", fill: "forwards" }
      );
    });
    const animation = flight.animate([
      { left: `${startX}px`, top: `${startY}px`, width: "14px", height: "14px", padding: "0", borderRadius: "50%", backgroundColor: "#a64e32", transform: "translate(-50%, -50%) scale(.5) rotate(0deg)", opacity: 0 },
      { offset: .14, left: `${startX}px`, top: `${startY}px`, width: "18px", height: "18px", padding: "1px", borderRadius: "50%", backgroundColor: "#a64e32", transform: "translate(-50%, -50%) scale(1) rotate(0deg)", opacity: 1 },
      { offset: .4, left: `${startX + 8}px`, top: `${startY - 24}px`, width: "36px", height: "28px", padding: "4px", borderRadius: "5px", backgroundColor: "#58372c", transform: "translate(-50%, -50%) scale(1.04) rotate(-10deg)", opacity: 1 },
      { offset: .62, left: `${(startX + endX) / 2}px`, top: `${Math.min(startY, endY) - 48}px`, width: "34px", height: "27px", padding: "4px", borderRadius: "5px", backgroundColor: "#58372c", transform: "translate(-50%, -50%) scale(.85) rotate(8deg)", opacity: 1 },
      { left: `${endX}px`, top: `${endY}px`, width: "20px", height: "16px", padding: "2px", borderRadius: "4px", backgroundColor: "#58372c", transform: "translate(-50%, -50%) scale(.35) rotate(18deg)", opacity: .15 }
    ], { duration: 1100, easing: "cubic-bezier(.2,.75,.25,1)", fill: "forwards" });

    return {
      finished: animation.finished.catch(() => {}).finally(() => flight.remove()),
      cancel() {
        animation.cancel();
        flight.remove();
      }
    };
  }

  async function updateAdminLinks() {
    const links = document.querySelectorAll("[data-admin-link]");
    const accountTrigger = document.querySelector("[data-account-trigger]");
    if ((!links.length && !accountTrigger) || !window.CacaoDB?.configured) return;
    try {
      const session = await window.CacaoDB.getSession();
      if (!session) return;
      const profile = await window.CacaoDB.getProfile(session.user.id);
      if (profile.role === "admin") links.forEach((link) => link.classList.remove("is-hidden"));
      if (accountTrigger) {
        const name = profile.display_name || session.user.email?.split("@")[0] || "Account";
        accountTrigger.querySelector("[data-account-name]").textContent = name;
        accountTrigger.classList.add("is-signed-in");
        accountTrigger.dataset.signedIn = "true";
        accountTrigger.setAttribute("aria-label", `Signed in as ${name}. Open your account`);
      }
    } catch (error) {
      showToast(`Account access couldn't be checked: ${error.message}`);
    }
  }

  function showToast(message) {
    const toast = document.querySelector("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  function showPageError(message) {
    let error = document.querySelector(".page-error");
    if (!error) {
      error = document.createElement("div");
      error.className = "page-error";
      const main = document.querySelector("main");
      if (main) main.prepend(error);
      else document.body.prepend(error);
    }
    error.textContent = message;
  }

  function initMotion() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = document.querySelectorAll([
      ".announcement",
      ".site-header",
      ".section-heading",
      ".product-card",
      ".story-image",
      ".story-copy",
      ".newsletter-section > *",
      ".page-intro > *",
      ".shop-toolbar",
      ".detail-layout > *",
      ".bag-intro > *",
      ".bag-items-panel",
      ".bag-summary",
      ".bag-item",
      ".story-hero-image",
      ".story-hero-copy > *",
      ".story-hero-caption",
      ".story-manifesto > *",
      ".story-values-image",
      ".story-values-copy > *",
      ".story-ritual > *",
      ".contact-hero > *",
      ".contact-aside",
      ".contact-content > *",
      ".contact-form-card",
      ".contact-bottom > *",
      ".auth-art-panel",
      ".auth-card > *",
      ".account-panel",
      ".admin-welcome",
      ".admin-card",
      ".admin-product-row",
      ".admin-activity-row",
      ".admin-contact-message"
    ].join(","));

    const newTargets = [...targets].filter((element) => !element.classList.contains("reveal-on-scroll"));
    if (!newTargets.length) return;
    newTargets.forEach((element, index) => {
      element.classList.add("reveal-on-scroll");
      element.style.setProperty("--reveal-delay", `${(index % 4) * 70}ms`);
    });

    if (!("IntersectionObserver" in window)) {
      newTargets.forEach((element) => element.classList.add("is-revealed"));
      return;
    }

    document.documentElement.classList.add("motion-ready");
    if (!motionObserver) {
      motionObserver = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          currentObserver.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -28px 0px" });
    }
    newTargets.forEach((element) => motionObserver.observe(element));
  }

  function initSite() {
    updateCartCount();
    updateAdminLinks();
    initMotion();
    document.addEventListener("error", (event) => {
      const image = event.target;
      if (image?.tagName !== "IMG" || image.dataset.imageFallback) return;
      if (!image.matches(".product-image, .detail-image-wrap img, .bag-item-image img, .admin-product-row img, #product-image-preview-img")) return;
      image.dataset.imageFallback = "true";
      image.src = "auth-art.svg";
    }, true);
    if (!window.CacaoDB?.configured && !document.querySelector(".setup-banner")) {
      const notice = document.createElement("div");
      notice.className = "setup-banner";
      notice.textContent = "Store setup required: add your Supabase project URL and publishable key to supabase-config.js, then run database.sql.";
      document.body.prepend(notice);
    }
    document.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-cart-action]");
      const control = button?.closest("[data-cart-control]");
      if (!button || !control || button.disabled) return;
      const id = control.dataset.productId;
      const controls = [...document.querySelectorAll("[data-cart-control]")]
        .filter((item) => item.dataset.productId === id);
      controls.forEach((item) => item.querySelectorAll("button").forEach((controlButton) => { controlButton.disabled = true; }));
      let chocolateFlight;
      try {
        const quantities = await loadCartQuantities();
        const currentQuantity = quantities.get(id) || 0;
        const nextQuantity = currentQuantity + (button.dataset.cartAction === "increment" ? 1 : -1);
        if (nextQuantity < 0 || nextQuantity > 99) return;
        if (button.dataset.cartAction === "increment") {
          chocolateFlight = animateChocolateToBag(button);
          await Promise.all([addCartItemToBag(id), chocolateFlight.finished]);
        } else {
          await setBagItemQuantity(id, nextQuantity);
        }
        if (nextQuantity > 0) quantities.set(id, nextQuantity);
        else quantities.delete(id);
        updateCartControls(id, nextQuantity);
        await updateCartCount();
      } catch (error) {
        chocolateFlight?.cancel();
        showToast(`Your bag couldn't be updated: ${error.message}`);
      } finally {
        controls.forEach((item) => item.querySelectorAll("button").forEach((controlButton) => { controlButton.disabled = false; }));
      }
    });
    document.addEventListener("click", (event) => {
      const accountTrigger = event.target.closest("[data-account-trigger]");
      if (accountTrigger && !accountTrigger.dataset.signedIn) {
        event.preventDefault();
        const popover = accountTrigger.parentElement.querySelector("[data-account-popover]");
        const expanded = accountTrigger.getAttribute("aria-expanded") === "true";
        document.querySelectorAll(".main-nav.is-open").forEach((nav) => nav.classList.remove("is-open"));
        document.querySelectorAll(".menu-toggle").forEach((toggle) => {
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open menu");
        });
        document.querySelectorAll("[data-account-popover]").forEach((item) => { item.hidden = true; });
        document.querySelectorAll("[data-account-trigger]").forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
        popover.hidden = expanded;
        accountTrigger.setAttribute("aria-expanded", String(!expanded));
        return;
      }

      const menuToggle = event.target.closest(".menu-toggle");
      if (menuToggle) {
        const nav = menuToggle.closest(".site-header").querySelector(".main-nav");
        const expanded = menuToggle.getAttribute("aria-expanded") === "true";
        document.querySelectorAll("[data-account-popover]").forEach((item) => { item.hidden = true; });
        document.querySelectorAll("[data-account-trigger]").forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
        menuToggle.setAttribute("aria-expanded", String(!expanded));
        menuToggle.setAttribute("aria-label", expanded ? "Open menu" : "Close menu");
        nav.classList.toggle("is-open", !expanded);
        return;
      }

      if (event.target.closest(".main-nav a")) {
        document.querySelectorAll(".main-nav").forEach((nav) => nav.classList.remove("is-open"));
        document.querySelectorAll(".menu-toggle").forEach((toggle) => {
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open menu");
        });
      } else if (!event.target.closest(".main-nav, .menu-toggle")) {
        document.querySelectorAll(".main-nav").forEach((nav) => nav.classList.remove("is-open"));
        document.querySelectorAll(".menu-toggle").forEach((toggle) => {
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open menu");
        });
      }
      if (!event.target.closest("[data-account-menu]")) {
        document.querySelectorAll("[data-account-popover]").forEach((item) => { item.hidden = true; });
        document.querySelectorAll("[data-account-trigger]").forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      document.querySelectorAll(".main-nav.is-open").forEach((nav) => nav.classList.remove("is-open"));
      document.querySelectorAll(".menu-toggle").forEach((toggle) => {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
      });
      document.querySelectorAll("[data-account-popover]").forEach((item) => { item.hidden = true; });
      document.querySelectorAll("[data-account-trigger]").forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
    });
  }

  window.CacaoStore = {
    getProducts, saveProduct, deleteProduct, getBanner, saveBanner, formatPrice, productCard, quantityControl,
    escapeHtml, safeImageUrl, safeLink, getBagItems, setBagItemQuantity, buildWhatsAppOrderUrl,
    initSite, showToast, showPageError, updateCartCount, refreshCartControls, refreshMotion: initMotion
  };
})();
