// agriconnect-backend/models/AdminStats.js
const mongoose = require("mongoose");

const adminStatsSchema = new mongoose.Schema({
  totalSales: {
    type: Number,
    default: 0,
    min: 0,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

// ✅ Correction OverwriteModelError
module.exports = mongoose.models.AdminStats || mongoose.model("AdminStats", adminStatsSchema);
