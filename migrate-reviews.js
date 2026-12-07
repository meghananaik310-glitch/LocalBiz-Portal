require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Review = require("./models/Review");

async function migrateReviews() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected!");

        const reviewsFile = path.join(__dirname, "data", "reviews.json");

        const reviews = JSON.parse(
            fs.readFileSync(reviewsFile, "utf8")
        );

        const existingReviews = await Review.countDocuments();

        if (existingReviews > 0) {
            console.log("Migration stopped: MongoDB already contains reviews.");
            return;
        }

        if (reviews.length > 0) {
            await Review.insertMany(reviews);
        }

        console.log("Reviews migrated:", reviews.length);

    } catch (error) {
        console.error("Migration error:", error.message);

    } finally {
        await mongoose.disconnect();
    }
}

migrateReviews();