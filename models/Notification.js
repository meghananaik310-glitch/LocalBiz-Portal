
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    title: { type: String, required: true },
    message: { type: String, required: true },
    date: { type: String, default: "" },
    ownerId: { type: String, default: "" }
});

module.exports = mongoose.model("Notification", notificationSchema);
