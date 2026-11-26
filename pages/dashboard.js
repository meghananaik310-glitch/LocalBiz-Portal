const totalProductsElement = document.getElementById("totalProducts");
const totalBusinessesElement = document.getElementById("totalBusinesses");
const totalWishlistElement = document.getElementById("totalWishlist");
const totalOffersElement = document.getElementById("totalOffers");
const totalReviewsElement = document.getElementById("totalReviews");
const categoryAnalyticsElement =
    document.getElementById("categoryAnalytics");

const sampleProducts = [
    { name: "Fresh Vegetables", business: "Local Grocery Store", category: "grocery" },
    { name: "Beauty Essentials", business: "Local Beauty Shop", category: "beauty" },
    { name: "Fashion Collection", business: "Local Clothing Store", category: "fashion" },
    { name: "Fresh Bakery Cake", business: "Local Bakery", category: "food" }
];

const categoryLabels = {
    grocery: "Vegetables & Groceries",
    beauty: "Beauty & Makeup",
    fashion: "Clothing & Fashion",
    food: "Bakery & Food"
};

function readStoredArray(key) {
    try {
        const savedData = localStorage.getItem(key);

        if (savedData === null) {
            return [];
        }

        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            throw new TypeError("Saved data is not a list.");
        }

        return parsedData;
    } catch (error) {
        console.error("Could not load " + key + " for the dashboard:", error);
        return [];
    }
}

function isValidProduct(product) {
    return product &&
        typeof product.name === "string" &&
        typeof product.business === "string" &&
        Object.prototype.hasOwnProperty.call(
            categoryLabels,
            product.category
        );
}

function displayCategoryAnalytics(products) {
    categoryAnalyticsElement.replaceChildren();

    Object.keys(categoryLabels).forEach(function(category) {
        const count = products.filter(function(product) {
            return product.category === category;
        }).length;

        const row = document.createElement("div");
        row.classList.add("category-stat");

        const label = document.createElement("span");
        label.textContent = categoryLabels[category];

        const value = document.createElement("strong");
        value.textContent = String(count);

        row.append(label, value);
        categoryAnalyticsElement.appendChild(row);
    });
    // Find the most popular category
let popularCategory = "";
let highestCount = 0;

Object.keys(categoryLabels).forEach(function(category) {
    const count = products.filter(function(product) {
        return product.category === category;
    }).length;

    if (count > highestCount) {
        highestCount = count;
        popularCategory = categoryLabels[category];
    }
});

document.getElementById("popularCategory").textContent =
    popularCategory || "No products yet";
}
function displayBusinessAnalytics(products) {
    const businessAnalytics =
        document.getElementById("businessAnalytics");

    businessAnalytics.replaceChildren();

    const businessCounts = {};

    products.forEach(function(product) {
        const business = product.business;

        businessCounts[business] =
            (businessCounts[business] || 0) + 1;
    });

    Object.keys(businessCounts).forEach(function(business) {
        const row = document.createElement("div");
        row.classList.add("category-stat");

        const name = document.createElement("span");
        name.textContent = business;

        const count = document.createElement("strong");
        count.textContent = businessCounts[business] + " Products";

        row.append(name, count);
        businessAnalytics.appendChild(row);
    });
}

async function displayAnalytics() {
    try {
        // Get all data from backend
        const [productsResponse, wishlistResponse,
               offersResponse, reviewsResponse] = await Promise.all([
            fetch("/api/products"),
            fetch("/api/wishlist"),
            fetch("/api/offers"),
            fetch("/api/reviews")
        ]);

        if (!productsResponse.ok ||
            !wishlistResponse.ok ||
            !offersResponse.ok ||
            !reviewsResponse.ok) {
            throw new Error("Could not load dashboard data");
        }

        const savedProducts = (await productsResponse.json())
            .filter(isValidProduct);

        const wishlist = await wishlistResponse.json();
        const offers = await offersResponse.json();
        const reviews = await reviewsResponse.json();

        // Calculate average customer rating
        const validRatings = reviews
            .map(function(review) {
                return Number(review.rating);
            })
            .filter(function(rating) {
                return Number.isInteger(rating) &&
                       rating >= 1 && rating <= 5;
            });

        const averageRating = validRatings.length > 0
            ? validRatings.reduce(function(total, rating) {
                return total + rating;
            }, 0) / validRatings.length
            : 0;

        document.getElementById("averageRating").textContent =
            averageRating.toFixed(1) + " ⭐";

        const allProducts = sampleProducts.concat(savedProducts);

        const businesses = new Set(
            allProducts.map(function(product) {
                return product.business.trim().toLowerCase();
            }).filter(Boolean)
        );

        totalProductsElement.textContent = String(allProducts.length);
        totalBusinessesElement.textContent = String(businesses.size);
        totalWishlistElement.textContent = String(wishlist.length);
        totalOffersElement.textContent = String(offers.length);
        totalReviewsElement.textContent = String(reviews.length);

        displayCategoryAnalytics(allProducts);
        displayBusinessAnalytics(allProducts);
        displayMostReviewedProducts(reviews);

    } catch (error) {
        console.error("Dashboard error:", error);
        alert("Could not load dashboard data.");
    }
}

function displayMostReviewedProducts(reviews) {
    const container = document.getElementById("mostReviewedProducts");

    container.replaceChildren();

    const productCounts = {};

    reviews.forEach(function(review) {
        const product = review.product;

        if (product) {
            productCounts[product] =
                (productCounts[product] || 0) + 1;
        }
    });

    const sortedProducts = Object.entries(productCounts)
        .sort(function(a, b) {
            return b[1] - a[1];
        });

    if (sortedProducts.length === 0) {
        container.textContent = "No reviews available yet.";
        return;
    }

    sortedProducts.forEach(function(item) {
        const row = document.createElement("div");
        row.classList.add("category-stat");

        const name = document.createElement("span");
        name.textContent = item[0];

        const count = document.createElement("strong");
        count.textContent = item[1] + " Reviews";

        row.append(name, count);
        container.appendChild(row);
    });
}


displayAnalytics();
// Create Product Category Bar Chart
const chartCanvas = document.getElementById("categoryChart");

const chartCategories = Object.keys(categoryLabels);
let categoryChartInstance = null;

async function displayCategoryChart() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Could not load products for chart");
        }

        const savedProducts = (await response.json())
            .filter(isValidProduct);

        const allProducts = sampleProducts.concat(savedProducts);

        const chartCounts = chartCategories.map(function(category) {
            return allProducts.filter(function(product) {
                return product.category === category;
            }).length;
        });

        if (chartCanvas && typeof Chart !== "undefined") {
            if (categoryChartInstance) {
                categoryChartInstance.destroy();
            }

            categoryChartInstance = new Chart(chartCanvas, {
                type: "bar",
                data: {
                    labels: chartCategories.map(function(category) {
                        return categoryLabels[category];
                    }),
                    datasets: [{
                        label: "Number of Products",
                        data: chartCounts,
                        backgroundColor: [
                            "#147d64",
                            "#3498db",
                            "#f39c12",
                            "#9b59b6"
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error("Category chart error:", error);
    }
}

displayCategoryChart();
