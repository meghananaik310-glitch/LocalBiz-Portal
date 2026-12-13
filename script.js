const searchInput = document.getElementById("searchInput");
const locationInput = document.getElementById("locationInput");
const searchButton = document.getElementById("searchButton");
const productsContainer = document.getElementById("productContainer");
const filterButtons = document.querySelectorAll(".filter-btn");
const noResults = document.getElementById("noResults");
// Store customer reviews
let allReviews = [];

const productForm = document.getElementById("productForm");
const formMessage = document.getElementById("formMessage");
const productImage = document.getElementById("productImage");
const imagePreview = document.getElementById("imagePreview");

productImage.addEventListener("change", function () {
    const file = productImage.files[0];

    if (file) {
        imagePreview.src = URL.createObjectURL(file);
        imagePreview.style.display = "block";
    } else {
        imagePreview.style.display = "none";
    }
});

// Products that come with the website


// Load products saved in the browser
function loadSavedProducts() {
    try {
        const saved = localStorage.getItem("localBizProducts");

        if (saved === null) {
            return [];
        }

        const parsed = JSON.parse(saved);

        if (!Array.isArray(parsed)) {
            return [];
        }

        // Check saved data before displaying it
        return parsed.filter(function(product) {
            return product &&
                typeof product.name === "string" &&
                typeof product.business === "string" &&
                typeof product.category === "string" &&
                typeof product.price === "number" &&
                Number.isFinite(product.price) &&
                product.price > 0 &&
                ["grocery", "beauty", "fashion", "food"]
                    .includes(product.category);
        });
    } catch (error) {
        console.error("Could not load saved products:", error);
        return [];
    }
}

let savedProducts = [];
let selectedCategory = "all";

// Save the product list in browser storage
function saveProducts() {
    try {
        localStorage.setItem(
            "localBizProducts",
            JSON.stringify(savedProducts)
        );
        return true;
    } catch (error) {
        console.error("Could not save products:", error);
        return false;
    }
}

// Create a product card safely
function createProductCard(product) {
    const card = document.createElement("div");
    card.classList.add("product");
    card.dataset.category = product.category;
    card.dataset.location = (product.location || "").toLowerCase();

    const heading = document.createElement("h3");
    heading.textContent = product.name;

    const business = document.createElement("p");
    business.textContent = product.business;

    const description = document.createElement("p");
    description.textContent = product.description || "";

    card.append(heading, business, description);
    // Display product image
const image = document.createElement("img");

image.src = product.image || 
    "https://placehold.co/300x180?text=No+Image";

image.alt = product.name;

image.style.width = "100%";
image.style.height = "180px";
image.style.objectFit = "cover";
image.style.borderRadius = "10px";

card.appendChild(image);

   if (typeof product.price === "number") {
    const price = document.createElement("p");

    price.classList.add("product-price");

    price.textContent = "₹" + product.price.toFixed(2);

    card.appendChild(price);
}
// Add Delete button only for user-added products
if (savedProducts.includes(product)) {
    const deleteButton = document.createElement("button");

    deleteButton.textContent = "Delete";
    deleteButton.type = "button";

    deleteButton.addEventListener("click", function () {
        const index = savedProducts.indexOf(product);

        if (index !== -1) {
            const removedProduct = savedProducts.splice(index, 1)[0];

            if (saveProducts()) {
                displayProducts();
            } else {
                savedProducts.splice(index, 0, removedProduct);
                alert("Could not delete product. Please try again.");
            }
        }
    });

    card.appendChild(deleteButton);
}
// Edit button for user-added products
if (savedProducts.includes(product)) {
    const editButton = document.createElement("button");

    editButton.textContent = "Edit";
    editButton.type = "button";

    editButton.addEventListener("click", function () {
        const newName = prompt("Enter new product name:", product.name);

        if (newName === null || newName.trim() === "") return;

        const newPrice = prompt("Enter new product price:", product.price);

        if (newPrice === null || newPrice.trim() === "") return;

        const price = Number(newPrice);

        if (!Number.isFinite(price) || price <= 0) {
            alert("Please enter a valid price.");
            return;
        }

        const newCategory = prompt(
            "Enter new category (grocery, beauty, fashion, food):",
            product.category
        );

        if (newCategory === null) return;

        const validCategories = ["grocery", "beauty", "fashion", "food"];

        if (!validCategories.includes(newCategory.trim().toLowerCase())) {
            alert("Please enter a valid category.");
            return;
        }

        product.name = newName.trim();
        product.price = price;
        product.category = newCategory.trim().toLowerCase();

        const changeImage = confirm("Do you want to update the product image?");

        if (changeImage) {
            const imageInput = document.createElement("input");
            imageInput.type = "file";
            imageInput.accept = "image/*";

            imageInput.onchange = function () {
                const file = imageInput.files[0];

                if (!file) return;

                if (!file.type.startsWith("image/") || file.size > 1024 * 1024) {
                    alert("Choose an image smaller than 1 MB.");
                    return;
                }

                const reader = new FileReader();

                reader.onload = function () {
                    product.image = reader.result;
                    saveProducts();
                    displayProducts();
                    alert("Image updated successfully!");
                };

                reader.readAsDataURL(file);
            };

            imageInput.click();
        } else {
            saveProducts();
            displayProducts();
        }
    });

    card.appendChild(editButton);
}

// Display average rating and total reviews
const productReviews = allReviews.filter(function(review) {
    return review.product === product.name;
});

const ratingSection = document.createElement("div");

if (productReviews.length > 0) {
    const totalRating = productReviews.reduce(function(total, review) {
        return total + Number(review.rating);
    }, 0);

    const averageRating = totalRating / productReviews.length;
    const stars = "★".repeat(Math.round(averageRating)) +
                  "☆".repeat(5 - Math.round(averageRating));

    const ratingText = document.createElement("p");
    ratingText.textContent =
        stars + " " + averageRating.toFixed(1) + "/5";

    ratingText.style.color = "#d69e16";

    const reviewCount = document.createElement("p");
    reviewCount.textContent =
        productReviews.length + " customer review(s)";

    ratingSection.append(ratingText, reviewCount);

} else {
    const noRating = document.createElement("p");
    noRating.textContent = "No reviews yet";
    ratingSection.appendChild(noRating);
}

card.appendChild(ratingSection);

// View Reviews button
const viewReviewsButton = document.createElement("button");

viewReviewsButton.textContent = "View Reviews";
viewReviewsButton.type = "button";

viewReviewsButton.addEventListener("click", function() {
    if (productReviews.length === 0) {
        alert("No reviews available for this product.");
        return;
    }

    const reviewDetails = productReviews.map(function(review) {
        return "Rating: " + review.rating + "/5\n" +
               "Review: " + review.text;
    });

    alert(reviewDetails.join("\n\n"));
});

card.appendChild(viewReviewsButton);

// Write Review button
const reviewButton = document.createElement("button");

reviewButton.textContent = "Write Review";
reviewButton.type = "button";

reviewButton.addEventListener("click", async function () {
    const ratingInput = prompt("Enter your rating (1 to 5):");

    if (ratingInput === null) return;

    const rating = Number(ratingInput);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        alert("Please enter a rating from 1 to 5.");
        return;
    }

    const reviewText = prompt("Write your review:");

    if (reviewText === null || reviewText.trim() === "") {
        alert("Please enter your review.");
        return;
    }

    try {
        const response = await fetch("/api/reviews", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                product: product.name,
                text: reviewText.trim(),
                rating: rating
            })
        });

        if (response.status === 401) {
            alert("Please login first.");
            window.location.href = "/pages/login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Could not save review.");
        }

        alert("Review submitted successfully!");

    } catch (error) {
        console.error("Review error:", error);
        alert("Could not submit review. Please try again.");
    }
});

card.appendChild(reviewButton);

    return card;
}


async function loadProductsFromBackend() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Failed to load products");
        }

        savedProducts = await response.json();

        displayProducts();

    } catch (error) {
        console.error("Error loading products:", error);
    }
}
// Display sample and saved products
// Display products from MongoDB
function displayProducts() {
    productsContainer.replaceChildren();

    savedProducts.forEach(function(product) {
        productsContainer.appendChild(createProductCard(product));
    });

    filterProducts();
}
// Search and category filtering
function filterProducts() {
    const searchText = searchInput.value.toLowerCase().trim();
    const locationText = locationInput.value.toLowerCase().trim();

    let visibleCount = 0;

    const products = productsContainer.querySelectorAll(".product");

    products.forEach(function(product) {
        const productText = product.textContent.toLowerCase();
        const category = product.dataset.category;
        const productLocation = product.dataset.location || "";

        const matchesSearch = productText.includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory;

        const matchesLocation =
            productLocation.includes(locationText);

        const visible =
            matchesSearch && matchesCategory && matchesLocation;

        product.hidden = !visible;

        if (visible) {
            visibleCount++;
        }
    });

    noResults.hidden = visibleCount > 0;
}
async function loadProductsFromServer() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        savedProducts = await response.json();

        displayProducts();

    } catch (error) {
        console.error("Error loading products:", error);
    }
}

async function loadReviewsFromServer() {
    try {
        const response = await fetch("/api/reviews");

        if (!response.ok) {
            throw new Error("Unable to load reviews");
        }

        allReviews = await response.json();

        console.log("Reviews loaded:", allReviews);

    } catch (error) {
        console.error("Error loading reviews:", error);
    }
}


// Load public offers from the backend
async function loadPublicOffers() {
    const container = document.getElementById("publicOffersContainer");

    try {
        const response = await fetch("/api/offers");

        if (!response.ok) {
            throw new Error("Unable to load offers");
        }

        const offers = await response.json();
        container.replaceChildren();

        if (offers.length === 0) {
            container.textContent = "No offers available right now.";
            return;
        }

        offers.forEach(function(offer) {
            const card = document.createElement("div");
            card.className = "public-offer-card";

            if (offer.productImage) {
                const image = document.createElement("img");
                image.src = offer.productImage;
                image.alt = offer.productName || "Offer product";
                image.className = "public-offer-image";
                card.appendChild(image);
            }

            const heading = document.createElement("h3");
            heading.textContent = offer.title;

            const discount = document.createElement("p");
            discount.textContent = offer.discount + "% OFF";

            const product = document.createElement("p");
            product.textContent = "Product: " + (offer.productName || "Product");

            const business = document.createElement("p");
            business.textContent = "Business: " + (offer.business || "");

            const location = document.createElement("p");
            location.textContent = "Location: " + (offer.location || "Not specified");

            card.append(heading, discount, product, business, location);

            if (offer.originalPrice != null && offer.offerPrice != null) {
                const oldPrice = document.createElement("p");
                oldPrice.textContent = "Original Price: ₹" +
                    Number(offer.originalPrice).toFixed(2);
                oldPrice.className = "original-price";

                const newPrice = document.createElement("p");
                newPrice.textContent = "Offer Price: ₹" +
                    Number(offer.offerPrice).toFixed(2);
                newPrice.className = "offer-price";

                card.append(oldPrice, newPrice);
            }

            const description = document.createElement("p");
            description.textContent = offer.description || "";

            const expiry = document.createElement("p");
            expiry.textContent = "Valid Until: " +
                (offer.expiryDate || "Not specified");

            card.append(description, expiry);
            container.appendChild(card);
        });

    } catch (error) {
        console.error("Public offers error:", error);
        container.textContent = "Unable to load offers right now.";
    }
}

// Search while typing
searchInput.addEventListener("input", filterProducts);
searchButton.addEventListener("click", filterProducts);
locationInput.addEventListener("input", filterProducts);

// Filter by category
filterButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        selectedCategory = button.dataset.category;

        filterButtons.forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        filterProducts();
    });
});

// Add and save a new product
productForm.addEventListener("submit", function(event) {
    event.preventDefault();
    const imageFile = productImage.files[0];

// Validate image size (maximum 1 MB)
if (imageFile && imageFile.size > 1024 * 1024) {
    alert("Please select an image smaller than 1 MB.");
    return;
}

// Validate image type
if (imageFile && !imageFile.type.startsWith("image/")) {
    alert("Please select a valid image.");
    return;
}
const productNameValue = document.getElementById("productName").value.trim();
const productPriceValue = Number(document.getElementById("productPrice").value);
const productCategoryValue = document.getElementById("productCategory").value;

if (productNameValue === "") {
    alert("Please enter a product name.");
    return;
}

if (!Number.isFinite(productPriceValue) || productPriceValue <= 0) {
    alert("Please enter a valid price greater than zero.");
    return;
}

if (productCategoryValue === "") {
    alert("Please select a category.");
    return;
}
    const businessName =
        document.getElementById("businessName").value.trim();
    const businessLocation =
    document.getElementById("businessLocation").value.trim();

    const productName =
        document.getElementById("productName").value.trim();

    const category =
        document.getElementById("productCategory").value;

    const price =
        Number(document.getElementById("productPrice").value);

    const validCategories = ["grocery", "beauty", "fashion", "food"];

    if (
        !businessName ||
        !productName ||
        !validCategories.includes(category) ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        formMessage.textContent = "Please enter valid product details.";
        return;
    }

    const reader = new FileReader();


reader.onload = async function () {

    const newProduct = {
        name: productName,
        business: businessName,
        location: businessLocation,
        description: "Available from " + businessName,
        category: category,
        price: price,
        image: reader.result || ""
    };

    savedProducts.push(newProduct);

    if (!saveProducts()) {
        savedProducts.pop();

        formMessage.textContent =
            "Could not save product. Storage may be full.";
        return;
    }

    try {
        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newProduct)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        productForm.reset();
        imagePreview.style.display = "none";

        formMessage.textContent =
            "Product saved successfully!";

        displayProducts();

    } catch (error) {
        savedProducts.pop();
        saveProducts();

        formMessage.textContent =
            "Backend error: Could not save product.";
        
        console.error(error);
    }
};
if (imageFile) {
    reader.readAsDataURL(imageFile);
} else {
    reader.onload();
}

});

(async function() {
    await loadReviewsFromServer();

    loadProductsFromBackend();
    loadProductsFromServer();

    loadPublicOffers();
})();

// Homepage Profile and Logout functionality

document.addEventListener("DOMContentLoaded", async function () {

    const profileButton = document.getElementById("profileButton");
    const profileDropdown = document.getElementById("profileDropdown");
    const loginLink = document.getElementById("loginLink");
    const logoutButton = document.getElementById("logoutButton");

    // Check login status
    try {
        const response = await fetch("/api/me");
        
        if (response.ok) {
            const data = await response.json();

            loginLink.style.display = "none";
            logoutButton.style.display = "block";

            profileButton.textContent = "👤 " + data.user.name + " ▾";
        } else {
            loginLink.style.display = "block";
            logoutButton.style.display = "none";

            profileButton.textContent = "👤 Profile ▾";
        }

    } catch (error) {
        console.error("Login status error:", error);
    }

    // Open and close profile dropdown
    profileButton.addEventListener("click", function () {
        profileDropdown.style.display =
            profileDropdown.style.display === "block" ? "none" : "block";
    });

    // Logout
    logoutButton.addEventListener("click", async function () {
        try {
            const response = await fetch("/api/logout", {
                method: "POST"
            });

            if (response.ok) {
                alert("Logged out successfully!");
                window.location.href = "/index.html";
            } else {
                alert("Logout failed. Please try again.");
            }

        } catch (error) {
            console.error("Logout error:", error);
            alert("Something went wrong during logout.");
        }
    });

});
