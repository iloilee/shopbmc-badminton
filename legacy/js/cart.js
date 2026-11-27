(function () {
  const STORAGE_KEY = "bmc_legacy_cart";

  function formatVnd(amount) {
    return new Intl.NumberFormat("vi-VN").format(amount) + "đ";
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    updateBadge(items);
  }

  function updateBadge(items) {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = String(count);
    });
  }

  function showToast(message) {
    const toast = document.getElementById("bmc-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(window.__bmcToastTimer);
    window.__bmcToastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2200);
  }

  function addItem(productId) {
    const products = window.BMC_PRODUCTS || [];
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const cart = loadCart();
    const existing = cart.find((item) => item.id === productId);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1,
      });
    }
    saveCart(cart);
    renderDrawer();
    showToast("Đã thêm \"" + product.name + "\" vào giỏ hàng");
  }

  function changeQty(productId, delta) {
    const cart = loadCart();
    const item = cart.find((x) => x.id === productId);
    if (!item) return;
    item.quantity += delta;
    const next = cart.filter((x) => x.quantity > 0);
    saveCart(next);
    renderDrawer();
  }

  function clearCart() {
    saveCart([]);
    renderDrawer();
  }

  function renderDrawer() {
    const body = document.getElementById("cart-drawer-body");
    const subtotalEl = document.getElementById("cart-subtotal");
    if (!body || !subtotalEl) return;

    const cart = loadCart();
    body.textContent = "";

    if (cart.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "Giỏ hàng của bạn đang trống.";
      empty.style.color = "#6b7280";
      body.appendChild(empty);
      subtotalEl.textContent = formatVnd(0);
      return;
    }

    let total = 0;
    cart.forEach((item) => {
      total += item.price * item.quantity;

      const row = document.createElement("div");
      row.className = "cart-item";

      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;

      const info = document.createElement("div");
      const title = document.createElement("div");
      title.style.fontWeight = "700";
      title.textContent = item.name;

      const price = document.createElement("div");
      price.style.color = "#c2410c";
      price.style.fontWeight = "700";
      price.textContent = formatVnd(item.price);

      const controls = document.createElement("div");
      controls.className = "qty-controls";

      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.textContent = "-";
      minusBtn.addEventListener("click", () => changeQty(item.id, -1));

      const qtyText = document.createElement("span");
      qtyText.textContent = String(item.quantity);

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.textContent = "+";
      plusBtn.addEventListener("click", () => changeQty(item.id, 1));

      controls.append(minusBtn, qtyText, plusBtn);
      info.append(title, price, controls);
      row.append(img, info);
      body.appendChild(row);
    });

    subtotalEl.textContent = formatVnd(total);
  }

  function openDrawer() {
    renderDrawer();
    document.getElementById("cart-drawer")?.classList.add("open");
    document.getElementById("bmc-backdrop")?.classList.add("open");
  }

  function closeOverlays() {
    document.getElementById("cart-drawer")?.classList.remove("open");
    document.getElementById("quick-view-modal")?.classList.remove("open");
    document.getElementById("bmc-backdrop")?.classList.remove("open");
  }

  window.BMCCart = {
    formatVnd,
    loadCart,
    addItem,
    clearCart,
    openDrawer,
    closeOverlays,
    showToast,
    init() {
      updateBadge(loadCart());
    },
  };
})();
