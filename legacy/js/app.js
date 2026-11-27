(function () {
  const CATEGORY_NAMES = {
    all: "Tất cả sản phẩm",
    rackets: "Vợt cầu lông",
    shoes: "Giày cầu lông",
    apparel: "Áo quần cầu lông",
    accessories: "Phụ kiện cầu lông",
  };

  const CATEGORY_GUIDES = {
    rackets:
      "Chọn vợt cầu lông cần dựa theo lực cổ tay và lối đánh: vợt nặng đầu (Astrox) hỗ trợ đập cầu uy lực; vợt nhẹ đầu (Nanoflare, Auraspeed) phù hợp phản tạt tốc độ; dòng cân bằng (Arcsaber, Halbertec) cho lối chơi công thủ toàn diện.",
    shoes:
      "Giày cầu lông chuyên dụng bảo vệ cổ chân và khớp gối khi di chuyển ngang và bật nhảy liên tục. Nên chọn form giày vừa bàn chân (rộng mũi Wide cho chân bè) và ưu tiên đế cao su non bám sân.",
    apparel:
      "Trang phục cầu lông chính hãng sử dụng sợi Polyester co giãn 4 chiều, thoát ẩm nhanh và đường may chắc chắn giúp vận động thoải mái suốt các set đấu cường độ cao.",
    accessories:
      "Phụ kiện thiết yếu gồm ống cầu lông tiêu chuẩn thi đấu, quấn cán chống trượt, băng chặn mồ hôi và bình xịt lạnh hỗ trợ phục hồi cơ bắp nhanh chóng.",
  };

  function getActivePage() {
    const file = location.pathname.split("/").pop() || "index.html";
    return file;
  }

  function injectChrome() {
    const active = getActivePage();
    const headerHost = document.getElementById("site-header-host");
    const footerHost = document.getElementById("site-footer-host");

    if (headerHost) {
      headerHost.innerHTML = `
        <header class="site-header">
          <div class="container topbar">
            <a class="brand-link" href="index.html">
              <img src="../public/images/logo_bmc2.png" alt="Logo ShopBMC" />
              <span>ShopBMC Legacy</span>
            </a>
            <form class="search-form" id="header-search-form">
              <input type="search" id="header-search-input" placeholder="Tìm vợt, giày, áo quần cầu lông..." aria-label="Tìm sản phẩm" />
              <button type="submit">Tìm</button>
            </form>
            <div class="header-actions">
              <span class="hotline-pill">Hotline Demo: 1900 6868</span>
              <button type="button" class="cart-btn" id="open-cart-btn">
                Giỏ hàng <span class="cart-badge" data-cart-count>0</span>
              </button>
              <button type="button" class="menu-toggle" id="mobile-menu-btn">Menu</button>
            </div>
          </div>
          <nav class="nav-bar" aria-label="Điều hướng chính">
            <div class="container">
              <ul class="nav-list" id="main-nav-list">
                <li><a href="index.html" class="${active === "index.html" ? "active" : ""}">TRANG CHỦ</a></li>
                <li><a href="products.html" class="${active === "products.html" ? "active" : ""}">SẢN PHẨM</a></li>
                <li><a href="news.html" class="${active === "news.html" ? "active" : ""}">TIN TỨC</a></li>
                <li><a href="about.html" class="${active === "about.html" ? "active" : ""}">GIỚI THIỆU</a></li>
                <li><a href="contact.html" class="${active === "contact.html" ? "active" : ""}">LIÊN HỆ</a></li>
              </ul>
            </div>
          </nav>
        </header>
      `;
    }

    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="site-footer">
          <div class="container footer-grid">
            <div>
              <h3>ShopBMC Badminton Store (Legacy Vanilla)</h3>
              <p>Phiên bản HTML/CSS/JS thuần đã tái cấu trúc sạch sẽ từ đồ án môn học, sử dụng dữ liệu chuẩn hóa 60 sản phẩm.</p>
            </div>
            <div>
              <h3>Danh mục</h3>
              <ul>
                <li><a href="products.html?category=rackets">Vợt cầu lông</a></li>
                <li><a href="products.html?category=shoes">Giày cầu lông</a></li>
                <li><a href="products.html?category=apparel">Áo quần cầu lông</a></li>
                <li><a href="products.html?category=accessories">Phụ kiện cầu lông</a></li>
              </ul>
            </div>
            <div>
              <h3>Thông tin liên hệ Demo</h3>
              <ul>
                <li>Hotline: 1900 6868</li>
                <li>Email: support@shopbmc.demo</li>
                <li>Showroom: 123 Đường Cầu Lông, TP. HCM</li>
              </ul>
            </div>
          </div>
          <div class="container footer-bottom">
            <span>© 2026 ShopBMC Demo — Dự án Portfolio</span>
            <span>Không chứa dữ liệu cá nhân thật</span>
          </div>
        </footer>
        <div class="backdrop" id="bmc-backdrop"></div>
        <aside class="cart-drawer" id="cart-drawer" aria-label="Giỏ hàng">
          <div class="drawer-header">
            <strong>Giỏ hàng của bạn</strong>
            <button type="button" class="btn btn-outline" id="close-cart-btn">Đóng</button>
          </div>
          <div class="drawer-body" id="cart-drawer-body"></div>
          <div class="drawer-footer">
            <div style="display:flex;justify-content:space-between;font-weight:800;">
              <span>Tạm tính:</span>
              <span id="cart-subtotal">0đ</span>
            </div>
            <button type="button" class="btn btn-orange" id="legacy-checkout-btn">Đặt hàng Demo</button>
          </div>
        </aside>
        <div class="modal-box" id="quick-view-modal" role="dialog" aria-modal="true"></div>
        <div class="toast" id="bmc-toast"></div>
      `;
    }

    document.getElementById("mobile-menu-btn")?.addEventListener("click", () => {
      document.getElementById("main-nav-list")?.classList.toggle("open");
    });

    document.getElementById("open-cart-btn")?.addEventListener("click", () => {
      window.BMCCart.openDrawer();
    });
    document.getElementById("close-cart-btn")?.addEventListener("click", () => {
      window.BMCCart.closeOverlays();
    });
    document.getElementById("bmc-backdrop")?.addEventListener("click", () => {
      window.BMCCart.closeOverlays();
    });

    document.getElementById("legacy-checkout-btn")?.addEventListener("click", () => {
      const cart = window.BMCCart.loadCart();
      if (cart.length === 0) {
        window.BMCCart.showToast("Giỏ hàng đang trống!");
        return;
      }
      window.BMCCart.clearCart();
      window.BMCCart.closeOverlays();
      window.BMCCart.showToast("Đặt hàng Demo thành công! Cảm ơn bạn.");
    });

    document.getElementById("header-search-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("header-search-input")?.value.trim() || "";
      const target = q ? `products.html?q=${encodeURIComponent(q)}` : "products.html";
      window.location.href = target;
    });
  }

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const thumb = document.createElement("div");
    thumb.className = "product-thumb";
    thumb.addEventListener("click", () => openQuickView(product));

    if (product.badge) {
      const badge = document.createElement("span");
      badge.className = "product-badge";
      badge.textContent = product.badge;
      thumb.appendChild(badge);
    }

    const img = document.createElement("img");
    img.src = product.image;
    img.alt = product.name;
    img.loading = "lazy";
    thumb.appendChild(img);

    const brand = document.createElement("div");
    brand.className = "product-brand";
    brand.textContent = product.brand;

    const title = document.createElement("h3");
    title.className = "product-name";
    title.textContent = product.name;

    const priceRow = document.createElement("div");
    priceRow.className = "product-price-row";
    const price = document.createElement("span");
    price.className = "product-price";
    price.textContent = window.BMCCart.formatVnd(product.price);
    priceRow.appendChild(price);

    if (product.originalPrice) {
      const old = document.createElement("span");
      old.className = "product-old-price";
      old.textContent = window.BMCCart.formatVnd(product.originalPrice);
      priceRow.appendChild(old);
    }

    const actions = document.createElement("div");
    actions.className = "product-actions";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-primary";
    addBtn.textContent = "Thêm vào giỏ";
    addBtn.addEventListener("click", () => window.BMCCart.addItem(product.id));

    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "btn btn-outline";
    viewBtn.textContent = "Xem";
    viewBtn.addEventListener("click", () => openQuickView(product));

    actions.append(addBtn, viewBtn);
    card.append(thumb, brand, title, priceRow, actions);
    return card;
  }

  function openQuickView(product) {
    const modal = document.getElementById("quick-view-modal");
    const backdrop = document.getElementById("bmc-backdrop");
    if (!modal || !backdrop) return;

    modal.textContent = "";
    const grid = document.createElement("div");
    grid.className = "modal-grid";

    const img = document.createElement("img");
    img.src = product.image;
    img.alt = product.name;
    img.style.background = "#f4f4f5";
    img.style.borderRadius = "8px";
    img.style.padding = "12px";

    const right = document.createElement("div");
    const brand = document.createElement("div");
    brand.className = "product-brand";
    brand.textContent = `${product.brand} · ${CATEGORY_NAMES[product.category] || ""}`;

    const h2 = document.createElement("h2");
    h2.style.margin = "6px 0 8px";
    h2.textContent = product.name;

    const price = document.createElement("div");
    price.className = "product-price";
    price.style.fontSize = "1.25rem";
    price.style.marginBottom = "10px";
    price.textContent = window.BMCCart.formatVnd(product.price);

    const desc = document.createElement("p");
    desc.style.color = "#4b5563";
    desc.textContent = product.description;

    const specList = document.createElement("ul");
    specList.style.paddingLeft = "18px";
    specList.style.fontSize = "0.9rem";
    Object.entries(product.specs || {}).forEach(([k, v]) => {
      const li = document.createElement("li");
      li.textContent = `${k}: ${v}`;
      specList.appendChild(li);
    });

    const btnRow = document.createElement("div");
    btnRow.style.display = "flex";
    btnRow.style.gap = "10px";
    btnRow.style.marginTop = "14px";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-primary";
    addBtn.textContent = "Thêm vào giỏ hàng";
    addBtn.addEventListener("click", () => {
      window.BMCCart.addItem(product.id);
      window.BMCCart.closeOverlays();
    });

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "btn btn-outline";
    closeBtn.textContent = "Đóng";
    closeBtn.addEventListener("click", () => window.BMCCart.closeOverlays());

    btnRow.append(addBtn, closeBtn);
    right.append(brand, h2, price, desc, specList, btnRow);
    grid.append(img, right);
    modal.appendChild(grid);

    modal.classList.add("open");
    backdrop.classList.add("open");
  }

  function initHomePage() {
    const slides = Array.from(document.querySelectorAll(".hero-slide"));
    const dotsWrap = document.getElementById("slider-dots");
    let current = 0;

    function goTo(idx) {
      if (slides.length === 0) return;
      slides[current].classList.remove("active");
      current = (idx + slides.length) % slides.length;
      slides[current].classList.add("active");
      dotsWrap?.querySelectorAll(".slider-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === current);
      });
    }

    if (slides.length > 0 && dotsWrap) {
      slides.forEach((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "slider-dot" + (i === 0 ? " active" : "");
        dot.setAttribute("aria-label", `Slide ${i + 1}`);
        dot.addEventListener("click", () => goTo(i));
        dotsWrap.appendChild(dot);
      });
      document.getElementById("slider-prev")?.addEventListener("click", () => goTo(current - 1));
      document.getElementById("slider-next")?.addEventListener("click", () => goTo(current + 1));
      setInterval(() => goTo(current + 1), 3500);
    }

    const featuredGrid = document.getElementById("featured-products-grid");
    if (featuredGrid && window.BMC_PRODUCTS) {
      const featured = window.BMC_PRODUCTS.filter((p) => p.featured).slice(0, 8);
      featured.forEach((p) => featuredGrid.appendChild(createProductCard(p)));
    }
  }

  function initCatalogPage() {
    const grid = document.getElementById("catalog-grid");
    if (!grid || !window.BMC_PRODUCTS) return;

    const params = new URLSearchParams(window.location.search);
    const catSelect = document.getElementById("filter-category");
    const brandSelect = document.getElementById("filter-brand");
    const priceSelect = document.getElementById("filter-price");
    const sortSelect = document.getElementById("filter-sort");
    const qInput = document.getElementById("header-search-input");
    const titleEl = document.getElementById("catalog-title");
    const countEl = document.getElementById("catalog-count");
    const guideEl = document.getElementById("category-guide-text");

    const brands = Array.from(new Set(window.BMC_PRODUCTS.map((p) => p.brand))).sort();
    brands.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b;
      opt.textContent = b;
      brandSelect.appendChild(opt);
    });

    if (params.get("category")) catSelect.value = params.get("category");
    if (params.get("q") && qInput) qInput.value = params.get("q");

    function render() {
      const category = catSelect.value;
      const brand = brandSelect.value;
      const priceRange = priceSelect.value;
      const sort = sortSelect.value;
      const query = (params.get("q") || "").trim().toLowerCase();

      let list = window.BMC_PRODUCTS.filter((p) => {
        if (category !== "all" && p.category !== category) return false;
        if (brand !== "all" && p.brand !== brand) return false;
        if (priceRange === "under-1m" && p.price >= 1000000) return false;
        if (priceRange === "1m-3m" && (p.price < 1000000 || p.price > 3000000)) return false;
        if (priceRange === "over-3m" && p.price <= 3000000) return false;
        if (query && !p.name.toLowerCase().includes(query) && !p.brand.toLowerCase().includes(query)) {
          return false;
        }
        return true;
      });

      if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
      if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);

      titleEl.textContent = query
        ? `Kết quả tìm kiếm: "${params.get("q")}"`
        : CATEGORY_NAMES[category] || "Tất cả sản phẩm";
      countEl.textContent = `${list.length} sản phẩm`;

      if (guideEl) {
        guideEl.textContent =
          CATEGORY_GUIDES[category] ||
          "Khám phá đầy đủ 60 mẫu vợt, giày, trang phục và phụ kiện cầu lông chính hãng được chuẩn hóa từ kho dữ liệu ShopBMC.";
      }

      grid.textContent = "";
      if (list.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.";
        grid.appendChild(empty);
        return;
      }
      list.forEach((p) => grid.appendChild(createProductCard(p)));
    }

    [catSelect, brandSelect, priceSelect, sortSelect].forEach((el) => {
      el.addEventListener("change", render);
    });
    render();
  }

  function initContactPage() {
    const form = document.getElementById("legacy-contact-form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("contact-name").value.trim();
      const msg = document.getElementById("contact-message").value.trim();
      if (name.length < 2 || msg.length < 5) {
        window.BMCCart.showToast("Vui lòng nhập tên và nội dung hợp lệ.");
        return;
      }
      form.reset();
      window.BMCCart.showToast("Đã ghi nhận liên hệ Demo! Cảm ơn bạn.");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    injectChrome();
    window.BMCCart.init();
    initHomePage();
    initCatalogPage();
    initContactPage();
  });
})();
