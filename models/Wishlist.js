const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    business: {
        type: String,
        required: true
    },
    category: {
        type: String,
        default: ""
    },
    price: {
        type: Number,
        default: 0
    },
    location: {
        type: String,
        default: ""
    },
    image: {
        type: String,
        default: ""
    },
    userId: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model("Wishlist", wishlistSchema);