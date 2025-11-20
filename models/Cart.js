const mongoose = require("mongoose");

const CartSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  items: [
    {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: "MarketData", required: true },
      product: String,
      price: Number,
      unit: String,
      location: String,
      image: String,
      date: { type: Date, default: Date.now }
    }
  ]
});

// ✅ Évite OverwriteModelError
module.exports = mongoose.models.Cart || mongoose.model("Cart", CartSchema);
