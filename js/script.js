
const basePrice = 1299;

const memoryPrices = {
    "ram-8gb": 0,
    "ram-16gb": 180
};

const storagePrices = {
    "ssd-256gb": 0,
    "ssd-512gb": 100,
    "ssd-1tb": 180
};

const deliveryPrices = {
    "regular-delivery": 0,
    "fast-delivery": 20
};

let selectedMemory = "ram-8gb";
let selectedStorage = "ssd-256gb";
let selectedDelivery = "regular-delivery";

const $ = id => document.getElementById(id);

const money = amount =>
    amount.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });

function updateCartCount() {
    const countBadge = document.getElementById("header-cart-count");
    const cartLink = document.querySelector(".header-cart");

    if (!countBadge) return;

    let cart = [];

    try {
        cart = JSON.parse(
            sessionStorage.getItem("cypherXCart") || "[]"
        );

        if (!Array.isArray(cart)) {
            cart = [];
        }
    } catch (error) {
        console.error("Could not read cart count:", error);
    }

    const totalQuantity = cart.reduce((total, item) => {
        return total + Math.max(0, Number(item.quantity) || 0);
    }, 0);

    countBadge.textContent = totalQuantity > 99
        ? "99+"
        : String(totalQuantity);

    countBadge.hidden = totalQuantity === 0;

    if (cartLink) {
        cartLink.setAttribute(
            "aria-label",
            `Shopping cart, ${totalQuantity} ${totalQuantity === 1 ? "item" : "items"}`
        );
    }
}

updateCartCount();

function selectOption(ids, selectedId) {
    ids.forEach(id => {
        const button = $(id);

        if (!button) return;

        const selected = id === selectedId;

        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

function updatePrice() {
    const memoryCost = memoryPrices[selectedMemory];
    const storageCost = storagePrices[selectedStorage];
    const deliveryCost = deliveryPrices[selectedDelivery];

    // The configurator shows the full price.
    // Any promo discount is applied later in the cart.
    const total =
        basePrice + memoryCost + storageCost + deliveryCost;

    $("best-price-amount").textContent = money(basePrice);
    $("base-summary-amount").textContent = money(basePrice);
    $("ram-price-amount").textContent = money(memoryCost);
    $("ssd-price-amount").textContent = money(storageCost);
    $("delivery-price-amount").textContent = money(deliveryCost);
    $("total-price-amount").textContent = money(total);
    $("final-total-amount").textContent = money(total);

    $("memory-description").textContent =
        selectedMemory === "ram-8gb"
            ? "8GB unified memory"
            : "16GB unified memory";

    const storageDescription = {
        "ssd-256gb": "256GB SSD storage",
        "ssd-512gb": "512GB SSD storage",
        "ssd-1tb": "1TB SSD storage"
    };

    $("storage-description").textContent =
        storageDescription[selectedStorage];

    const memoryLabel =
        selectedMemory === "ram-8gb" ? "8GB" : "16GB";

    const storageLabel = {
        "ssd-256gb": "256GB",
        "ssd-512gb": "512GB",
        "ssd-1tb": "1TB"
    }[selectedStorage];

    $("summary-specs").textContent =
        `${memoryLabel} memory · ${storageLabel} SSD`;
}

// Memory selection
["ram-8gb", "ram-16gb"].forEach(id => {
    $(id).addEventListener("click", () => {
        selectedMemory = id;
        selectOption(["ram-8gb", "ram-16gb"], id);
        updatePrice();
    });
});

// SSD selection
const storageIds = ["ssd-256gb", "ssd-512gb", "ssd-1tb"];

storageIds.forEach(id => {
    $(id).addEventListener("click", () => {
        selectedStorage = id;
        selectOption(storageIds, id);
        updatePrice();
    });
});

// Delivery selection
const deliveryIds = ["regular-delivery", "fast-delivery"];

deliveryIds.forEach(id => {
    $(id).addEventListener("click", () => {
        selectedDelivery = id;
        selectOption(deliveryIds, id);
        updatePrice();
    });
});

// Initial configurator state
selectOption(["ram-8gb", "ram-16gb"], selectedMemory);
selectOption(storageIds, selectedStorage);
selectOption(deliveryIds, selectedDelivery);
updatePrice();

// Toggle between the front and back iMac images
const imacImage = document.getElementById("imac-image");

let showingBack = false;

if (imacImage) {
    imacImage.addEventListener("click", () => {
        showingBack = !showingBack;

        if (showingBack) {
            imacImage.src = "images/mac-book-2.jfif";
            imacImage.alt = "Back view of the iMac";
            imacImage.title = "Click to view the front of the iMac";
        } else {
            imacImage.src = "images/mac-book-1.jfif";
            imacImage.alt = "Front view of the iMac";
            imacImage.title = "Click to view the back of the iMac";
        }
    });
}

/* PRESERVE CONFIGURATOR SELECTIONS */
const configuratorStateKey = "cypherXSelections";

function getSelectedButtonId(selector, fallbackId) {
    return document.querySelector(selector)?.id || fallbackId;
}

function saveConfiguratorSelections() {
    const selections = {
        memory: getSelectedButtonId(
            'button[id^="ram-"][aria-pressed="true"]',
            selectedMemory
        ),

        storage: getSelectedButtonId(
            'button[id^="ssd-"][aria-pressed="true"]',
            selectedStorage
        ),

        delivery: getSelectedButtonId(
            'button[id$="-delivery"][aria-pressed="true"]',
            selectedDelivery
        )
    };

    try {
        sessionStorage.setItem(
            configuratorStateKey,
            JSON.stringify(selections)
        );
    } catch (error) {
        console.error(
            "Could not save configurator selections:",
            error
        );
    }
}

// Save changes whenever the customer selects an option.
document.addEventListener("click", event => {
    const button = event.target.closest("button");

    if (!button) return;

    if (
        button.id.startsWith("ram-") ||
        button.id.startsWith("ssd-") ||
        button.id.endsWith("-delivery")
    ) {
        setTimeout(saveConfiguratorSelections, 0);
    }
});

// Restore the previous configuration when the page loads.
function restoreConfiguratorSelections() {
    let savedSelections;

    try {
        const saved = sessionStorage.getItem(
            configuratorStateKey
        );

        if (!saved) return;

        savedSelections = JSON.parse(saved);
    } catch (error) {
        console.error(
            "Could not read saved configurator selections:",
            error
        );
        return;
    }

    const validSelections = [
        {
            id: savedSelections.memory,
            allowed: ["ram-8gb", "ram-16gb"]
        },
        {
            id: savedSelections.storage,
            allowed: storageIds
        },
        {
            id: savedSelections.delivery,
            allowed: deliveryIds
        }
    ];

    validSelections.forEach(({ id, allowed }) => {
        if (!id || !allowed.includes(id)) return;

        const button = document.getElementById(id);

        if (button && button.getAttribute("aria-pressed") !== "true") {
            button.click();
        }
    });

    saveConfiguratorSelections();
}

restoreConfiguratorSelections();

/* ADD CONFIGURED iMAC TO CART */
const addToCartButton = document.getElementById("add-to-cart");

if (addToCartButton) {
    addToCartButton.addEventListener("click", () => {
        const cartKey = "cypherXCart";

        const memoryLabels = {
            "ram-8gb": "8GB Unified Memory",
            "ram-16gb": "16GB Unified Memory"
        };

        const storageLabels = {
            "ssd-256gb": "256GB SSD",
            "ssd-512gb": "512GB SSD",
            "ssd-1tb": "1TB SSD"
        };

        const deliveryLabels = {
            "regular-delivery": "Regular Delivery",
            "fast-delivery": "Express Delivery"
        };

        const memoryCost = memoryPrices[selectedMemory];
        const storageCost = storagePrices[selectedStorage];
        const deliveryCost = deliveryPrices[selectedDelivery];

        // The configuration ID is independent of any promo code.
        const configurationId = [
            "imac",
            selectedMemory,
            selectedStorage,
            selectedDelivery
        ].join("-");

        const newItem = {
            id: configurationId,
            name: "CypherX iMac",
            product: "CypherX iMac",
            image: showingBack
                ? "images/mac-book-2.jfif"
                : "images/mac-book-1.jfif",
            basePrice: basePrice,
            memory: memoryLabels[selectedMemory],
            memoryCost: memoryCost,
            storage: storageLabels[selectedStorage],
            storageCost: storageCost,
            delivery: deliveryLabels[selectedDelivery],
            deliveryCost: deliveryCost,
            quantity: 1
        };

        let cart = [];

        try {
            cart = JSON.parse(
                sessionStorage.getItem(cartKey) || "[]"
            );

            if (!Array.isArray(cart)) {
                cart = [];
            }
        } catch (error) {
            console.error("Could not read the cart:", error);
            cart = [];
        }

        // Increase quantity if the same configuration is already in the cart.
        const existingItem = cart.find(
            item => item.id === configurationId
        );

        if (existingItem) {
            existingItem.quantity =
                (Number(existingItem.quantity) || 1) + 1;
        } else {
            cart.push(newItem);
        }

        try {
            sessionStorage.setItem(
                cartKey,
                JSON.stringify(cart)
            );
updateCartCount();
            const message = document.getElementById("cart-message");

            if (message) {
                message.textContent =
                    "iMac added to your cart successfully!";
            }
        } catch (error) {
            console.error("Could not save the cart:", error);

            const message = document.getElementById("cart-message");

            if (message) {
                message.textContent =
                    "Unable to save your cart. Please try again.";
            }
        }
    });
}
