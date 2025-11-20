const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  type: { type: String, required: true }, // connexion, publication, achat, abonnement, analyse-sol, suivi-sol
  details: { type: String },
}, { timestamps: true });

module.exports = mongoose.model("Activity", activitySchema);
