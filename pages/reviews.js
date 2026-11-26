
const reviewForm = document.getElementById("reviewForm");
const reviewsList = document.getElementById("reviewsList");

// Load saved reviews
let savedReviews = [];

async function loadReviewsFromBackend() {
    try {
        const response = await fetch("/api/reviews");

        if (!response.ok) {
            throw new Error("Unable to load reviews");
        }

        savedReviews = await response.json();

        displayReviews();

    } catch (error) {
        console.error("Error loading reviews:", error);
    }
}

// Display reviews
function displayReviews() {
   const reviews = savedReviews;

    reviewsList.replaceChildren();

    if (reviews.length === 0) {
        reviewsList.textContent = "No reviews yet. Be the first to review!";
        return;
    }

    reviews.forEach(function(review) {
        const card = document.createElement("div");
        card.classList.add("review-card");

        const heading = document.createElement("h3");
        heading.textContent = review.product;

        const rating = document.createElement("p");
        rating.classList.add("review-rating");
        rating.textContent =
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        const reviewText = document.createElement("p");
        reviewText.textContent = review.text;

        const date = document.createElement("small");
        date.textContent = review.date;

        card.append(heading, rating, reviewText, date);
        reviewsList.appendChild(card);
    });
}

// Submit a new review
// Submit a new review
reviewForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const product = document.getElementById("reviewProduct").value.trim();
    const rating = Number(document.getElementById("reviewRating").value);
    const text = document.getElementById("reviewText").value.trim();

    if (!product || !text || rating < 1 || rating > 5) {
        alert("Please enter valid review details.");
        return;
    }

    const newReview = {
        product: product,
        rating: rating,
        text: text,
        date: new Date().toLocaleDateString()
    };

    try {
        const response = await fetch("/api/reviews", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newReview)
        });

        if (!response.ok) {
            throw new Error("Unable to save review");
        }

        savedReviews.push(newReview);

        reviewForm.reset();
        displayReviews();

        alert("Review submitted successfully!");

    } catch (error) {
        console.error(error);
        alert("Could not save your review.");
    }
});
// Show reviews when page opens
loadReviewsFromBackend();
