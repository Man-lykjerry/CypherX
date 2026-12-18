
const CART_KEY = "cypherXCart";
const CART_PROMO_KEY = "cypherXCartPromo";
const VALID_PROMO_CODE = "cy3ph3r";
const PROMO_DISCOUNT_RATE = 0.20;

const cartItemsContainer = document.getElementById("cart-items");
const emptyCartMessage = document.getElementById("cart-empty");
const clearCartButton = document.getElementById("clear-cart");
const checkoutButton = document.getElementById("cart-checkout");

const promoInput = document.getElementById("cart-promo-code");
const applyPromoButton = document.getElementById("apply-cart-promo");
const promoMessage = document.getElementById("cart-promo-message");

function getCart() {
    try {
        const savedCart = JSON.parse(
            sessionStorage.getItem(CART_KEY) || "[]"
        );

        if (!Array.isArray(savedCart)) return [];

        return savedCart.filter(item =>
            item &&
            typeof item.id === "string" &&
            Number.isFinite(Number(item.basePrice)) &&
            Number.isInteger(Number(item.quantity)) &&
            Number(item.quantity) > 0
        ).map(item => ({
            ...item,
            quantity: Number(item.quantity)
        }));
    } catch (error) {
        console.error("Could not read the CypherX cart:", error);
        return [];
    }
}

function saveCart(cart) {
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function getCartPromo() {
    try {
        const promo = JSON.parse(
            sessionStorage.getItem(CART_PROMO_KEY) || "null"
        );

        if (!promo || typeof promo !== "object") {
            return { code: "", applied: false };
        }

        // Only the recognized code can activate a discount.
        const applied =
            promo.applied === true &&
            String(promo.code || "").toLowerCase() === VALID_PROMO_CODE;

        return {
            code: String(promo.code || ""),
            applied
        };
    } catch (error) {
        return { code: "", applied: false };
    }
}

function saveCartPromo(promo) {
    sessionStorage.setItem(CART_PROMO_KEY, JSON.stringify(promo));
}

function formatPrice(amount) {
    const value = Number(amount);

    if (!Number.isFinite(value)) return "$0.00";

    return "$" + value.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getItemTotals(item) {
    const quantity = Number(item.quantity) || 1;
    const basePrice = Number(item.basePrice) || 0;
    const memoryCost = Number(item.memoryCost) || 0;
    const storageCost = Number(item.storageCost) || 0;
    const deliveryCost = Number(item.deliveryCost) || 0;

    // Delivery is charged once per cart line.
    const subtotal =
        (basePrice + memoryCost + storageCost) * quantity +
        deliveryCost;

    // Promo discounts are calculated once at cart level.
    return {
        subtotal,
        discount: 0,
        total: subtotal
    };
}

function renderCart() {
    const cart = getCart();
    const promo = getCartPromo();

    cartItemsContainer.innerHTML = "";

    let itemCount = 0;
    let subtotal = 0;

    cart.forEach(item => {
        const quantity = Number(item.quantity) || 1;
        const totals = getItemTotals(item);

        itemCount += quantity;
        subtotal += totals.subtotal;

        const specifications = [
            item.memory,
            item.storage,
            item.delivery
        ].filter(Boolean);

        const image = item.image
            ? `<img src="${escapeHtml(item.image)}"
                    alt="${escapeHtml(item.product)}"
                    class="cart-item-image">`
            : `<div class="cart-item-placeholder"
                    aria-hidden="true">🛍️</div>`;

        const card = document.createElement("article");
        card.className = "cart-item";
        card.dataset.itemId = item.id;

        card.innerHTML = `
            ${image}

            <div class="cart-item-details">
                <h3>${escapeHtml(item.product)}</h3>

                <p class="cart-item-specs">
                    ${escapeHtml(
                        specifications.join(" · ") || "Standard product"
                    )}
                </p>

                <p class="cart-item-price">
                    ${formatPrice(totals.subtotal / quantity)}
                    <span>per item, including allocated charges</span>
                </p>

                <div class="cart-item-controls">
                    <div class="cart-quantity" aria-label="Item quantity">
                        <button
                            type="button"
                            data-action="decrease"
                            aria-label="Decrease quantity"
                            ${quantity <= 1 ? "disabled" : ""}
                        >−</button>

                        <span>${quantity}</span>

                        <button
                            type="button"
                            data-action="increase"
                            aria-label="Increase quantity"
                        >+</button>
                    </div>

                    <button
                        type="button"
                        class="cart-remove-button"
                        data-action="remove"
                    >Remove</button>
                </div>
            </div>

            <strong class="cart-line-total">
                ${formatPrice(totals.subtotal)}
            </strong>
        `;

        cartItemsContainer.appendChild(card);
    });

    const discount = promo.applied
        ? subtotal * PROMO_DISCOUNT_RATE
        : 0;

    const total = subtotal - discount;

    document.getElementById("cart-item-count").textContent = itemCount;
    document.getElementById("cart-subtotal").textContent =
        formatPrice(subtotal);
    document.getElementById("cart-discount").textContent =
        "−" + formatPrice(discount);
    document.getElementById("cart-total").textContent =
        formatPrice(total);

    emptyCartMessage.hidden = cart.length !== 0;
    cartItemsContainer.hidden = cart.length === 0;
    clearCartButton.hidden = cart.length === 0;
    checkoutButton.disabled = cart.length === 0;

    if (promoInput) {
        promoInput.value = promo.code;
    }

    if (promoMessage) {
        if (promo.applied) {
            promoMessage.textContent =
                "Promo code applied! You saved " + formatPrice(discount) + ".";
            promoMessage.dataset.status = "success";
        } else if (promo.code) {
            promoMessage.textContent = "That promo code isn't valid.";
            promoMessage.dataset.status = "error";
        } else {
            promoMessage.textContent = "";
            promoMessage.dataset.status = "";
        }
    }

    if (applyPromoButton) {
        applyPromoButton.disabled = cart.length === 0;
    }
}

// Apply the promo code in the cart.
if (applyPromoButton && promoInput) {
    applyPromoButton.addEventListener("click", () => {
        const cart = getCart();
        const enteredCode = promoInput.value.trim();

        if (cart.length === 0) {
            if (promoMessage) {
                promoMessage.textContent =
                    "Add an item to your cart before applying a promo code.";
                promoMessage.dataset.status = "error";
            }
            return;
        }

        if (!enteredCode) {
            saveCartPromo({ code: "", applied: false });
            renderCart();

            if (promoMessage) {
                promoMessage.textContent = "Please enter a promo code.";
                promoMessage.dataset.status = "error";
            }
            return;
        }

        if (enteredCode.toLowerCase() === VALID_PROMO_CODE) {
            saveCartPromo({
                code: VALID_PROMO_CODE,
                applied: true
            });
        } else {
            saveCartPromo({
                code: enteredCode,
                applied: false
            });
        }

        renderCart();
    });
}

// Update quantities or remove products.
cartItemsContainer.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const card = button.closest(".cart-item");
    if (!card) return;

    const itemId = card.dataset.itemId;
    const action = button.dataset.action;
    const cart = getCart();
    const item = cart.find(entry => entry.id === itemId);

    if (!item) return;

    if (action === "increase") {
        item.quantity += 1;
    } else if (action === "decrease") {
        item.quantity = Math.max(1, item.quantity - 1);
    } else if (action === "remove") {
        saveCart(cart.filter(entry => entry.id !== itemId));
        renderCart();
        return;
    }

    saveCart(cart);
    renderCart();
});

// Clear all products from the cart.
clearCartButton.addEventListener("click", () => {
    if (!getCart().length) return;

    const confirmed = window.confirm(
        "Are you sure you want to remove all items from your cart?"
    );

    if (!confirmed) return;

    saveCart([]);
    saveCartPromo({ code: "", applied: false });
    renderCart();
});

// Prepare the multi-item order and send it to checkout.
checkoutButton.addEventListener("click", () => {
    const cart = getCart();

    if (cart.length === 0) return;

    const promo = getCartPromo();

    let subtotal = 0;
    let discount = 0;

    const items = cart.map(item => {
        const totals = getItemTotals(item);

        subtotal += totals.subtotal;

        const itemDiscount = promo.applied
            ? totals.subtotal * PROMO_DISCOUNT_RATE
            : 0;

        discount += itemDiscount;

        return {
            id: item.id,
            product: item.product,
            image: item.image || "",
            quantity: Number(item.quantity),
            basePrice: Number(item.basePrice) || 0,
            memory: item.memory || "",
            memoryCost: Number(item.memoryCost) || 0,
            storage: item.storage || "",
            storageCost: Number(item.storageCost) || 0,
            delivery: item.delivery || "",
            deliveryCost: Number(item.deliveryCost) || 0,
            promoCode: promo.applied ? VALID_PROMO_CODE : "",
            promoApplied: promo.applied
        };
    });

    const order = {
        items,
        promoCode: promo.applied ? VALID_PROMO_CODE : "",
        promoApplied: promo.applied,
        subtotal,
        discount,
        total: subtotal - discount
    };

    try {
        sessionStorage.setItem("cypherXOrder", JSON.stringify(order));
        window.location.href = "checkout.html";
    } catch (error) {
        console.error("Could not prepare checkout:", error);
        alert("We couldn't prepare your order. Please try again.");
    }
});

renderCart();
