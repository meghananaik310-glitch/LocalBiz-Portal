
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
            // Display product image
if (product.image) {
    const image = document.createElement("img");

    image.src = product.image;
    image.alt = product.name;
    image.className = "my-product-image";

    card.appendChild(image);
}

            const name = document.createElement("h3");
            name.textContent = product.name;

            const business = document.createElement("p");
            business.textContent = "Business: " + product.business;

            const category = document.createElement("p");
            category.textContent = "Category: " + product.category;

            const price = document.createElement("p");
            price.textContent = "Price: ₹" + product.price;
            // Edit button
const editButton = document.createElement("button");
editButton.textContent = "Edit";
editButton.style.background = "#2874A6";
editButton.style.marginRight = "10px";

editButton.addEventListener("click", function() {
    editProduct(index, product);
});

card.appendChild(editButton);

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

async function checkBusinessAccess() {
    try {
        const response = await fetch("/api/me", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            window.location.href = "login.html";
            return;
        }

        const result = await response.json();

        if (!result.loggedIn) {
            window.location.href = "login.html";
            return;
        }

        if (result.user.role !== "business") {
            alert("Only business users can access My Products.");
            window.location.href = "../index.html";
            return;
        }

        loadMyProducts();

    } catch (error) {
        console.error("Access check failed:", error);
        window.location.href = "../index.html";
    }
}

checkBusinessAccess();

async function editProduct(index, product) {
    const form = document.createElement("div");

    const nameInput = document.createElement("input");
    nameInput.value = product.name || "";
    nameInput.placeholder = "Product name";

    const businessInput = document.createElement("input");
    businessInput.value = product.business || "";
    businessInput.placeholder = "Business name";

    const locationInput = document.createElement("input");
    locationInput.value = product.location || "";
    locationInput.placeholder = "Location";

    const descriptionInput = document.createElement("textarea");
    descriptionInput.value = product.description || "";
    descriptionInput.placeholder = "Description";

    const categoryInput = document.createElement("select");

    ["grocery", "beauty", "fashion", "food"].forEach(function(category) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryInput.appendChild(option);
    });

    categoryInput.value = product.category || "grocery";

    const priceInput = document.createElement("input");
    priceInput.type = "number";
    priceInput.min = "0.01";
    priceInput.step = "0.01";
    priceInput.value = product.price || "";

    const imageInput = document.createElement("input");
    imageInput.type = "file";
    imageInput.accept = "image/*";

    form.append(
        nameInput,
        businessInput,
        locationInput,
        descriptionInput,
        categoryInput,
        priceInput,
        imageInput
    );

    const saveButton = document.createElement("button");
    saveButton.textContent = "Save Changes";

    const cancelButton = document.createElement("button");
    cancelButton.textContent = "Cancel";

    form.append(saveButton, cancelButton);
    container.prepend(form);

    cancelButton.onclick = function() {
        form.remove();
    };

    saveButton.onclick = async function() {
        if (
            !nameInput.value.trim() ||
            !businessInput.value.trim() ||
            !priceInput.value ||
            Number(priceInput.value) <= 0
        ) {
            alert("Please enter valid product details.");
            return;
        }

        const file = imageInput.files[0];

        if (file && file.size > 1024 * 1024) {
            alert("Image must be smaller than 1 MB.");
            return;
        }

        let image = product.image || "";

        async function saveProduct(updatedImage) {
            try {
                const response = await fetch("/api/my-products/" + index, {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: nameInput.value.trim(),
                        business: businessInput.value.trim(),
                        location: locationInput.value.trim(),
                        description: descriptionInput.value.trim(),
                        category: categoryInput.value,
                        price: Number(priceInput.value),
                        image: updatedImage
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message);
                }

                alert("Product updated successfully!");
                form.remove();
                loadMyProducts();

            } catch (error) {
                alert(error.message);
            }
        }

        if (file) {
            const reader = new FileReader();

            reader.onload = function() {
                saveProduct(reader.result);
            };

            reader.readAsDataURL(file);
        } else {
            saveProduct(image);
        }
    };
}
