const searchInput = document.getElementById("searchInput");
const locationInput = document.getElementById("locationInput");
const searchButton = document.getElementById("searchButton");
const productsContainer = document.getElementById("productContainer");
const filterButtons = document.querySelectorAll(".filter-btn");
const noResults = document.getElementById("noResults");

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
const sampleProducts = [
    {
        name: "Fresh Vegetables",
        business: "Local Grocery Store",
        description: "Fresh products from your local market.",
        category: "grocery",
        image: "images/vegetables.jpg"
    },
    {
        name: "Beauty Essentials",
        business: "Local Beauty Shop",
        description: "Explore everyday beauty products.",
        category: "beauty",
        image: "images/beauty.jpeg"
    },
    {
        name: "Fashion Collection",
        business: "Local Clothing Store",
        description: "Discover styles from local sellers.",
        category: "fashion",
        image: "images/fashion.jpeg"
    },
    {
        name: "Fresh Bakery Cake",
        business: "Local Bakery",
        description: "Discover delicious bakery products.",
        category: "food",
        image: "images/cake.jpeg"
    }
];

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

    // Add product to wishlist button
const wishlistButton = document.createElement("button");

wishlistButton.textContent = "♡ Add to Wishlist";
wishlistButton.type = "button";
wishlistButton.addEventListener("click", async function () {
    try {
        // Get the current wishlist from the backend
        const getResponse = await fetch("/api/wishlist");

       if (getResponse.status === 401) {
    alert("Please login to add products to your wishlist.");
    window.location.href = "/pages/login.html";
    return;
}

if (!getResponse.ok) {
    throw new Error("Could not load wishlist");
}
        const wishlist = await getResponse.json();

        // Check whether the product is already added
        const alreadyAdded = wishlist.some(function(item) {
            return item.name === product.name &&
                   item.business === product.business;
        });

        if (alreadyAdded) {
            alert("Product is already in your wishlist!");
            return;
        }

        // Add product to the backend
        const response = await fetch("/api/wishlist", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
    name: product.name,
    business: product.business,
    category: product.category,
    price: product.price || 0
})
        });

      if (response.status === 401) {
    alert("Please login to add products to your wishlist.");
    window.location.href = "/pages/login.html";
    return;
}

if (!response.ok) {
    throw new Error("Could not add product");
}
        displayRecommendations();

        alert("Product added to wishlist!");

    } catch (error) {
        console.error("Wishlist error:", error);
        alert("Could not add product to wishlist. Please try again.");
    }
});
card.appendChild(wishlistButton);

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
    return card;
}

// Display product recommendations
function displayRecommendations() {
    const recommendedContainer =
        document.getElementById("recommendedProducts");

    if (!recommendedContainer) return;

    let wishlist = [];

    try {
        wishlist =
            JSON.parse(localStorage.getItem("wishlist")) || [];
    } catch (error) {
        wishlist = [];
    }

    recommendedContainer.replaceChildren();

    if (wishlist.length === 0) {
        recommendedContainer.textContent =
            "Add products to your wishlist to get recommendations.";
        return;
    }

    // Count wishlist categories
    const categoryCounts = {};

    wishlist.forEach(function(item) {
        if (item.category) {
            categoryCounts[item.category] =
                (categoryCounts[item.category] || 0) + 1;
        }
    });

    // Get all available products
    const allProducts = [...sampleProducts, ...savedProducts];

    // Avoid recommending products already in wishlist
    const wishlistItems = new Set(
        wishlist.map(function(item) {
            return item.name + "::" + item.business;
        })
    );

    // Find products in preferred categories
    const recommendations = allProducts
        .filter(function(product) {
            return categoryCounts[product.category] &&
                !wishlistItems.has(
                    product.name + "::" + product.business
                );
        })
        .sort(function(a, b) {
            return (categoryCounts[b.category] || 0) -
                   (categoryCounts[a.category] || 0);
        })
        .slice(0, 4);

    if (recommendations.length === 0) {
        recommendedContainer.textContent =
            "No more products available in your preferred categories.";
        return;
    }

    recommendations.forEach(function(product) {
        recommendedContainer.appendChild(
            createProductCard(product)
        );
    });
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
function displayProducts() {
    productsContainer.replaceChildren();

    const allProducts = [...sampleProducts, ...savedProducts];

    allProducts.forEach(function(product) {
        productsContainer.appendChild(createProductCard(product));
    });

    filterProducts();
    displayRecommendations();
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
loadProductsFromBackend();
loadProductsFromServer();