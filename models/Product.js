// models/Product.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const productSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    category: {
        type: String,
        required: true
    },
    stock: {
        type: Number,
        required: true,
        default: 0
    },
    seller: {
        type: Schema.Types.ObjectId,
        ref: 'User', // Supposons que vous ayez un modèle User
        required: true
    },
    images: [{
        type: String
    }]
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);

module.exports = Product;