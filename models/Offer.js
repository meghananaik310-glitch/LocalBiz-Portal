const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema({
    business: {
        type: String,
        required: true
    },
    productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    default: null
},
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ""
    },
    discount: {
        type: Number,
        required: true
    },
    expiryDate: {
        type: String,
        default: ""
    },
    status: {
        type: String,
        default: "Available"
    },
    ownerId: {
        type: String,
        default: ""
    }
});

module.exports = mongoose.model("Offer", offerSchema);