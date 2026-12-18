
const orderData = sessionStorage.getItem("cypherXOrder");

const checkoutContent = document.getElementById("checkout-content");
const checkoutError = document.getElementById("checkout-error");
const customerForm = document.getElementById("customer-form");
const confirmButton = document.getElementById("confirm-order");
const orderMessage = document.getElementById("order-message");
const backButton = document.getElementById("back-to-configurator");

function formatPrice(amount) {
    const value = Number(amount);

    if (!Number.isFinite(value)) {
        return "$0.00";
    }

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
    const quantity = Math.max(1, Number(item.quantity) || 1);
    const basePrice = Number(item.basePrice) || 0;
    const memoryCost = Number(item.memoryCost) || 0;
    const storageCost = Number(item.storageCost) || 0;
    const deliveryCost = Number(item.deliveryCost) || 0;

    const subtotal =
        (basePrice + memoryCost + storageCost) * quantity +
        deliveryCost;

    const discount = item.promoApplied
        ? subtotal * 0.20
        : 0;

    return {
        subtotal,
        discount,
        total: subtotal - discount
    };
}

function getOrderTotals(order) {
    const calculated = order.items.reduce((totals, item) => {
        const itemTotals = getItemTotals(item);

        totals.subtotal += itemTotals.subtotal;
        totals.discount += itemTotals.discount;

        return totals;
    }, { subtotal: 0, discount: 0 });

    return {
        subtotal: Number.isFinite(Number(order.subtotal))
            ? Number(order.subtotal)
            : calculated.subtotal,

        discount: Number.isFinite(Number(order.discount))
            ? Number(order.discount)
            : calculated.discount,

        total: Number.isFinite(Number(order.total))
            ? Number(order.total)
            : calculated.subtotal - calculated.discount
    };
}

function getOrderFromStorage() {
    if (!orderData) {
        return null;
    }

    try {
        const order = JSON.parse(orderData);

        // Support the new multi-item cart format.
        if (order && Array.isArray(order.items) && order.items.length) {
            return order;
        }

        // Support an older single-product order if one exists.
        if (order && typeof order.product === "string") {
            return {
                items: [{
                    id: "legacy-product",
                    product: order.product,
                    image: order.image || "",
                    quantity: 1,
                    basePrice: Number(order.basePrice) || 0,
                    memory: order.memory || "",
                    memoryCost: Number(order.memoryCost) || 0,
                    storage: order.storage || "",
                    storageCost: Number(order.storageCost) || 0,
                    delivery: order.delivery || "",
                    deliveryCost: Number(order.deliveryCost) || 0,
                    promoApplied: Boolean(order.promoApplied)
                }],
                subtotal: Number(order.subtotal) || 0,
                discount: Number(order.discount) || 0,
                total: Number(order.total) || 0
            };
        }

        return null;
    } catch (error) {
        console.error("Could not read the order:", error);
        return null;
    }
}

const order = getOrderFromStorage();

function renderOrderSummary(order) {
    const totals = getOrderTotals(order);

    const productsHtml = order.items.map(item => {
        const quantity = Math.max(1, Number(item.quantity) || 1);
        const itemTotals = getItemTotals(item);

        const productName = item.product || "Unnamed product";
        const imageHtml = item.image
            ? `<img src="${escapeHtml(item.image)}"
                    alt="${escapeHtml(productName)}">`
            : `<div class="cart-item-placeholder"
                    aria-hidden="true">🛍️</div>`;

        const specifications = [
            item.memory,
            item.storage,
            item.delivery
        ].filter(Boolean);

        return `
            <div class="checkout-product">
                ${imageHtml}

                <div>
                    <h2>${escapeHtml(productName)}</h2>
                    <p>Quantity: ${quantity}</p>

                    ${specifications.map(spec => `
                        <p>${escapeHtml(spec)}</p>
                    `).join("")}

                    <p>
                        <strong>Item total:
                            ${formatPrice(itemTotals.total)}
                        </strong>
                    </p>
                </div>
            </div>

            <section class="checkout-card">
                <h3>${escapeHtml(productName)} — Price Breakdown</h3>

                <div class="checkout-row">
                    <span>Base price × ${quantity}</span>
                    <span>${formatPrice((Number(item.basePrice) || 0) * quantity)}</span>
                </div>

                ${item.memory ? `
                    <div class="checkout-row">
                        <span>${escapeHtml(item.memory)} × ${quantity}</span>
                        <span>${formatPrice((Number(item.memoryCost) || 0) * quantity)}</span>
                    </div>
                ` : ""}

                ${item.storage ? `
                    <div class="checkout-row">
                        <span>${escapeHtml(item.storage)} × ${quantity}</span>
                        <span>${formatPrice((Number(item.storageCost) || 0) * quantity)}</span>
                    </div>
                ` : ""}

                <div class="checkout-row">
                    <span>${escapeHtml(item.delivery || "Delivery")}</span>
                    <span>${formatPrice(item.deliveryCost)}</span>
                </div>

                <div class="checkout-row">
                    <span>Item subtotal</span>
                    <span>${formatPrice(itemTotals.subtotal)}</span>
                </div>

                ${itemTotals.discount > 0 ? `
                    <div class="checkout-row discount-row">
                        <span>Promo discount</span>
                        <span>−${formatPrice(itemTotals.discount)}</span>
                    </div>
                ` : ""}

                <div class="checkout-row total-row">
                    <strong>Item total</strong>
                    <strong>${formatPrice(itemTotals.total)}</strong>
                </div>
            </section>
        `;
    }).join("");

    checkoutContent.innerHTML = `
        <h2>Review Your Order</h2>

        ${productsHtml}

        <section class="checkout-card">
            <h2>Order Summary</h2>

            <div class="checkout-row">
                <span>Subtotal</span>
                <span>${formatPrice(totals.subtotal)}</span>
            </div>

            <div class="checkout-row discount-row">
                <span>Promo discount</span>
                <span>−${formatPrice(totals.discount)}</span>
            </div>

            <div class="checkout-row total-row">
                <strong>Total</strong>
                <strong>${formatPrice(totals.total)}</strong>
            </div>
        </section>
    `;

    checkoutContent.hidden = false;
    checkoutError.hidden = true;
    customerForm.hidden = false;
}

// Display the order summary.
if (!order) {
    checkoutContent.hidden = true;
    checkoutError.hidden = false;
    customerForm.hidden = true;
} else {
    renderOrderSummary(order);
}

// Generate the customer order receipt.
customerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!order || !customerForm.reportValidity()) {
        return;
    }

    const customer = {
        fullName: document.getElementById("customer-name").value.trim(),
        email: document.getElementById("customer-email").value.trim(),
        phone: document.getElementById("customer-phone").value.trim(),
        state: document.getElementById("customer-state").value.trim(),
        address: document.getElementById("customer-address").value.trim(),
        city: document.getElementById("customer-city").value.trim()
    };

    const totals = getOrderTotals(order);
    const receipt = document.getElementById("receipt");

    const receiptNumber =
        "CX-" + Date.now().toString().slice(-8);

    const orderDate = new Date().toLocaleString("en-NG", {
        dateStyle: "medium",
        timeStyle: "short"
    });

    sessionStorage.setItem(
        "cypherXCustomer",
        JSON.stringify(customer)
    );

    sessionStorage.setItem(
        "cypherXReceipt",
        JSON.stringify({
            receiptNumber,
            orderDate,
            customer,
            order
        })
    );

    const receiptItemsHtml = order.items.map(item => {
        const quantity = Math.max(1, Number(item.quantity) || 1);
        const itemTotals = getItemTotals(item);

        return `
            <div class="receipt-section">
                <h4>${escapeHtml(item.product || "Unnamed product")}</h4>

                <p><strong>Quantity:</strong> ${quantity}</p>

                ${item.memory ? `
                    <p><strong>Memory:</strong> ${escapeHtml(item.memory)}</p>
                ` : ""}

                ${item.storage ? `
                    <p><strong>Storage:</strong> ${escapeHtml(item.storage)}</p>
                ` : ""}

                ${item.delivery ? `
                    <p><strong>Delivery:</strong> ${escapeHtml(item.delivery)}</p>
                ` : ""}

                <div class="checkout-row">
                    <span>Base price × ${quantity}</span>
                    <span>${formatPrice((Number(item.basePrice) || 0) * quantity)}</span>
                </div>

                ${item.memory ? `
                    <div class="checkout-row">
                        <span>Memory upgrade × ${quantity}</span>
                        <span>${formatPrice((Number(item.memoryCost) || 0) * quantity)}</span>
                    </div>
                ` : ""}

                ${item.storage ? `
                    <div class="checkout-row">
                        <span>Storage upgrade × ${quantity}</span>
                        <span>${formatPrice((Number(item.storageCost) || 0) * quantity)}</span>
                    </div>
                ` : ""}

                <div class="checkout-row">
                    <span>Delivery fee</span>
                    <span>${formatPrice(item.deliveryCost)}</span>
                </div>

                <div class="checkout-row">
                    <span>Item subtotal</span>
                    <span>${formatPrice(itemTotals.subtotal)}</span>
                </div>

                ${itemTotals.discount > 0 ? `
                    <div class="checkout-row discount-row">
                        <span>Promo discount</span>
                        <span>−${formatPrice(itemTotals.discount)}</span>
                    </div>
                ` : ""}

                <div class="checkout-row total-row">
                    <strong>Item total</strong>
                    <strong>${formatPrice(itemTotals.total)}</strong>
                </div>
            </div>
        `;
    }).join("");

    receipt.innerHTML = `
        <div class="receipt-header">
            <h2>CypherX</h2>
            <p>ORDER RECEIPT</p>
            <span>Thank you for choosing CypherX.</span>
        </div>

        <div class="receipt-meta">
            <div>
                <strong>Receipt Number</strong>
                <span>${escapeHtml(receiptNumber)}</span>
            </div>
            <div>
                <strong>Order Date</strong>
                <span>${escapeHtml(orderDate)}</span>
            </div>
        </div>

        <div class="receipt-section">
            <h3>Customer Information</h3>
            <p><strong>Name:</strong> ${escapeHtml(customer.fullName)}</p>
            <p><strong>Email:</strong> ${escapeHtml(customer.email)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(customer.phone)}</p>
            <p><strong>Delivery Address:</strong>
                ${escapeHtml(customer.address)},
                ${escapeHtml(customer.city)},
                ${escapeHtml(customer.state)}
            </p>
        </div>

        <div class="receipt-section">
            <h3>Order Details</h3>
            ${receiptItemsHtml}
        </div>

        <div class="receipt-section">
            <h3>Payment Summary</h3>

            <div class="checkout-row">
                <span>Subtotal</span>
                <span>${formatPrice(totals.subtotal)}</span>
            </div>

            <div class="checkout-row discount-row">
                <span>Promo discount</span>
                <span>−${formatPrice(totals.discount)}</span>
            </div>

            <div class="checkout-row total-row">
                <strong>Total</strong>
                <strong>${formatPrice(totals.total)}</strong>
            </div>
        </div>

        <div class="receipt-footer">
            <p>We appreciate your business!</p>
            <small>
                This is a demonstration receipt. It does not confirm
                that payment has been received.
            </small>
        </div>

        <button type="button" id="print-receipt"
            class="checkout-button print-button">
            Print / Save as PDF
        </button>
    `;

    receipt.hidden = false;
    customerForm.hidden = true;

    orderMessage.textContent =
        "Your order receipt has been generated successfully.";

    receipt.querySelector("#print-receipt").addEventListener(
        "click",
        function () {
            window.print();
        }
    );

    receipt.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// Return to the configurator.
backButton.addEventListener("click", function () {
    window.location.href = "MACBOOK purchase page.html";
});
