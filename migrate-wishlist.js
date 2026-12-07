require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Wishlist = require("./models/Wishlist");

async function migrateWishlist() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected!");

        const wishlistFile = path.join(__dirname, "data", "wishlist.json");

        const wishlist = JSON.parse(
            fs.readFileSync(wishlistFile, "utf8")
        );

        const existingItems = await Wishlist.countDocuments();

        if (existingItems > 0) {
            console.log("Migration stopped: MongoDB already contains wishlist items.");
            return;
        }

        const validItems = wishlist
            .filter(item => item.userId)
            .map(item => ({
                ...item,
                userId: String(item.userId)
            }));

        if (validItems.length > 0) {
            await Wishlist.insertMany(validItems);
        }

        console.log("Wishlist items migrated:", validItems.length);
        console.log("Items without userId skipped:", wishlist.length - validItems.length);

    } catch (error) {
        console.error("Migration error:", error.message);

    } finally {
        await mongoose.disconnect();
    }
}

migrateWishlist();