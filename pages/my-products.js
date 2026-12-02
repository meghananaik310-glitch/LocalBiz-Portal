
const container = document.getElementById("myProductsContainer");

async function loadMyProducts() {
    try {
        const response = await fetch("/api/my-products");

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        const products = await response.json();

        container.innerHTML = "";

        if (products.length === 0) {
            container.textContent = "You have not added any products yet.";
            return;
        }

        products.forEach(function(product, index) {
            const card = document.createElement("div");
            card.className = "analytics-card";

            const name = document.createElement("h3");
            name.textContent = product.name;

            const business = document.createElement("p");
            business.textContent = "Business: " + product.business;

            const category = document.createElement("p");
            category.textContent = "Category: " + product.category;

            const price = document.createElement("p");
            price.textContent = "Price: ₹" + product.price;

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", function() {
                deleteProduct(index);
            });

            card.append(name, business, category, price, deleteButton);
            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}

async function deleteProduct(index) {
    const confirmDelete = confirm("Are you sure you want to delete this product?");

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch("/api/my-products/" + index, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert(result.message);
        loadMyProducts();

    } catch (error) {
        alert(error.message);
    }
}

loadMyProducts();
