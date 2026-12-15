require("dotenv").config();
const express = require("express");
const path = require("path");

const mongoose = require("mongoose");
const Product = require("./models/Product");
const Offer = require("./models/Offer");
const Review = require("./models/Review");
const User = require("./models/User");
const Notification = require("./models/Notification");
const app = express();
const session = require("express-session");
const MongoStore = require("connect-mongo").default;


app.set("trust proxy", 1);

app.use(session({
    name: "localbiz.sid",
    secret: process.env.SESSION_SECRET || "localbiz-development-secret",
    resave: false,
    saveUninitialized: false,

    store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: "sessions",
        ttl: 24 * 60 * 60
    }),

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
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
const PORT = process.env.PORT || 3000;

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
const notificationsFile = path.join(__dirname, "data", "notifications.json");
const usersFile = path.join(__dirname, "data", "users.json");
// Get products from server storage

app.get("/api/products", async (req, res) => {
    try {
        const products = await Product.find().sort({ _id: 1 });
        res.json(products);
    } catch (error) {
        console.error("Product loading error:", error);

        res.status(500).json({
            message: "Unable to load products"
        });
    }
});

// Get products added by the logged-in business owner

app.get("/api/my-products", requireLogin, requireBusiness, async (req, res) => {
    try {
    const myProducts = await Product.find({
    ownerId: req.session.user.id
}).sort({ _id: 1 });

        res.json(myProducts);

    } catch (error) {
        console.error("My products loading error:", error);

        res.status(500).json({
            message: "Unable to load your products"
        });
    }
});

// Update a product owned by the logged-in user

app.put("/api/my-products/:index", requireLogin, requireBusiness, async (req, res) => {
    try {
        const userId = req.session.user.id;

        const myProducts = await Product.find({
            ownerId: userId
        }).sort({ _id: 1 });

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

        const product = myProducts[index];

        Object.assign(product, req.body);
        product.ownerId = userId;

        if (!product.name || !product.business) {
            return res.status(400).json({
                message: "Product name and business are required"
            });
        }

        await product.save();

        res.json({
            message: "Product updated successfully!",
            product: product
        });

    } catch (error) {
        console.error("Product update error:", error);

        res.status(500).json({
            message: "Unable to update product"
        });
    }
});

// Delete a product owned by the logged-in user
app.delete("/api/my-products/:index", requireLogin, requireBusiness, async (req, res) => {
    try {
        const userId = String(req.session.user.id);

        const myProducts = await Product.find({
            ownerId: userId
        }).sort({ _id: 1 });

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

        const product = myProducts[index];

        await Product.findByIdAndDelete(product._id);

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

// Get offers with linked product details
app.get("/api/offers", async (req, res) => {
    try {
        const offers = await Offer.find().sort({ _id: 1 }).lean();

        const offersWithProducts = await Promise.all(
            offers.map(async (offer) => {
                if (!offer.productId) {
                    return offer;
                }

                const product = await Product.findById(offer.productId).lean();

                if (!product) {
                    return offer;
                }

                const originalPrice = Number(product.price);
                const discount = Number(offer.discount);

                return {
                    ...offer,
                    productName: product.name,
                    productImage: product.image,
                    location: product.location,
                    originalPrice,
                    offerPrice: Number(
                        (originalPrice * (1 - discount / 100)).toFixed(2)
                    )
                };
            })
        );

        res.json(offersWithProducts);

    } catch (error) {
        console.error("Offer loading error:", error);

        res.status(500).json({
            message: "Unable to load offers"
        });
    }
});
// Get reviews from server storage
app.get("/api/reviews", async (req, res) => {
    try {
        const reviews = await Review.find().sort({ _id: 1 });
        res.json(reviews);

    } catch (error) {
        console.error("Review loading error:", error);

        res.status(500).json({
            message: "Unable to load reviews"
        });
    }
});
// Get all notifications
app.get("/api/notifications", requireLogin, async (req, res) => {
    try {
        const notifications = await Notification.find().sort({ _id: 1 });
        res.json(notifications);
    } catch (error) {
        console.error("Notification loading error:", error);
        res.status(500).json({
            message: "Unable to load notifications"
        });
    }
});

// Add a new notification

app.post("/api/notifications", requireLogin, requireBusiness, async (req, res) => {
    try {
        const notification = req.body;

        if (!notification || !notification.title || !notification.message) {
            return res.status(400).json({
                message: "Invalid notification details"
            });
        }

        const newNotification = new Notification({
            title: notification.title,
            message: notification.message,
            date: notification.date || new Date().toLocaleString(),
            ownerId: String(req.session.user.id)
        });

        await newNotification.save();

        res.status(201).json({
            message: "Notification saved successfully!"
        });

    } catch (error) {
        console.error("Notification saving error:", error);
        res.status(500).json({
            message: "Unable to save notification"
        });
    }
});

// Clear all notifications

app.delete("/api/notifications", requireLogin, requireBusiness, async (req, res) => {
    try {
        await Notification.deleteMany({});

        res.json({
            message: "All notifications cleared!"
        });

    } catch (error) {
        console.error("Notification deletion error:", error);
        res.status(500).json({
            message: "Unable to clear notifications"
        });
    }
});


// Save a new review
app.post("/api/reviews", requireLogin, async (req, res) => {
    try {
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

        const review = new Review({
            ...newReview,
            userId: req.session.user.id
        });

        await review.save();

        res.status(201).json({
            message: "Review saved successfully!",
            review: review
        });

    } catch (error) {
        console.error("Review saving error:", error);

        res.status(500).json({
            message: "Unable to save review"
        });
    }
});
// Save a new offer
app.post("/api/offers", requireLogin, requireBusiness, async (req, res) => {
    try {
        const {
            productId,
            title,
            discount,
            description,
            expiryDate
        } = req.body;

        if (
            !productId ||
            !title ||
            !description ||
            !Number.isInteger(Number(discount)) ||
            Number(discount) < 1 ||
            Number(discount) > 100
        ) {
            return res.status(400).json({
                message: "Please provide valid offer details."
            });
        }

        // Find a product owned by the logged-in business
        const product = await Product.findOne({
            _id: productId,
            ownerId: req.session.user.id
        });

        if (!product) {
            return res.status(404).json({
                message: "Selected product was not found in your products."
            });
        }

        const newOffer = new Offer({
            productId: product._id,
            business: product.business,
            title: title.trim(),
            discount: Number(discount),
            description: description.trim(),
            expiryDate,
            ownerId: req.session.user.id
        });

        await newOffer.save();

        res.status(201).json({
            message: "Offer saved successfully!",
            offer: newOffer
        });

    } catch (error) {
        console.error("Offer saving error:", error);

        res.status(500).json({
            message: "Unable to save offer"
        });
    }
});
// Delete an offer
app.delete("/api/offers/:index", requireLogin, requireBusiness, async (req, res) => {
    try {
        const offers = await Offer.find().sort({ _id: 1 });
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

        const offer = offers[index];

        if (String(offer.ownerId) !== String(req.session.user.id)) {
            return res.status(403).json({
                message: "You can only delete your own offers."
            });
        }

        await Offer.findByIdAndDelete(offer._id);

        res.json({
            message: "Offer deleted successfully!"
        });

    } catch (error) {
        console.error("Offer deletion error:", error);

        res.status(500).json({
            message: "Unable to delete offer"
        });
    }
});

app.post("/api/products", requireLogin, requireBusiness, async (req, res) => {
    console.log("Add Product API reached");
    try {
        const newProduct = new Product({
            ...req.body,
            ownerId: req.session.user.id
        });

        if (!newProduct.name || !newProduct.business) {
            return res.status(400).json({
                message: "Product name and business are required"
            });
        }

        await newProduct.save();
        console.log("Saved product ID:", newProduct._id);
console.log("Database:", mongoose.connection.name);
console.log("Collection:", Product.collection.name);

        res.status(201).json({
            message: "Product saved successfully!",
            product: newProduct
        });

    } catch (error) {
        console.error("Product saving error:", error);

        res.status(500).json({
            message: "Unable to save product"
        });
    }
});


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

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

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

        const newUser = new User({
            id: String(Date.now()),
            name: name.trim(),
            email: normalizedEmail,
            role,
            salt,
            password: hashedPassword.toString("hex")
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {
        console.error("Registration error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        res.status(500).json({
            message: "Registration failed."
        });
    }
});


app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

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
            storedPassword.length !== hashedPassword.length ||
            !crypto.timingSafeEqual(hashedPassword, storedPassword)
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
mongoose.connect(process.env.MONGODB_URI)
    .then(function () {
        console.log("MongoDB connected successfully!");
        console.log("Connected database:", mongoose.connection.name);

        app.listen(PORT, function () {
            console.log(`LocalBiz server running at http://localhost:${PORT}`);
        });
    })
    .catch(function (error) {
        console.error("MongoDB connection failed:", error.message);
    });