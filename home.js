document.addEventListener("DOMContentLoaded", () => {
  const store = window.CacaoStore;
  const categoryTabs = document.querySelector("#home-category-tabs");
  const productGrid = document.querySelector("#featured-products");
  const resultsCount = document.querySelector("#home-results-count");
  let allProducts = [];
  let selectedCategory = "All chocolate";

  function renderProducts() {
    const filtered = selectedCategory === "All chocolate"
      ? allProducts
      : allProducts.filter((product) => product.category === selectedCategory);
    const visibleProducts = selectedCategory === "All chocolate" ? filtered.slice(0, 8) : filtered;
    resultsCount.textContent = `${visibleProducts.length} ${visibleProducts.length === 1 ? "little favorite" : "little favorites"}`;
    productGrid.innerHTML = visibleProducts.length
      ? visibleProducts.map(store.productCard).join("")
      : '<p class="empty-state">A fresh batch is on its way. Check back soon.</p>';
    store.refreshCartControls();
    store.refreshMotion();
  }

  categoryTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-home-category]");
    if (!button) return;
    selectedCategory = button.dataset.homeCategory;
    categoryTabs.querySelectorAll(".home-category-tab").forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-pressed", String(active));
    });
    renderProducts();
  });

  Promise.all([store.getBanner(), store.getProducts()]).then(([banner, products]) => {
    document.querySelector("#hero-eyebrow").textContent = banner.eyebrow;
    document.querySelector("#hero-title").textContent = banner.title;
    document.querySelector("#hero-description").textContent = banner.description;
    const link = document.querySelector("#hero-link");
    link.href = store.safeLink(banner.buttonLink);
    link.innerHTML = `${store.escapeHtml(banner.buttonText)} <span>↗</span>`;
    const heroImage = store.safeImageUrl(banner.image);
    document.querySelector("#hero-art").style.backgroundImage = heroImage ? `url("${heroImage.replace(/["\\]/g, "")}")` : "";
    allProducts = products;
    const tabs = ["All chocolate", ...new Set(allProducts.map((product) => product.category))];
    categoryTabs.innerHTML = tabs.map((category, index) => `
      <button class="home-category-tab${index === 0 ? " is-active" : ""}" type="button" data-home-category="${store.escapeHtml(category)}" aria-pressed="${index === 0}">
        ${store.escapeHtml(index === 0 ? "Everything" : category)}
      </button>`).join("");
    renderProducts();
  }).catch((error) => store.showPageError(error.message));

  document.querySelector("#newsletter-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector("button");
    submit.disabled = true;
    window.CacaoDB.subscribeEmail(form.elements.email.value).then(() => {
      document.querySelector("#newsletter-message").textContent = "You're on the list. Something sweet is headed your way.";
      form.reset();
    }).catch((error) => {
      document.querySelector("#newsletter-message").textContent = error.code === "23505"
        ? "You're already on the list. We'll be in touch."
        : `We couldn't save your signup: ${error.message}`;
    }).finally(() => { submit.disabled = false; });
  });
  store.initSite();
});
