
const products = [
    {
        id: "imac",
        name: "iMac Desktop",
        category: "Desktops",
        price: 1299,
        description: "A customizable desktop for work and creativity.",
        image: "images/mac-book-1.jfif",
        action: "Customize",
        link: "MACBOOK purchase page.html"
    },
    {
        id: "desktop-pc",
        name: "Performance Desktop PC",
        category: "Desktops",
        price: 899,
        description: "A powerful desktop for everyday computing.",
        emoji: "🖥️"
    },
    {
        id: "macbook",
        name: "MacBook Laptop",
        category: "Laptops",
        price: 1499,
        description: "Portable computing for work and creativity.",
        emoji: "💻"
    },
    {
        id: "dell-laptop",
        name: "Dell Laptop",
        category: "Laptops",
        price: 599,
        description: "A practical laptop for study and productivity.",
        emoji: "💻"
    },
    {
        id: "iphone",
        name: "iPhone",
        category: "Phones",
        price: 799,
        description: "A smartphone for photography and everyday use.",
        emoji: "📱"
    },
    {
        id: "galaxy",
        name: "Samsung Galaxy Phone",
        category: "Phones",
        price: 699,
        description: "A versatile smartphone for work and entertainment.",
        emoji: "📱"
    },
    {
        id: "ipad",
        name: "iPad Tablet",
        category: "Tablets",
        price: 499,
        description: "A tablet for reading, creativity and productivity.",
        emoji: "📱"
    },
    {
        id: "android-tablet",
        name: "Android Tablet",
        category: "Tablets",
        price: 299,
        description: "A tablet for browsing, videos and everyday tasks.",
        emoji: "📱"
    },
    {
        id: "keyboard",
        name: "Wireless Keyboard",
        category: "Accessories",
        price: 49,
        description: "A clean, convenient addition to your desk.",
        emoji: "⌨️"
    },
    {
        id: "headphones",
        name: "Wireless Headphones",
        category: "Accessories",
        price: 89,
        description: "Enjoy music, calls and entertainment.",
        emoji: "🎧"
    },
    {
        id: "mouse",
        name: "Wireless Mouse",
        category: "Accessories",
        price: 29,
        description: "Comfortable control for your computer setup.",
        emoji: "🖱️"
    },
    {
        id: "charger",
        name: "Fast Charger",
        category: "Accessories",
        price: 25,
        description: "A convenient charging accessory for compatible devices.",
        emoji: "🔌"
    }
];

const productGrid = document.getElementById("product-grid");
const searchInput = document.getElementById("catalogue-search");
const sortSelect = document.getElementById("sort-products");
const productCount = document.getElementById("product-count");
const noProducts = document.getElementById("no-products");
const categoryButtons = document.querySelectorAll(".category-button");

let selectedCategory = "All";

function formatPrice(price) {
    return "$" + price.toLocaleString("en-US");
}

function createProductCard(product) {
    const imageContent = product.image
        ? `<img src="${product.image}" alt="${product.name}" loading="lazy">`
        : `<span class="catalogue-placeholder" aria-hidden="true">${product.emoji}</span>`;

    const action = product.link
        ? `<a class="catalogue-action" href="${product.link}">${product.action}</a>`
        : `<span class="catalogue-action disabled">Coming soon</span>`;

    return `
        <article class="catalogue-card">
            <div class="catalogue-image">
                ${imageContent}
            </div>

            <div class="catalogue-card-content">
                <p class="catalogue-card-category">${product.category}</p>
                <h3>${product.name}</h3>
                <p class="catalogue-card-description">${product.description}</p>

                <div class="catalogue-card-bottom">
                    <span class="catalogue-price">${formatPrice(product.price)}</span>
                    ${action}
                </div>
            </div>
        </article>
    `;
}

function displayProducts() {
    const searchTerm = searchInput.value.trim().toLowerCase();

    let filteredProducts = products.filter(product => {
        const matchesCategory =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        const searchableText =
            `${product.name} ${product.category} ${product.description}`.toLowerCase();

        const matchesSearch = searchableText.includes(searchTerm);

        return matchesCategory && matchesSearch;
    });

    const sortOption = sortSelect.value;

    if (sortOption === "price-low") {
        filteredProducts.sort((a, b) => a.price - b.price);
    } else if (sortOption === "price-high") {
        filteredProducts.sort((a, b) => b.price - a.price);
    } else if (sortOption === "name") {
        filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
    }

    productGrid.innerHTML = filteredProducts
        .map(createProductCard)
        .join("");

    productCount.textContent =
        `${filteredProducts.length} product${filteredProducts.length === 1 ? "" : "s"}`;

    noProducts.hidden = filteredProducts.length !== 0;
    productGrid.hidden = filteredProducts.length === 0;
}

categoryButtons.forEach(button => {
    button.addEventListener("click", () => {
        selectedCategory = button.dataset.category;

        categoryButtons.forEach(item => {
            item.classList.toggle("active", item === button);
        });

        displayProducts();
    });
});

searchInput.addEventListener("input", displayProducts);
sortSelect.addEventListener("change", displayProducts);

displayProducts();
