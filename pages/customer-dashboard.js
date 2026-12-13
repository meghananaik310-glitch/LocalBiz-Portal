
const productsContainer = document.getElementById("customerProducts");
const offersContainer = document.getElementById("customerOffers");
const notificationsContainer = document.getElementById("customerNotifications");
const remindersContainer = document.getElementById("expiryReminderList");

let allProducts = [];
let allOffers = [];
let allReviews = [];
let allNotifications = [];
let selectedCategory = "all";

// API helper
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers
        }
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong");
    }

    return result;
}

// Check customer login
async function checkCustomerLogin() {
    try {
        const result = await apiRequest("/api/me");

        if (!result.user || result.user.role !== "customer") {
            window.location.href = "/pages/login.html";
            return false;
        }

        document.getElementById("customerUserName").textContent =
            result.user.name || "Customer";

        return true;
    } catch (error) {
        window.location.href = "/pages/login.html";
        return false;
    }
}

// Load dashboard data
async function loadCustomerDashboard() {
    try {
        const [products, offers, reviews, notifications] =
            await Promise.all([
                apiRequest("/api/products"),
                apiRequest("/api/offers"),
                apiRequest("/api/reviews"),
                apiRequest("/api/notifications")
            ]);

        allProducts = products;
        allOffers = offers;
        allReviews = reviews;
        allNotifications = notifications;

        displayProducts();
        displayOffers();
        displayNotifications();
        displayExpiryReminders();

    } catch (error) {
        console.error("Dashboard loading error:", error);

        productsContainer.textContent = "Unable to load products.";
        offersContainer.textContent = "Unable to load offers.";
        notificationsContainer.textContent = "Unable to load notifications.";
        remindersContainer.textContent = "Unable to load reminders.";
    }
}

// Create safe text elements
function addText(parent, tag, value, className = "") {
    const element = document.createElement(tag);
    element.textContent = value ?? "";

    if (className) {
        element.className = className;
    }

    parent.appendChild(element);
    return element;
}

// Display products
function displayProducts() {
    productsContainer.replaceChildren();

    const searchText =
        document.getElementById("searchInput").value.trim().toLowerCase();

    const locationText =
        document.getElementById("locationInput").value.trim().toLowerCase();

    const filteredProducts = allProducts.filter(product => {
        const matchesSearch =
            (product.name || "").toLowerCase().includes(searchText) ||
            (product.business || "").toLowerCase().includes(searchText);

        const matchesLocation =
            (product.location || "").toLowerCase().includes(locationText);

        const matchesCategory =
            selectedCategory === "all" ||
            (product.category || "").toLowerCase() === selectedCategory;

        return matchesSearch && matchesLocation && matchesCategory;
    });

    if (filteredProducts.length === 0) {
        addText(productsContainer, "p", "No products found.");
        return;
    }

    filteredProducts.forEach(product => {
        const card = document.createElement("div");
        card.className = "customer-product-card";

        if (product.image) {
            const image = document.createElement("img");
            image.src = product.image;
            image.alt = product.name || "Product";
            card.appendChild(image);
        }

        addText(card, "h3", product.name);
        addText(card, "p", product.description || "No description available.");
        addText(card, "p", "Business: " + (product.business || "Not available"));
        addText(card, "p", "Location: " + (product.location || "Not available"));
        addText(card, "p", "Category: " + (product.category || ""));
        addText(card, "p", "₹" + (product.price ?? ""), "product-price");

        const productReviews = allReviews.filter(review =>
            review.product === product.name
        );

        if (productReviews.length > 0) {
            const averageRating =
                productReviews.reduce((sum, review) =>
                    sum + Number(review.rating || 0), 0
                ) / productReviews.length;

            addText(
                card,
                "p",
                "Rating: " + averageRating.toFixed(1) +
                " ⭐ (" + productReviews.length + " reviews)"
            );

            productReviews.forEach(review => {
                addText(
                    card,
                    "p",
                    "⭐ " + review.rating + "/5 - " + review.text
                );
            });
        } else {
            addText(card, "p", "No reviews yet.");
        }

        const reviewButton = document.createElement("button");
        reviewButton.type = "button";
        reviewButton.textContent = "Write a Review";

        reviewButton.addEventListener("click", () => {
            writeReview(product.name);
        });

        card.appendChild(reviewButton);
        productsContainer.appendChild(card);
    });
}

// Submit a product review
async function writeReview(productName) {
    const ratingInput = prompt("Enter your rating from 1 to 5:");

    if (ratingInput === null) return;

    const rating = Number(ratingInput);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        alert("Please enter a rating from 1 to 5.");
        return;
    }

    const reviewText = prompt("Write your review:");

    if (!reviewText || !reviewText.trim()) {
        alert("Please enter your review.");
        return;
    }

    try {
        await apiRequest("/api/reviews", {
            method: "POST",
            body: JSON.stringify({
                product: productName,
                rating,
                text: reviewText.trim()
            })
        });

        alert("Your review was submitted successfully!");

        allReviews = await apiRequest("/api/reviews");
        displayProducts();

    } catch (error) {
        alert(error.message);
    }
}

// Display offers
function displayOffers() {
    offersContainer.replaceChildren();

    if (allOffers.length === 0) {
        addText(offersContainer, "p", "No offers available right now.");
        return;
    }

    allOffers.forEach(offer => {
        const card = document.createElement("div");
        card.className = "customer-offer-card";

        // Product image
        if (offer.productImage) {
            const image = document.createElement("img");
            image.src = offer.productImage;
            image.alt = offer.productName || "Offer product";
            image.className = "offer-product-image";
            card.appendChild(image);
        }

        // Offer details
        const details = document.createElement("div");
        details.className = "offer-details";

        addText(details, "span", offer.discount + "% OFF");
        addText(details, "h3", offer.title);

        if (offer.productName) {
            addText(details, "p", "Product: " + offer.productName);
        }

        addText(details, "p", "Business: " + (offer.business || ""));
        addText(details, "p", "Location: " + (offer.location || "Not specified"));
        addText(details, "p", offer.description || "");

        // Prices
        if (offer.originalPrice != null && offer.offerPrice != null) {
            const oldPrice = addText(details, "p", "₹" + offer.originalPrice.toFixed(2));
            oldPrice.className = "original-price";

            const newPrice = addText(details, "p", "₹" + offer.offerPrice.toFixed(2));
            newPrice.className = "offer-price";
        }

        addText(details, "p", "Expiry Date: " + formatDate(offer.expiryDate));

        // Shop Now button
        const button = document.createElement("button");
        button.textContent = "Shop Now";
        button.className = "shop-now-button";

        button.addEventListener("click", function() {
            const productsSection = document.getElementById("customerProducts");

            if (productsSection) {
                productsSection.scrollIntoView({ behavior: "smooth" });
            }
        });

        details.appendChild(button);
        card.appendChild(details);
        offersContainer.appendChild(card);
    });
}
// Convert dates for display
function formatDate(dateValue) {
    if (!dateValue) return "Not specified";

    const date = new Date(dateValue + "T00:00:00");

    if (Number.isNaN(date.getTime())) {
        return dateValue;
    }

    return date.toLocaleDateString("en-IN");
}

// Convert supported date formats to local date
function parseOfferDate(dateValue) {
    if (!dateValue) return null;

    let year, month, day;

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        [year, month, day] = dateValue.split("-").map(Number);
    } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateValue)) {
        [month, day, year] = dateValue.split("/").map(Number);
    } else {
        return null;
    }

    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

// Display reminders for offers expiring in 2 days
function displayExpiryReminders() {
    remindersContainer.replaceChildren();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingOffers = allOffers.filter(offer => {
        const expiry = parseOfferDate(offer.expiryDate);

        if (!expiry) return false;

        const difference =
            Math.round((expiry - today) / (1000 * 60 * 60 * 24));

        return difference === 2;
    });

    if (upcomingOffers.length === 0) {
        addText(
            remindersContainer,
            "p",
            "No offers are expiring in 2 days."
        );
        return;
    }

    upcomingOffers.forEach(offer => {
        const reminder = document.createElement("div");
        reminder.className = "expiry-reminder";

        addText(reminder, "h3", "Offer Expiring Soon!");
        addText(reminder, "p", offer.title);
        addText(reminder, "p", "Business: " + (offer.business || ""));
        addText(
            reminder,
            "p",
            "This offer expires on " + formatDate(offer.expiryDate)
        );

        remindersContainer.appendChild(reminder);
    });
}

// Display customer notifications
function displayNotifications() {
    notificationsContainer.replaceChildren();

    if (allNotifications.length === 0) {
        addText(notificationsContainer, "p", "No notifications yet.");
        return;
    }

    allNotifications.forEach(notification => {
        const card = document.createElement("div");
        card.className = "customer-notification";

        addText(card, "h3", notification.title);
        addText(card, "p", notification.message);

        if (notification.date) {
            addText(card, "small", notification.date);
        }

        notificationsContainer.appendChild(card);
    });
}

// Search products
document.getElementById("searchButton").addEventListener("click", () => {
    displayProducts();
});

// Search while typing
document.getElementById("searchInput").addEventListener("input", displayProducts);
document.getElementById("locationInput").addEventListener("input", displayProducts);

// Category filters
document.querySelectorAll(".category-filters button").forEach(button => {
    button.addEventListener("click", () => {
        selectedCategory = button.dataset.category;
        displayProducts();
    });
});

// Profile dropdown
document.getElementById("profileButton").addEventListener("click", () => {
    const dropdown = document.getElementById("profileDropdown");

    dropdown.style.display =
        dropdown.style.display === "block" ? "none" : "block";
});

// Logout
document.getElementById("logoutButton").addEventListener("click", async () => {
    try {
        await apiRequest("/api/logout", {
            method: "POST"
        });

        window.location.href = "/pages/login.html";

    } catch (error) {
        alert("Unable to log out. Please try again.");
    }
});

// Start dashboard
async function startCustomerDashboard() {
    const isCustomer = await checkCustomerLogin();

    if (isCustomer) {
        await loadCustomerDashboard();
    }
}

startCustomerDashboard();
