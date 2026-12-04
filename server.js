
const express = require("express");
const path = require("path");

const app = express();
const session = require("express-session");

app.use(session({
    secret: process.env.SESSION_SECRET || "localbiz-development-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));
function requireLogin(req, res, next) {
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            message: "Please login first."
        });
    }

    next();
}
function requireBusiness(req, res, next) {
    if (req.session.user.role !== "business") {
        return res.status(403).json({
            message: "Only business users can manage products."
        });
    }

    next();
}
const PORT = 3000;

// Read JSON data
app.use(express.json({ limit: "5mb" }));

// Serve website files
app.use(express.static(__dirname));
app.get("/api/status", (req, res) => {
    res.json({
        message: "LocalBiz backend connected successfully!"
    });
});
// Start server

const fs = require("fs");
const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);

const productsFile = path.join(__dirname, "data", "products.json");
const offersFile = path.join(__dirname, "data", "offers.json");
const reviewsFile = path.join(__dirname, "data", "reviews.json");
const wishlistFile = path.join(__dirname, "data", "wishlist.json");
const notificationsFile = path.join(__dirname, "data", "notifications.json");
const usersFile = path.join(__dirname, "data", "users.json");
// Get products from server storage
app.get("/api/products", (req, res) => {
    try {
        const data = fs.readFileSync(productsFile, "utf8");
        const products = JSON.parse(data);

        res.json(products);
    } catch (error) {
        res.status(500).json({
            message: "Unable to load products"
        });
    }
});
// Get products added by the logged-in business owner
app.get("/api/my-products", requireLogin, requireBusiness, (req, res) => {
        if (req.session.user.role !== "business") {
        return res.status(403).json({
            message: "Only business owners can view their products."
        });
    }
    try {
        const products = JSON.parse(
            fs.readFileSync(productsFile, "utf8")
        );

        const myProducts = products.filter(function(product) {
            return product.ownerId === req.session.user.id;
        });

        res.json(myProducts);

    } catch (error) {
        res.status(500).json({
            message: "Unable to load your products"
        });
    }
});

// Update a product owned by the logged-in user
app.put("/api/my-products/:index", requireLogin, requireBusiness, (req, res) => {
        if (req.session.user.role !== "business") {
        return res.status(403).json({
            message: "Only business owners can edit products."
        });
    }
    try {
        const products = JSON.parse(
            fs.readFileSync(productsFile, "utf8")
        );

        const userId = req.session.user.id;

        const myProducts = products
            .map((product, index) => ({ product, index }))
            .filter(item => item.product.ownerId === userId);

        const index = Number(req.params.index);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= myProducts.length
        ) {
            return res.status(404).json({
                message: "Your product was not found"
            });
        }

        const updatedProduct = {
            ...myProducts[index].product,
            ...req.body,
            ownerId: userId
        };

        if (!updatedProduct.name || !updatedProduct.business) {
            return res.status(400).json({
                message: "Product name and business are required"
            });
        }

        products[myProducts[index].index] = updatedProduct;

        fs.writeFileSync(
            productsFile,
            JSON.stringify(products, null, 2)
        );

        res.json({
            message: "Product updated successfully!",
            product: updatedProduct
        });

    } catch (error) {
        console.error("Product update error:", error);

        res.status(500).json({
            message: "Unable to update product"
        });
    }
});

// Delete a product owned by the logged-in user
app.delete("/api/my-products/:index", requireLogin, requireBusiness, (req, res) => {
        if (req.session.user.role !== "business") {
        return res.status(403).json({
            message: "Only business owners can delete products."
        });
    }
    try {
        const products = JSON.parse(
            fs.readFileSync(productsFile, "utf8")
        );

        const userId = req.session.user.id;

        const myProducts = products
            .map((product, index) => ({ product, index }))
            .filter(item => item.product.ownerId === userId);

        const index = Number(req.params.index);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= myProducts.length
        ) {
            return res.status(404).json({
                message: "Your product was not found"
            });
        }

        products.splice(myProducts[index].index, 1);

        fs.writeFileSync(
            productsFile,
            JSON.stringify(products, null, 2)
        );

        res.json({
            message: "Product deleted successfully!"
        });

    } catch (error) {
        console.error("Product deletion error:", error);

        res.status(500).json({
            message: "Unable to delete product"
        });
    }
});
// Get offers from server storage
app.get("/api/offers", requireLogin, (req, res) => {
    try {
        const data = fs.readFileSync(offersFile, "utf8");
        const offers = JSON.parse(data);

        res.json(offers);
    } catch (error) {
        res.status(500).json({
            message: "Unable to load offers"
        });
    }
});
// Get reviews from server storage
app.get("/api/reviews", requireLogin, (req, res) => {
    try {
        const data = fs.readFileSync(reviewsFile, "utf8");
        const reviews = JSON.parse(data);

        res.json(reviews);
    } catch (error) {
        res.status(500).json({
            message: "Unable to load reviews"
        });
    }
});
// Get all notifications
app.get("/api/notifications", requireLogin, (req, res) => {
    try {
        const notifications = JSON.parse(
            fs.readFileSync(notificationsFile, "utf8")
        );

        res.json(notifications);

    } catch (error) {
        res.status(500).json({
            message: "Unable to load notifications"
        });
    }
});
// Add a new notification
app.post("/api/notifications", requireLogin, requireBusiness, (req, res) => {
    try {
        const notifications = JSON.parse(
            fs.readFileSync(notificationsFile, "utf8")
        );

       const notification = {
    ...req.body,
    ownerId: req.session.user.id
};

        if (!notification || !notification.title || !notification.message) {
            return res.status(400).json({
                message: "Invalid notification details"
            });
        }

        notifications.push(notification);

        fs.writeFileSync(
            notificationsFile,
            JSON.stringify(notifications, null, 2)
        );

        res.status(201).json({
            message: "Notification saved successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to save notification"
        });
    }
});
// Clear all notifications
app.delete("/api/notifications", requireLogin, requireBusiness, (req, res) => {
    try {
        fs.writeFileSync(
            notificationsFile,
            JSON.stringify([], null, 2)
        );

        res.json({
            message: "All notifications cleared!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to clear notifications"
        });
    }
});
// Get wishlist from server storage
app.get("/api/wishlist", requireLogin, (req, res) => {
    try {
        const data = fs.readFileSync(wishlistFile, "utf8");
        const wishlist = JSON.parse(data);

       const userWishlist = wishlist.filter(function(item) {
    return item.userId === req.session.user.id;
});

res.json(userWishlist);
    } catch (error) {
        res.status(500).json({
            message: "Unable to load wishlist"
        });
    }
});
// Add a product to wishlist
app.post("/api/wishlist", requireLogin, (req, res) => {
    try {
        const wishlist = JSON.parse(
            fs.readFileSync(wishlistFile, "utf8")
        );

        const product = req.body;
        product.userId = req.session.user.id;

        if (!product || !product.name || !product.business) {
            return res.status(400).json({
                message: "Invalid product details"
            });
        }
        product.userId = req.session.user.id;

        wishlist.push(product);

        fs.writeFileSync(
            wishlistFile,
            JSON.stringify(wishlist, null, 2)
        );

        res.status(201).json({
            message: "Product added to wishlist!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to save wishlist"
        });
    }
});
// Remove a product from wishlist
app.delete("/api/wishlist/:index", requireLogin, (req, res) => {
    try {
        const wishlist = JSON.parse(
            fs.readFileSync(wishlistFile, "utf8")
        );

        const userId = req.session.user.id;
        const userWishlist = wishlist
            .map((item, index) => ({ item, index }))
            .filter(entry => entry.item.userId === userId);

        const index = Number(req.params.index);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= userWishlist.length
        ) {
            return res.status(404).json({
                message: "Wishlist product not found"
            });
        }

        wishlist.splice(userWishlist[index].index, 1);

        fs.writeFileSync(
            wishlistFile,
            JSON.stringify(wishlist, null, 2)
        );

        res.json({
            message: "Product removed from wishlist!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to remove product"
        });
    }
});
// Save a new review
app.post("/api/reviews", requireLogin, (req, res) => {
    try {
        const reviews = JSON.parse(
            fs.readFileSync(reviewsFile, "utf8")
        );

        const newReview = req.body;

        if (
            !newReview ||
            !newReview.product ||
            !newReview.text ||
            !Number.isInteger(newReview.rating) ||
            newReview.rating < 1 ||
            newReview.rating > 5
        ) {
            return res.status(400).json({
                message: "Invalid review details"
            });
        }

        reviews.push(newReview);

        fs.writeFileSync(
            reviewsFile,
            JSON.stringify(reviews, null, 2)
        );

        res.status(201).json({
            message: "Review saved successfully!",
            review: newReview
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to save review"
        });
    }
});
// Save a new offer
app.post("/api/offers", requireLogin, requireBusiness, (req, res) => {
    try {
        const offers = JSON.parse(
            fs.readFileSync(offersFile, "utf8")
        );

        const newOffer = {
    ...req.body,
    ownerId: req.session.user.id
};

        if (
            !newOffer ||
            !newOffer.business ||
            !newOffer.title ||
            !newOffer.description
        ) {
            return res.status(400).json({
                message: "Required offer details are missing"
            });
        }

        offers.push(newOffer);

        fs.writeFileSync(
            offersFile,
            JSON.stringify(offers, null, 2)
        );

        res.status(201).json({
            message: "Offer saved successfully!",
            offer: newOffer
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to save offer"
        });
    }
});
// Delete an offer
app.delete("/api/offers/:index", requireLogin, requireBusiness, (req, res) => {
    try {
        const offers = JSON.parse(
            fs.readFileSync(offersFile, "utf8")
        );

        const index = Number(req.params.index);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= offers.length
        ) {
            return res.status(404).json({
                message: "Offer not found"
            });
        }
        if (offers[index].ownerId !== req.session.user.id) {
    return res.status(403).json({
        message: "You can only delete your own offers."
    });
}

        offers.splice(index, 1);

        fs.writeFileSync(
            offersFile,
            JSON.stringify(offers, null, 2)
        );

        res.json({
            message: "Offer deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to delete offer"
        });
    }
});
app.post("/api/products", requireLogin, requireBusiness, (req, res) => {
        if (req.session.user.role !== "business") {
        return res.status(403).json({
            message: "Only business owners can add products."
        });
    }
    try {
        const products = JSON.parse(
            fs.readFileSync(productsFile, "utf8")
        );

       const newProduct = {
    ...req.body,
    ownerId: req.session.user.id
};

        if (!newProduct || !newProduct.name || !newProduct.business) {
            return res.status(400).json({
                message: "Product name and business are required"
            });
        }

        products.push(newProduct);

        fs.writeFileSync(
            productsFile,
            JSON.stringify(products, null, 2)
        );

        res.status(201).json({
            message: "Product saved successfully!",
            product: newProduct
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to save product"
        });
    }
});
// Register a new user
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }
        if (!["customer", "business"].includes(role)) {
    return res.status(400).json({
        message: "Please select a valid account type."
    });
}

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        const users = JSON.parse(
            fs.readFileSync(usersFile, "utf8")
        );

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = users.find(
            user => user.email === normalizedEmail
        );

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        const salt = crypto.randomBytes(16).toString("hex");

        const hashedPassword = await scrypt(
            password,
            salt,
            64
        );

        const newUser = {
            id: Date.now(),
            name: name.trim(),
            email: normalizedEmail,
            role: role,
            salt: salt,
            password: hashedPassword.toString("hex")
        };

        users.push(newUser);

        fs.writeFileSync(
            usersFile,
            JSON.stringify(users, null, 2)
        );

        res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Registration failed."
        });
    }
});
// Login an existing user
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password."
            });
        }

        const users = JSON.parse(
            fs.readFileSync(usersFile, "utf8")
        );

        const normalizedEmail = email.trim().toLowerCase();

        const user = users.find(
            item => item.email === normalizedEmail
        );

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const hashedPassword = await scrypt(
            password,
            user.salt,
            64
        );

        const storedPassword = Buffer.from(
            user.password,
            "hex"
        );

        if (
            !crypto.timingSafeEqual(
                hashedPassword,
                storedPassword
            )
        ) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        req.session.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        res.json({
            message: "Login successful!",
            user: req.session.user
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed."
        });
    }
});
// Logout user
app.post("/api/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Logout failed."
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logout successful!"
        });
    });
});
// Check whether user is logged in
app.get("/api/me", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            loggedIn: false,
            message: "Please login first."
        });
    }

    res.json({
        loggedIn: true,
        user: req.session.user
    });
});
app.listen(PORT, function () {
    console.log(`LocalBiz server running at http://localhost:${PORT}`);
});
