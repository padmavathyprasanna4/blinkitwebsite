const CURRENCY = "₹";
// Toggle visibility of popup when bell icon is clicked
function togglePopup() {
  var popup = document.getElementById("notificationPopup");
  if (popup.style.display === "none" || popup.style.display === "") {
    popup.style.display = "block";
  } else {
    popup.style.display = "none";
  }
}

// Close the popup
function closePopup() {
  var popup = document.getElementById("notificationPopup");
  popup.style.display = "none";
}
// product.js
// Shared logic for product.html, stationary.html, cart.html, whislist.html

// ---------- GLOBALS ----------
const STORAGE_KEYS = {
  CART: "shopnow_cart",
  WISHLIST: "shopnow_wishlist"
};
// extra keys for payment flow
const PAYMENT_STORAGE_KEY = "payment_details";   // for payment.html → orderconfirmation.html
const BILLING_STORAGE_KEY = "billing_details";   // optional: used by checkout if needed


let allProducts = []; // will hold products for the current page only

// ---------- LOCAL STORAGE HELPERS ----------
function loadFromStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to parse storage for key:", key, e);
    return [];
  }
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------- LOAD PRODUCT DATA ----------
function loadProductsData() {
  return fetch("product.json").then((res) => res.json());
}

// ---------- CART LOGIC ----------
function addToCart(product, quantity = 1, redirect = true) {
  const cart = loadFromStorage(STORAGE_KEYS.CART);
  const index = cart.findIndex((item) => item.id === product.id);

  if (index >= 0) {
    cart[index].quantity += quantity;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: quantity
    });
  }

  saveToStorage(STORAGE_KEYS.CART, cart);

  if (redirect) {
    window.location.href = "cart.html";
  }
}

function updateCartQuantity(id, delta) {
  const cart = loadFromStorage(STORAGE_KEYS.CART);
  const index = cart.findIndex((item) => item.id === id);
  if (index === -1) return;

  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  saveToStorage(STORAGE_KEYS.CART, cart);
  renderCartPage();
}

// ---------- WISHLIST LOGIC ----------
function toggleWishlist(product) {
  const wishlist = loadFromStorage(STORAGE_KEYS.WISHLIST);
  const index = wishlist.findIndex((item) => item.id === product.id);

  if (index >= 0) {
    wishlist.splice(index, 1); // remove
  } else {
    wishlist.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      stockStatus: product.stockStatus || "InStock",
      addedAt: new Date().toISOString()
    });
  }

  saveToStorage(STORAGE_KEYS.WISHLIST, wishlist);
}

// ---------- FILTER HELPERS (PRODUCT PAGE ONLY) ----------
function getSelectedCategory() {
  const checked = document.querySelector('input[name="category"]:checked');
  return checked ? checked.value : null;
}

function getPriceFilter() {
  const checked = document.querySelector('input[name="price"]:checked');
  return checked ? checked.value : null;
}

function clearFilters() {
  document
    .querySelectorAll('input[name="category"], input[name="price"]')
    .forEach((r) => (r.checked = false));
  renderProductsGrid();
}

function getFilteredAndSortedProducts() {
  let items = [...allProducts];

  const category = getSelectedCategory();
  const priceFilter = getPriceFilter();

  if (category) {
    items = items.filter((p) => p.category === category);
  }

  if (priceFilter === "below-2500") {
    items = items.filter((p) => p.price <= 2500);
  } else if (priceFilter === "low-high") {
    items.sort((a, b) => a.price - b.price);
  } else if (priceFilter === "high-low") {
    items.sort((a, b) => b.price - a.price);
  }

  return items;
}

// ---------- CARD RENDERING (USED BY PRODUCT + STATIONARY PAGES) ----------
function renderProductsGrid() {
  const grid = document.getElementById("productsGrid");
  const noText = document.getElementById("noProductsText");
  if (!grid) return;

  const wishlist = loadFromStorage(STORAGE_KEYS.WISHLIST);
  const page = document.body.dataset.page || "";

  const items =
    page === "products" ? getFilteredAndSortedProducts() : [...allProducts];

  grid.innerHTML = "";

  if (!items.length) {
    if (noText) noText.style.display = "block";
    return;
  } else if (noText) {
    noText.style.display = "none";
  }

  items.forEach((product) => {
    const card = document.createElement("div");
    card.className = "product-card";

    const isInWishlist = wishlist.some((w) => w.id === product.id);

    card.innerHTML = `
      <div class="product-top-row">
        <button class="wishlist-btn ${isInWishlist ? "active" : ""}" data-id="${product.id
      }">
          <i class="fa${isInWishlist ? "s" : "r"} fa-heart" style="color:${isInWishlist ? "#28a745" : "#ccc"
      }"></i>
        </button>
        <div class="offer-badge fs-5 text-dark">${product.offerText || "25% Big Offer Coming Soon"
      }</div>
      </div>

      <div class="product-name fs-6">${product.name}</div>

      <img src="${product.image}" alt="${product.name
      }" class="product-image" />

      <div class="price-cart-row">
        <div class="product-price"><span>Price :</span> ₹ ${product.price}</div>
        <button class="cart-btn-small" data-id="${product.id}">
          <i class="fa fa-shopping-cart"></i>
        </button>
      </div>

      <div class="product-bottom-row">
        <button class="shop-now-btn" data-id="${product.id}">Shop now</button>
        <div class="avatar-group">
          <img src="Blinkitimages/homeimages/home2.png" alt="u1">
          <img src="Blinkitimages/homeimages/home3.png" alt="u2">
          <img src="Blinkitimages/homeimages/home4.png" alt="u3">
        </div>
      </div>
    `;

    grid.appendChild(card);
  });

  // wishlist clicks
  grid.querySelectorAll(".wishlist-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      const product = allProducts.find((p) => p.id === id);
      if (!product) return;

      toggleWishlist(product);

      const isActive = btn.classList.toggle("active");
      const icon = btn.querySelector("i");
      if (icon) {
        icon.className = `fa${isActive ? "s" : "r"} fa-heart`;
        icon.style.color = isActive ? "#28a745" : "#ccc";
      }
    });
  });

  // cart + shop now clicks
  grid
    .querySelectorAll(".cart-btn-small, .shop-now-btn")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        const product = allProducts.find((p) => p.id === id);
        if (!product) return;
        addToCart(product, 1, true);
      });
    });
}

// ---------- PAGE INITIALISERS ----------
function initProductsPage() {
  loadProductsData().then((data) => {
    // only main products group
    allProducts = data.filter((item) => item.group === "product");
    renderProductsGrid();

    // filters only exist on product.html
    document
      .querySelectorAll('input[name="category"], input[name="price"]')
      .forEach((radio) =>
        radio.addEventListener("change", renderProductsGrid)
      );

    const clearBtn = document.getElementById("clearFiltersBtn");
    if (clearBtn) clearBtn.addEventListener("click", clearFilters);
  });
}

function initStationaryPage() {
  loadProductsData().then((data) => {
    // only stationary group
    allProducts = data.filter((item) => item.group === "stationary");
    renderProductsGrid(); // same card layout, no filters
  });
}

// ---------- CART PAGE RENDER ----------
function renderCartPage() {
  const container = document.getElementById("cartContainer");
  if (!container) return;

  const cart = loadFromStorage(STORAGE_KEYS.CART);

  if (!cart.length) {
    container.innerHTML = `
      <div class="empty-cart">
        Your cart is empty. <a href="product.html">Shop now</a>
      </div>`;
    return;
  }

  let itemsCount = 0;
  let subTotal = 0;
  cart.forEach((item) => {
    itemsCount += item.quantity;
    subTotal += item.price * item.quantity;
  });

  const shipping = 0;
  const tax = Math.round(subTotal * 0.12); // example 12% tax
  const total = subTotal + shipping + tax;

  const rowsHtml = cart
    .map(
      (item) => `
      <tr>
        <td>
          <div class="product-cell">
            <img src="${item.image}" alt="${item.name}">
            <span>${item.name}</span>
          </div>
        </td>
        <td>
          <div class="qty-control">
            <button class="qty-btn" data-id="${item.id}" data-delta="-1">-</button>
            <span>${item.quantity}</span>
            <button class="qty-btn" data-id="${item.id}" data-delta="1">+</button>
          </div>
        </td>
        <td>₹ ${item.price}</td>
        <td>₹ ${item.price * item.quantity}</td>
      </tr>
    `
    )
    .join("");

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th>Quantity</th>
          <th>Price (₹)</th>
          <th>Subtotal (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
    <div class="order-summary">
      <div class="order-summary-row"><span>Items</span><span>${itemsCount}</span></div>
      <div class="order-summary-row"><span>Subtotal</span><span>₹ ${subTotal}</span></div>
      <div class="order-summary-row"><span>Shipping</span><span>₹ ${shipping}</span></div>
      <div class="order-summary-row"><span>Taxes</span><span>₹ ${tax}</span></div>
      <div class="order-summary-row" style="font-weight:bold;"><span>Total</span><span>₹ ${total}</span></div>
      <button class="proceed-btn">Proceed to Checkout</button>
    </div>
  `;



  container.querySelectorAll(".qty-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.id);
      const delta = Number(btn.dataset.delta);
      updateCartQuantity(id, delta);
    });
  });
}

// ---------- WISHLIST PAGE RENDER ----------
function renderWishlistPage() {
  const container = document.getElementById("wishlistContainer");
  if (!container) return;

  const wishlist = loadFromStorage(STORAGE_KEYS.WISHLIST);

  if (!wishlist.length) {
    container.innerHTML = `
      <div class="empty-wishlist">
        No products in whislist. <a href="product.html">Browse products</a>
      </div>`;
  } else {
    const rowsHtml = wishlist
      .map((item) => {
        const date = new Date(item.addedAt);
        const dateStr = date.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        });

        return `
        <tr>
          <td>
            <div class="product-cell">
              <img src="${item.image}" alt="${item.name}">
              <span>${item.name}</span>
            </div>
          </td>
          <td>₹ ${item.price}</td>
          <td>${dateStr}</td>
          <td class="stock-in">${item.stockStatus || "InStock"}</td>
          <td>
            <button class="add-cart-btn" data-id="${item.id}">Add to Cart</button>
          </td>
        </tr>
      `;
      })
      .join("");

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Price</th>
            <th>Date Added</th>
            <th>Stock Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    `;

    container.querySelectorAll(".add-cart-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        const item = wishlist.find((w) => w.id === id);
        if (!item) return;
        addToCart(item, 1, true);
      });
    });
  }

  const linkInput = document.getElementById("wishlistLink");
  if (linkInput) {
    linkInput.value = window.location.href;
  }

  const copyBtn = document.getElementById("copyWishlistLinkBtn");
  if (copyBtn && linkInput) {
    copyBtn.addEventListener("click", () => {
      linkInput.select();
      linkInput.setSelectionRange(0, 99999);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(linkInput.value);
      } else {
        document.execCommand("copy");
      }
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = "Copy link"), 1500);
    });
  }

  const clearBtn = document.getElementById("clearWishlistBtn");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      saveToStorage(STORAGE_KEYS.WISHLIST, []);
      renderWishlistPage();
    });
  }
}

/* ============================
   PAYMENT PAGE FUNCTIONALITY
============================ */

function initPaymentPage() {
  const itemsBox = document.getElementById("sum-items");
  const subtotalBox = document.getElementById("sum-subtotal");
  const taxBox = document.getElementById("sum-tax");
  const totalBox = document.getElementById("sum-total");

  const cart = loadFromStorage(STORAGE_KEYS.CART);

  let items = 0;
  let subtotal = 0;

  cart.forEach(item => {
    items += item.quantity;
    subtotal += item.price * item.quantity;
  });

  const tax = Math.round(subtotal * 0.12);
  const total = subtotal + tax;

  itemsBox.textContent = items;
  subtotalBox.textContent = `₹${subtotal.toFixed(2)}`;
  taxBox.textContent = `₹${tax.toFixed(2)}`;
  totalBox.textContent = `₹${total.toFixed(2)}`;

  document.getElementById("proceedPaymentBtn").addEventListener("click", () => {
    const formData = {
      fname: document.getElementById("pay-firstname").value.trim(),
      lname: document.getElementById("pay-lastname").value.trim(),
      country: document.getElementById("pay-country").value.trim(),
      phone: document.getElementById("pay-phone").value.trim(),
      email: document.getElementById("pay-email").value.trim(),
      address: document.getElementById("pay-address").value.trim(),
      state: document.getElementById("pay-state").value.trim(),
      zipcode: document.getElementById("pay-zipcode").value.trim(),
      delivery: document.getElementById("pay-delivery").value.trim()
    };

    // basic validation
    for (const key in formData) {
      if (!formData[key]) {
        alert("Please fill all required fields.");
        return;
      }
    }

    // Save to temporary storage
    localStorage.setItem("billing_details", JSON.stringify(formData));

    // Redirect to payment page (if exists)
    window.location.href = "proceedpayment.html";
  });
}
// ===============================
// PAYMENT OPTION PAGE (payment.html)
// ===============================
function initPaymentOptionPage() {
  const cart = loadFromStorage(STORAGE_KEYS.CART);
  let subtotal = 0;
  cart.forEach(item => {
    subtotal += item.price * item.quantity;
  });
  const tax = Math.round(subtotal * 0.12); // same tax logic as cart/checkout
  const total = subtotal + tax;

  const totalLabel = document.getElementById("payment-total");
  if (totalLabel) totalLabel.textContent = `₹${total.toFixed(2)}`;

  // Payment method selection (Google Pay / UPI / Debit / COD)
  let selectedMethod = "G-PAY"; // default

  const optionEls = document.querySelectorAll(".payment-option");
  optionEls.forEach(option => {
    option.addEventListener("click", () => {
      optionEls.forEach(o => o.classList.remove("active"));
      option.classList.add("active");
      selectedMethod = option.dataset.method || "G-PAY";
    });
  });

  // Popup elements
  const overlay = document.getElementById("gpayOverlay");
  const popup = document.getElementById("gpayPopup");
  const closeBtn = document.getElementById("gpayCloseBtn");
  const proceedBtn = document.getElementById("gpayProceedBtn");
  const confirmBtn = document.getElementById("confirmPaymentBtn");

  // Open popup when "Confirm Payment" clicked
  if (confirmBtn) {
    confirmBtn.addEventListener("click", () => {
      if (selectedMethod === "COD") {
        // If COD is selected, navigate directly to orderconfirmation.html
        window.location.href = "orderconfirmation.html";
        return;
      }

      // Handle popup for other payment methods
      if (overlay) overlay.style.display = "block";
      if (popup) popup.style.display = "block";

      const amountInput = document.getElementById("gpay-amount");
      if (amountInput) amountInput.value = total.toFixed(2);
    });
  }

  // Close popup
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      if (overlay) overlay.style.display = "none";
      if (popup) popup.style.display = "none";
    });
  }

  // Handle "Proceed to Payment" inside popup
  if (proceedBtn) {
    proceedBtn.addEventListener("click", () => {
      const name = (document.getElementById("gpay-name") || {}).value?.trim() || "";
      const gpayId = (document.getElementById("gpay-id") || {}).value?.trim() || "";

      if (!name || !gpayId) {
        alert("Please fill all Google Pay details.");
        return;
      }

      // Generate simple transaction details
      const paymentDetails = {
        method: selectedMethod,           // e.g. "G-PAY"
        transactionId: "TF" + Math.floor(Math.random() * 1000000),
        totalAmount: total,
        createdAt: new Date().toISOString()
      };

      // Store payment summary for order confirmation page
      localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(paymentDetails));

      // Close popup
      if (overlay) overlay.style.display = "none";
      if (popup) popup.style.display = "none";

      // Navigate to order confirmation page
      window.location.href = "orderconfirmation.html";
    });
  }
}
// ===============================
// ORDER CONFIRMATION PAGE (orderconfirmation.html)
// ===============================
function initOrderConfirmationPage() {
  const payment = (() => {
    try {
      return JSON.parse(localStorage.getItem(PAYMENT_STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  })();

  const cart = loadFromStorage(STORAGE_KEYS.CART);

  // basic IDs in orderconfirmation.html
  const orderIdEl = document.getElementById("conf-order-id");
  const methodEl = document.getElementById("conf-payment-method");
  const txnIdEl = document.getElementById("conf-transaction-id");
  const deliveryDateEl = document.getElementById("conf-delivery-date");
  const itemsContainer = document.getElementById("conf-items");
  const shippingEl = document.getElementById("conf-shipping");
  const taxEl = document.getElementById("conf-tax");
  const totalEl = document.getElementById("conf-total");
  const downloadBtn = document.getElementById("downloadInvoiceBtn");

  // generate simple order id
  const orderId = "#SJKD" + Math.floor(Math.random() * 90000 + 10000);
  if (orderIdEl) orderIdEl.textContent = orderId;

  if (methodEl) methodEl.textContent = payment.method || "G-PAY";
  if (txnIdEl) txnIdEl.textContent = payment.transactionId || "TF" + Math.floor(Math.random() * 1000000);

  // estimate delivery date: +5 days
  const delivery = new Date();
  delivery.setDate(delivery.getDate() + 5);
  if (deliveryDateEl) {
    deliveryDateEl.textContent = delivery.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  }

  // render items
  let subtotal = 0;
  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });

  if (itemsContainer) {
    itemsContainer.innerHTML = cart
      .map(item => {
        subtotal += item.price * item.quantity;
        return `
          <div class="conf-item-row">
            <div class="conf-item-left">
              <img src="${item.image}" alt="${item.name}">
              <span>${item.name}</span>
            </div>
            <div class="conf-item-center">${todayStr}</div>
            <div class="conf-item-right">₹${item.price}</div>
          </div>
        `;
      })
      .join("");
  }

  const shipping = 0;
  const tax = Math.round(subtotal * 0.12);
  const total = subtotal + shipping + tax;

  if (shippingEl) shippingEl.textContent = `₹${shipping.toFixed(2)}`;
  if (taxEl) taxEl.textContent = `₹${tax.toFixed(2)}`;
  if (totalEl) totalEl.textContent = `₹${total.toFixed(2)}`;

  // simple "download" handler
  if (downloadBtn) {
    downloadBtn.addEventListener("click", () => {
      alert("Loading Invoice");
    });
  }
}


// ---------- INIT BY PAGE ----------
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;

  // New functionality: Adding the "Proceed to Checkout" button navigation
  const proceedButton = document.querySelector(".proceed-btn");
  if (proceedButton) {
    proceedButton.addEventListener("click", () => {
      // Navigate to checkout.html
      window.location.href = "proceedpayment.html";
    });
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;

  if (page === "products") {
    initProductsPage();
  } else if (page === "stationary") {
    initStationaryPage();
  } else if (page === "cart") {
    renderCartPage();
  } else if (page === "wishlist") {
    renderWishlistPage();
  } else if (page === "payment") {
    initPaymentPage();
  } else if (page === "paymentOption") {
    initPaymentOptionPage();
  } else if (page === "orderconfirmation") {
    initOrderConfirmationPage();
  } else if (page === "proceedpayment") {
    updateCheckoutPage();  // Update the checkout page for the correct page
  }



  // Proceed button redirection
  const proceedButton = document.querySelector(".proceed-btn");
  if (proceedButton) {
    proceedButton.addEventListener("click", () => {
      window.location.href = "proceedpayment.html"; // Or the appropriate page URL
    });
  }

  // If the page is 'proceedpayment', add validation to the "Proceed to Payment" button
  if (page === "proceedpayment") {
    const proceedButton = document.getElementById("proceedPaymentBtn");
    if (proceedButton) {
      proceedButton.addEventListener("click", validateForm);
    }
  }

  // Function to validate the form fields
  // Function to validate the form fields
  function validateForm(event) {
    // Prevent form submission
    event.preventDefault();

    // Get the form fields
    const firstName = document.getElementById("pay-firstname");
    const lastName = document.getElementById("pay-lastname");
    const country = document.getElementById("pay-country");
    const phone = document.getElementById("pay-phone");
    const email = document.getElementById("pay-email");
    const address = document.getElementById("pay-address");
    const state = document.getElementById("pay-state");
    const zipCode = document.getElementById("pay-zipcode");
    const delivery = document.getElementById("pay-delivery");

    let isValid = true;

    // Clear previous error messages
    clearErrorMessages();

    // Trim whitespace and check if fields are empty or invalid
    if (!firstName.value.trim()) {
      isValid = false;
      showError(firstName, "First name is required");
    }

    if (!lastName.value.trim()) {
      isValid = false;
      showError(lastName, "Last name is required");
    }

    if (!country.value.trim()) {
      isValid = false;
      showError(country, "Country is required");
    }

    if (!phone.value.trim() || !/^\d+$/.test(phone.value)) {
      isValid = false;
      showError(phone, "Valid phone number is required");
    }

    if (!email.value.trim() || !validateEmail(email.value)) {
      isValid = false;
      showError(email, "Valid email is required");
    }

    if (!address.value.trim()) {
      isValid = false;
      showError(address, "Street address is required");
    }

    if (!state.value.trim()) {
      isValid = false;
      showError(state, "State is required");
    }

    // Updated zip code validation (5 or 6 digits)
    if (!zipCode.value.trim()) {
      isValid = false;
      showError(zipCode, "Zip code is required");
    } else if (!/^\d{5,6}$/.test(zipCode.value)) {
      isValid = false;
      showError(zipCode, "Valid zip code (5 or 6 digits) is required");
    }

    if (!delivery.value.trim()) {
      isValid = false;
      showError(delivery, "Delivery address is required");
    }

    // If the form is valid, proceed
    if (isValid) {
      const formData = {
        fname: firstName.value.trim(),
        lname: lastName.value.trim(),
        country: country.value.trim(),
        phone: phone.value.trim(),
        email: email.value.trim(),
        address: address.value.trim(),
        state: state.value.trim(),
        zipcode: zipCode.value.trim(),
        delivery: delivery.value.trim()
      };



      // Save to temporary storage
      localStorage.setItem("billing_details", JSON.stringify(formData));

      // Redirect to the payment page
      window.location.href = "payment.html";
    } else {
      alert("Please fill in all required fields correctly.");
    }
  }

  // Helper function to validate email format
  function validateEmail(email) {
    const re = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return re.test(String(email).toLowerCase());
  }

  // Function to display error message for a field
  function showError(field, message) {
    const errorElement = document.createElement("div");
    errorElement.className = "error-message";
    errorElement.style.color = "red";
    errorElement.innerText = message;
    field.parentNode.appendChild(errorElement);
    field.style.borderColor = "red";
  }

  // Function to clear error messages from all fields
  function clearErrorMessages() {
    const errorMessages = document.querySelectorAll(".error-message");
    errorMessages.forEach((error) => error.remove());
    const fields = document.querySelectorAll("input, select");
    fields.forEach((field) => {
      field.style.borderColor = "";
    });
  }
});

// Function to update checkout page
function updateCheckoutPage() {
  // Load cart data from localStorage
  const cart = JSON.parse(localStorage.getItem("shopnow_cart") || "[]");

  // Debug: Log the cart data
  console.log("Cart data:", cart);

  if (cart.length === 0) {
    console.log("No items in the cart");
  }

  let itemsCount = 0;
  let subtotal = 0;

  // Calculate the total items count and subtotal
  cart.forEach(item => {
    itemsCount += item.quantity;
    subtotal += item.price * item.quantity;
  });

  // Shipping is set to a fixed value
  const shipping = 0.00; // Fixed shipping fee
  const tax = Math.round(subtotal * 0.12); // Example: 12% tax
  const total = subtotal + shipping + tax;

  // Debugging: Log calculated values
  console.log("Items:", itemsCount);
  console.log("Subtotal:", subtotal);
  console.log("Shipping:", shipping);
  console.log("Tax:", tax);
  console.log("Total:", total);

  // Update the DOM with the calculated values
  document.getElementById("sum-items").textContent = itemsCount;
  document.getElementById("sum-subtotal").textContent = `₹${subtotal.toFixed(2)}`;
  document.getElementById("sum-tax").textContent = `₹${tax.toFixed(2)}`;
  document.getElementById("sum-total").textContent = `₹${total.toFixed(2)}`;
}

document.addEventListener("DOMContentLoaded", function () {
  // Show Register Popup when Register Free button is clicked
  document.getElementById('registerBtn').addEventListener('click', function () {
    document.getElementById('registerPopup').style.display = 'flex';
  });

  // Show Signup Popup when "Create New Account" is clicked
  document.getElementById('loginLink').addEventListener('click', function (event) {
    event.preventDefault();
    document.getElementById('registerPopup').style.display = 'none';
    document.getElementById('signupPopup').style.display = 'flex';
  });

  // Show Register Popup when "Back to Register" is clicked
  document.getElementById('backToRegisterLink').addEventListener('click', function (event) {
    event.preventDefault();
    document.getElementById('signupPopup').style.display = 'none';
    document.getElementById('registerPopup').style.display = 'flex';
  });

  // Close Popup (when clicking outside)
  window.addEventListener('click', function (event) {
    if (event.target == document.getElementById('registerPopup') || event.target == document.getElementById('signupPopup')) {
      document.getElementById('registerPopup').style.display = 'none';
      document.getElementById('signupPopup').style.display = 'none';
    }
  });

  // Register Form Validation and Redirect
  document.getElementById('registerForm').addEventListener('submit', function (event) {
    event.preventDefault();
    let email = document.getElementById('registerEmail').value;
    let password = document.getElementById('registerPassword').value;

    if (email && password) {
      alert('Registration Successful!');
      window.location.href = 'index.html'; // Redirect to index.html
    } else {
      alert('Please fill all fields.');
    }
  });

  // Signup Form Validation
  document.getElementById('signupForm').addEventListener('submit', function (event) {
    event.preventDefault();
    let fullName = document.getElementById('fullName').value;
    let email = document.getElementById('signupEmail').value;
    let password = document.getElementById('signupPassword').value;

    if (fullName && email && password) {
      alert('Account Created!');
      document.getElementById('signupPopup').style.display = 'none';
      document.getElementById('registerPopup').style.display = 'flex'; // Navigate back to Register Popup
    } else {
      alert('Please fill all fields.');
    }
  });
});


// Product data: 6 images, names, and prices for each product
const product1Data = [
  { image: "Blinkitimages/homeimages/home13.png", name: "Ink blue pen", price: "₹29" },
  { image: "Blinkitimages/homeimages/home12.png", name: "Gift combo", price: "₹39" },
  { image: "Blinkitimages/homeimages/home11.png", name: "Carrot", price: "₹25" },
  { image: "Blinkitimages/homeimages/home14.png", name: "Fruits and vegetables", price: "₹19" },
  { image: "Blinkitimages/homeimages/home9.png", name: "Electronics and accessories", price: "₹59" },
  { image: "Blinkitimages/homeimages/home10.png", name: "Airpod Band", price: "₹35" }
];


const product2Data = [
  { image: "Blinkitimages/homeimages/home12.png", name: "Gift combo", price: "₹39" },
  { image: "Blinkitimages/homeimages/home9.png", name: "Electronics and accessories", price: "₹59" },
  { image: "Blinkitimages/homeimages/home13.png", name: "Ink blue pen", price: "₹29" },
  { image: "Blinkitimages/homeimages/home11.png", name: "Carrot", price: "₹25" },
  { image: "Blinkitimages/homeimages/home10.png", name: "Airpod Band", price: "₹35" },
  { image: "Blinkitimages/homeimages/home14.png", name: "Fruits and vegetables", price: "₹19" }
];


let currentImageIndex1 = 0;
let currentImageIndex2 = 0;

// Function to update product details based on the image index
function updateProductDetails() {
  // Product 1
  document.getElementById("product1-image").src =
    product1Data[currentImageIndex1].image;
  document.getElementById("product1-name").textContent =
    product1Data[currentImageIndex1].name;
  document.getElementById("product1-price").innerHTML =
    `Price ${product1Data[currentImageIndex1].price} 
     <i class="bi bi-cart-fill ms-2 cart-icon"></i>`;

  // Product 2
  document.getElementById("product2-image").src =
    product2Data[currentImageIndex2].image;
  document.getElementById("product2-name").textContent =
    product2Data[currentImageIndex2].name;
  document.getElementById("product2-price").innerHTML =
    `Price ${product2Data[currentImageIndex2].price} 
     <i class="bi bi-cart-fill ms-2 cart-icon"></i>`;
  // Move to next item
  currentImageIndex1 = (currentImageIndex1 + 1) % product1Data.length;
  currentImageIndex2 = (currentImageIndex2 + 1) % product2Data.length;
}

// Update the product details every 3 seconds
setInterval(updateProductDetails, 1000);


// JavaScript to handle form submission and show success message
  document.getElementById('queryForm').addEventListener('submit', function(event) {
    event.preventDefault(); // Prevent form submission to avoid page reload
    
    // Show success message
    document.getElementById('successMessage').style.display = 'block';

    // Optionally, clear the form after successful submission
    document.getElementById('queryForm').reset();
  });