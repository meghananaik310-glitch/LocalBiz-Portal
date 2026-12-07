const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
    product: {
        type: String,
        required: true
    },
    text: {
        type: String,
        required: true
    },
    rating: {
        type: Number,
        required: true
    },
    date: {
    type: String,
    default: ""
},
    userId: {
        type: String,
        default: ""
    }
});

module.exports = mongoose.model("Review", reviewSchema);