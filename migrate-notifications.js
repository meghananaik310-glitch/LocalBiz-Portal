
require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Notification = require("./models/Notification");

async function migrateNotifications() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("MongoDB connected!");

        const filePath = path.join(
            __dirname,
            "data",
            "notifications.json"
        );

        const notifications = JSON.parse(
            fs.readFileSync(filePath, "utf8")
        );

        const existingCount = await Notification.countDocuments();

        if (existingCount > 0) {
            console.log("Migration stopped: Notifications already exist.");
            return;
        }

        const validNotifications = notifications.map(item => ({
            ...item,
            ownerId: item.ownerId ? String(item.ownerId) : ""
        }));

        if (validNotifications.length > 0) {
            await Notification.insertMany(validNotifications);
        }

        console.log(
            "Notifications migrated:",
            validNotifications.length
        );

    } catch (error) {
        console.error("Migration error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

migrateNotifications();
