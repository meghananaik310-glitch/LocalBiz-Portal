
const businessUserName = document.getElementById("businessUserName");
const productForm = document.getElementById("productForm");
const offerForm = document.getElementById("offerForm");

let currentUser = null;
let myProducts = [];
let allOffers = [];
let myOffers = [];
let myReviews = [];
let categoryChart = null;

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers
        }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong");
    }

    return result;
}

// Check business login
async function checkBusinessLogin() {
    try {
        const result = await apiRequest("/api/me");

        if (!result.loggedIn || result.user.role !== "business") {
            window.location.href = "login.html";
            return;
        }

        currentUser = result.user;
        businessUserName.textContent = currentUser.name;

        await loadDashboard();
    } catch (error) {
        window.location.href = "login.html";
    }
}

// Load all dashboard information
async function loadDashboard() {
    try {
        const [products, offers, reviews, notifications] =
            await Promise.all([
                apiRequest("/api/my-products"),
                apiRequest("/api/offers"),
                apiRequest("/api/reviews"),
                apiRequest("/api/notifications")
            ]);

        myProducts = products;
        allOffers = offers;
        myOffers = offers.filter(
            offer => String(offer.ownerId) === String(currentUser.id)
        );

        const productNames = myProducts.map(product => product.name);

        myReviews = reviews.filter(review =>
            productNames.includes(review.product)
        );

        displayProducts();
        loadOfferProducts();
        displayOffers();
        displayReviews();
        updateStatistics();
        updateAnalytics();

    } catch (error) {
        alert("Unable to load dashboard: " + error.message);
    }
}

// Display my products
function displayProducts() {
    const container = document.getElementById("myProductsContainer");

    if (myProducts.length === 0) {
        container.innerHTML = "<p>You have not added any products yet.</p>";
        return;
    }

    container.innerHTML = myProducts.map((product, index) => `
        <div class="product-card">
            ${product.image ? `<img src="${product.image}" alt="Product">` : ""}
            <h3>${escapeHTML(product.name)}</h3>
            <p>Business: ${escapeHTML(product.business)}</p>
            <p>Location: ${escapeHTML(product.location || "")}</p>
            <p>Category: ${escapeHTML(product.category)}</p>
            <p>Price: ₹${Number(product.price).toFixed(2)}</p>
            <p>${escapeHTML(product.description || "")}</p>
            <button onclick="editProduct(${index})">Edit</button>
            <button onclick="deleteProduct(${index})">Delete</button>
        </div>
    `).join("");
}
// Load products into the offer dropdown
function loadOfferProducts() {
    const select = document.getElementById("offerProduct");

    select.innerHTML = '<option value="">Choose your product</option>';

    myProducts.forEach(product => {
        select.innerHTML += `
            <option value="${product._id}">
                ${escapeHTML(product.name)} - ₹${Number(product.price).toFixed(2)}
            </option>
        `;
    });
}
// Add product
productForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    try {
        const imageFile = document.getElementById("productImage").files[0];
        let image = "";

        if (imageFile) {
            if (!imageFile.type.startsWith("image/")) {
                alert("Please select a valid image.");
                return;
            }

            if (imageFile.size > 1024 * 1024) {
                alert("Please select an image smaller than 1 MB.");
                return;
            }

            image = await readImage(imageFile);
        }

        const product = {
            business: document.getElementById("businessName").value.trim(),
            location: document.getElementById("businessLocation").value.trim(),
            name: document.getElementById("productName").value.trim(),
            description: document.getElementById("productDescription").value.trim(),
            category: document.getElementById("productCategory").value,
            price: Number(document.getElementById("productPrice").value),
            image
        };

        await apiRequest("/api/products", {
            method: "POST",
            body: JSON.stringify(product)
        });

        alert("Product added successfully!");
        productForm.reset();
        document.getElementById("imagePreview").innerHTML = "";
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
});

// Read selected image
function readImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Unable to read image."));
        reader.readAsDataURL(file);
    });
}

// Image preview
document.getElementById("productImage").addEventListener("change", function() {
    const preview = document.getElementById("imagePreview");
    const file = this.files[0];

    if (!file) {
        preview.innerHTML = "";
        return;
    }

    if (!file.type.startsWith("image/") || file.size > 1024 * 1024) {
        alert("Choose an image smaller than 1 MB.");
        this.value = "";
        preview.innerHTML = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        preview.innerHTML = `<img src="${reader.result}" alt="Preview" width="120">`;
    };
    reader.readAsDataURL(file);
});

// Edit product
async function editProduct(index) {
    const product = myProducts[index];

    const name = prompt("Product name:", product.name);
    if (name === null) return;

    const price = prompt("Product price:", product.price);
    if (price === null) return;

    const location = prompt("Product location:", product.location || "");
    if (location === null) return;

    const description = prompt("Product description:", product.description || "");
    if (description === null) return;

    const category = prompt(
        "Category (grocery, beauty, fashion, food):",
        product.category
    );
    if (category === null) return;

    const validCategories = ["grocery", "beauty", "fashion", "food"];

    if (
        !name.trim() ||
        !Number.isFinite(Number(price)) ||
        Number(price) <= 0 ||
        !validCategories.includes(category.trim().toLowerCase())
    ) {
        alert("Enter a valid name, positive price and category.");
        return;
    }

    // Choose a new product image
    const imageInput = document.createElement("input");
    imageInput.type = "file";
    imageInput.accept = "image/*";

    const newImage = await new Promise(resolve => {
        imageInput.addEventListener("change", () => {
            resolve(imageInput.files[0] || null);
        });

        imageInput.addEventListener("cancel", () => {
            resolve(null);
        });

        imageInput.click();
    });

    let updatedImage = product.image || "";

    if (newImage) {
        if (!newImage.type.startsWith("image/")) {
            alert("Please select an image file.");
            return;
        }

        if (newImage.size > 1024 * 1024) {
            alert("Image size must be less than 1 MB.");
            return;
        }

        updatedImage = await new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Unable to read image."));

            reader.readAsDataURL(newImage);
        });
    }

    try {
        await apiRequest(`/api/my-products/${index}`, {
            method: "PUT",
            body: JSON.stringify({
                name: name.trim(),
                business: product.business,
                location: location.trim(),
                description: description.trim(),
                category: category.trim().toLowerCase(),
                price: Number(price),
                image: updatedImage
            })
        });

        alert("Product updated successfully!");
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// Delete product
async function deleteProduct(index) {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
        await apiRequest(`/api/my-products/${index}`, {
            method: "DELETE"
        });

        alert("Product deleted successfully!");
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}
// Create offer
offerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    try {
        const selectedProductId = document.getElementById("offerProduct").value;

        const selectedProduct = myProducts.find(
            product => product._id === selectedProductId
        );

        if (!selectedProduct) {
            alert("Please select a valid product.");
            return;
        }

        const offer = {
            productId: selectedProduct._id,
            business: selectedProduct.business,
            title: document.getElementById("offerTitle").value.trim(),
            discount: Number(document.getElementById("discount").value),
            description: document.getElementById("offerDescription").value.trim(),
            expiryDate: document.getElementById("expiryDate").value
        };

        if (!offer.title || !offer.description ||
            !Number.isInteger(offer.discount) ||
            offer.discount < 1 || offer.discount > 100) {
            alert("Please enter valid offer details.");
            return;
        }

        await apiRequest("/api/offers", {
            method: "POST",
            body: JSON.stringify(offer)
        });

        let message = "Offer created successfully!";

        try {
            await apiRequest("/api/notifications", {
                method: "POST",
                body: JSON.stringify({
                    title: "New Offer Available!",
                    message: `${offer.business}: ${offer.title} - ${offer.discount}% discount`,
                    date: new Date().toLocaleDateString()
                })
            });
        } catch (notificationError) {
            message += " However, the notification could not be created.";
        }

        alert(message);
        offerForm.reset();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
});
// Display offers
function displayOffers() {
    const container = document.getElementById("offersList");

    if (myOffers.length === 0) {
        container.innerHTML = "<p>You have not created any offers.</p>";
        return;
    }

    container.innerHTML = myOffers.map(offer => {
        const originalIndex = allOffers.indexOf(offer);

        return `
            <div class="offer-card">
                <h3>${escapeHTML(offer.title)}</h3>
                <p>Business: ${escapeHTML(offer.business)}</p>
                <p>Discount: ${Number(offer.discount)}%</p>
                <p>${escapeHTML(offer.description || "")}</p>
                <p>Expiry: ${escapeHTML(offer.expiryDate || "Not specified")}</p>
                <button onclick="deleteOffer(${originalIndex})">Delete Offer</button>
            </div>
        `;
    }).join("");
}

// Delete offer
async function deleteOffer(index) {
    if (!confirm("Delete this offer?")) return;

    try {
        await apiRequest(`/api/offers/${index}`, {
            method: "DELETE"
        });

        alert("Offer deleted successfully!");
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// Display reviews
function displayReviews() {
    const container = document.getElementById("businessReviews");

    if (myReviews.length === 0) {
        container.innerHTML = "<p>No customer reviews yet.</p>";
        return;
    }

    container.innerHTML = myReviews.map(review => `
        <div class="review-card">
            <h3>${escapeHTML(review.product)}</h3>
            <p>Rating: ${Number(review.rating)} ⭐</p>
            <p>${escapeHTML(review.text)}</p>
            <small>${escapeHTML(review.date || "")}</small>
        </div>
    `).join("");
}


// Update statistics
function updateStatistics() {
    document.getElementById("totalProducts").textContent = myProducts.length;
    document.getElementById("totalOffers").textContent = myOffers.length;
    document.getElementById("totalReviews").textContent = myReviews.length;

    const average = myReviews.length
        ? myReviews.reduce((sum, review) => sum + Number(review.rating), 0) / myReviews.length
        : 0;

    document.getElementById("averageRating").textContent =
        average.toFixed(1) + " ⭐";
}

// Update analytics
function updateAnalytics() {
    const categoryCounts = {};

    myProducts.forEach(product => {
        categoryCounts[product.category] =
            (categoryCounts[product.category] || 0) + 1;
    });

    const categoryContainer = document.getElementById("categoryAnalytics");

    categoryContainer.innerHTML = Object.entries(categoryCounts).length
        ? Object.entries(categoryCounts).map(([category, count]) =>
            `<p class="category-stat">${escapeHTML(category)}: ${count} products</p>`
          ).join("")
        : "<p>No product data available.</p>";

    const reviewCounts = {};

    myReviews.forEach(review => {
        reviewCounts[review.product] = (reviewCounts[review.product] || 0) + 1;
    });

    const popular = Object.entries(reviewCounts).sort((a, b) => b[1] - a[1]);

    document.getElementById("mostReviewedProducts").innerHTML =
        popular.length
            ? popular.map(([name, count]) =>
                `<p>${escapeHTML(name)}: ${count} reviews</p>`
              ).join("")
            : "<p>No reviewed products yet.</p>";

    if (typeof Chart !== "undefined") {
        const canvas = document.getElementById("categoryChart");

        if (categoryChart) categoryChart.destroy();

        categoryChart = new Chart(canvas, {
            type: "bar",
            data: {
                labels: Object.keys(categoryCounts),
                datasets: [{
                    label: "My Products",
                    data: Object.values(categoryCounts)
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true
            }
        });
    }
}

// Safely display text
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Logout
document.getElementById("logoutButton").addEventListener("click", async function() {
    try {
        await apiRequest("/api/logout", { method: "POST" });
        window.location.href = "/index.html";
    } catch (error) {
        alert("Unable to log out. Please try again.");
    }
});

// Start dashboard
checkBusinessLogin();
// Business Profile Dropdown
const profileButton = document.getElementById("profileButton");
const profileDropdown = document.getElementById("profileDropdown");
const businessProfileName = document.getElementById("businessProfileName");

if (profileButton && profileDropdown) {

    profileButton.addEventListener("click", function(event) {
        event.stopPropagation();

        const userName = document.getElementById("businessUserName");

        if (userName && businessProfileName) {
            businessProfileName.textContent = userName.textContent;
        }

        if (profileDropdown.style.display === "block") {
            profileDropdown.style.display = "none";
        } else {
            profileDropdown.style.display = "block";
        }
    });

    document.addEventListener("click", function() {
        profileDropdown.style.display = "none";
    });
}
// Profile Dropdown Logout
const businessProfileLogout =
    document.getElementById("businessProfileLogout");

if (businessProfileLogout) {
    businessProfileLogout.addEventListener("click", async function () {
        try {
            const response = await fetch("/api/logout", {
                method: "POST"
            });

            if (response.ok) {
                window.location.href = "/pages/login.html";
            } else {
                alert("Unable to logout. Please try again.");
            }

        } catch (error) {
            console.error("Logout error:", error);
            alert("Something went wrong during logout.");
        }
    });
}
