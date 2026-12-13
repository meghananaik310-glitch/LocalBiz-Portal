
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: { type: String, default: "" },
    business: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    location: {
        type: String,
        default: ""
    },
    image: {
        type: String,
        default: ""
    },
    ownerId: {
        type: String,
        default: ""
    }
});

module.exports = mongoose.model("Product", productSchema);
