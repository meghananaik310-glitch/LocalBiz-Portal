const wishlistContainer = document.getElementById("wishlistContainer");

// Get wishlist products from localStorage
// Store wishlist products
let wishlist = [];

async function loadWishlistFromBackend() {
    try {
        const response = await fetch("/api/wishlist");

        if (!response.ok) {
            throw new Error("Unable to load wishlist");
        }

        wishlist = await response.json();

        displayWishlist();

    } catch (error) {
        console.error("Error loading wishlist:", error);
    }
}

function displayWishlist() {
    wishlistContainer.innerHTML = "";

    if (wishlist.length === 0) {
        wishlistContainer.innerHTML = "<h3>Your wishlist is empty!</h3>";
        return;
    }

    wishlist.forEach((product, index) => {
        const card = document.createElement("div");

        card.className = "product-card";

        card.innerHTML = `
            <h3>${product.name}</h3>
            <p>Business: ${product.business}</p>
            <p>Category: ${product.category}</p>
            <p>Price: ₹${product.price}</p>
            <button onclick="removeWishlist(${index})">
                Remove
            </button>
        `;

        wishlistContainer.appendChild(card);
    });
}

async function removeWishlist(index) {
    try {
        const response = await fetch("/api/wishlist/" + index, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to remove product");
        }

        wishlist.splice(index, 1);

        displayWishlist();

    } catch (error) {
        console.error(error);
        alert("Could not remove product.");
    }
}

loadWishlistFromBackend();