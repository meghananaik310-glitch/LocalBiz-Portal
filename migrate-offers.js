require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Offer = require("./models/Offer");

async function migrateOffers() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected!");

        const offersFile = path.join(__dirname, "data", "offers.json");

        const offers = JSON.parse(
            fs.readFileSync(offersFile, "utf8")
        );

        const existingOffers = await Offer.countDocuments();

        if (existingOffers > 0) {
            console.log("Migration stopped: MongoDB already contains offers.");
            return;
        }

        const migratedOffers = offers.map(offer => ({
            business: offer.business,
            title: offer.title,
            description: offer.description,
            discount: offer.discount,
            expiryDate: offer.expiryDate || "",
            status: offer.status || "Available",
            ownerId:
                offer.ownerId ||
                (offer.business === "Meghana"
                    ? "1796262859146"
                    : "")
        }));

        if (migratedOffers.length > 0) {
            await Offer.insertMany(migratedOffers);
        }

        console.log("Offers migrated:", migratedOffers.length);

    } catch (error) {
        console.error("Migration error:", error.message);

    } finally {
        await mongoose.disconnect();
    }
}

migrateOffers();