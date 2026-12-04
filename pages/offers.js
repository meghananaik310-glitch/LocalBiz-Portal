
const offerForm = document.getElementById("offerForm");
const offersList = document.getElementById("offersList");
let currentUser = null;
async function checkUserRole() {
    try {
        const response = await fetch("/api/me", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            window.location.href = "login.html";
            return false;
        }

        const result = await response.json();

        currentUser = result.user;

        if (currentUser.role !== "business") {
            offerForm.hidden = true;
        }

        return true;

    } catch (error) {
        console.error("User role check failed:", error);
        return false;
    }
}

// Load saved offers
let savedOffers = [];

async function loadOffersFromBackend() {
    try {
        const response = await fetch("/api/offers");

        if (!response.ok) {
            throw new Error("Unable to load offers");
        }

        savedOffers = await response.json();

        displayOffers();

    } catch (error) {
        console.error("Error loading offers:", error);
    }
}
// Get today's date
function getTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Display offers
function displayOffers() {
    const offers = savedOffers;

    offersList.replaceChildren();

    if (offers.length === 0) {
        offersList.textContent = "No offers available yet.";
        return;
    }

    offers.forEach(function(offer, index) {
        const card = document.createElement("div");
        card.classList.add("offer-card");

        const heading = document.createElement("h3");
        heading.textContent = offer.title;

        const business = document.createElement("p");
        business.textContent = "Business: " + offer.business;

        const discount = document.createElement("p");
        discount.classList.add("offer-discount");
        discount.textContent = offer.discount + "% OFF";

        const description = document.createElement("p");
        description.textContent = offer.description;

        const expiry = document.createElement("p");
        expiry.textContent = "Expires on: " +
            new Date(offer.expiryDate + "T00:00:00").toLocaleDateString();

        const status = document.createElement("p");
        status.textContent =
            offer.expiryDate < getTodayDate() ? "Expired" : "Available";
            card.append(
    heading,
    business,
    discount,
    description,
    expiry,
    status
);
if (
    currentUser &&
    currentUser.role === "business" &&
    offer.ownerId === currentUser.id
) {
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete Offer";
    deleteButton.type = "button";

    deleteButton.addEventListener("click", async function() {
        if (!confirm("Are you sure you want to delete this offer?")) {
            return;
        }

        try {
            const response = await fetch("/api/offers/" + index, {
                method: "DELETE"
            });

            if (!response.ok) {
                throw new Error("Could not delete offer");
            }

            savedOffers.splice(index, 1);
            displayOffers();
            alert("Offer deleted successfully!");

        } catch (error) {
            console.error(error);
            alert("Could not delete the offer.");
        }
    });

    card.appendChild(deleteButton);
}

        offersList.appendChild(card);
    });
}

// Add a new offer
offerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const business = document.getElementById("businessName").value.trim();
    const title = document.getElementById("offerTitle").value.trim();
    const discount = Number(document.getElementById("discount").value);
    const description = document.getElementById("offerDescription").value.trim();
    const expiryDate = document.getElementById("expiryDate").value;

    if (!business || !title || !description) {
        alert("Please fill in all details.");
        return;
    }

    if (!Number.isFinite(discount) || discount < 1 || discount > 100) {
        alert("Enter a discount between 1 and 100.");
        return;
    }

    if (!expiryDate || expiryDate < getTodayDate()) {
        alert("Please select today or a future expiry date.");
        return;
    }

    const newOffer = {
        id: Date.now(),
        business: business,
        title: title,
        discount: discount,
        description: description,
        expiryDate: expiryDate
    };

    try {
        const response = await fetch("/api/offers", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newOffer)
        });
if (response.status === 403) {
    alert("Only business users can create offers.");
    return;
}

if (response.status === 401) {
    alert("Please login first.");
    window.location.href = "login.html";
    return;
}

if (!response.ok) {
    throw new Error("Unable to save offer");
}
        savedOffers.push(newOffer);

        // Create notification
       // Save notification to backend
const notificationResponse = await fetch("/api/notifications", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        title: "New Offer Available!",
        message: business + " added " + title +
            " with " + discount + "% discount.",
        date: new Date().toLocaleString()
    })
});

if (!notificationResponse.ok) {
    throw new Error("Could not save notification");
}

        offerForm.reset();
        displayOffers();

        alert("Offer added successfully!");

    } catch (error) {
        console.error(error);
        alert("Could not save the offer.");
    }
});

// Display saved offers when page opens
async function initializeOffersPage() {
    const allowed = await checkUserRole();

    if (!allowed) {
        return;
    }

    await loadOffersFromBackend();
}

initializeOffersPage();