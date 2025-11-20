const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const authorize = require("../middleware/authorize");

// Modèles
const User = require("../models/User");
const Publication = require("../models/Publication");
const Activity = require("../models/Activity");
const MicrocreditApplication = require("../models/MicrocreditApplication");
const Order = require("../models/Order");

// ===================== STATS ADMIN =====================
router.get("/stats", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const users = await User.countDocuments();
    const onlineUsers = await User.countDocuments({ isOnline: true });
    const publications = await Publication.countDocuments();
    const activities = await Activity.countDocuments();
    const microcredits = await MicrocreditApplication.countDocuments();
    const subscribers = await User.countDocuments({ premium: true });

    res.json({ users, onlineUsers, publications, activities, microcredits, subscribers });
  } catch (err) {
    console.error("Erreur stats admin:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des statistiques." });
  }
});

// ===================== UTILISATEURS ADMIN =====================
router.get("/users", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const users = await User.find().select("username email role premium createdAt").sort({ createdAt: -1 }).limit(20);
    res.json(users);
  } catch (err) {
    console.error("Erreur users admin:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des utilisateurs." });
  }
});

// DELETE user
router.delete("/users/:id", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur non trouvé." });

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "Utilisateur supprimé avec succès." });
  } catch (err) {
    console.error("Erreur suppression utilisateur:", err);
    res.status(500).json({ message: "Erreur serveur lors de la suppression." });
  }
});

// ===================== ABONNÉS PREMIUM =====================
router.get("/subscribers", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const subscribers = await User.find({ premium: true }).select("username email premiumSince").sort({ premiumSince: -1 });
    res.json(subscribers);
  } catch (err) {
    console.error("Erreur subscribers admin:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des abonnés premium." });
  }
});

// ===================== COMMANDES ADMIN =====================
router.get("/orders", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const orders = await Order.find().populate("user", "username email").sort({ createdAt: -1 }).limit(20);
    res.json(orders);
  } catch (err) {
    console.error("Erreur orders admin:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des commandes." });
  }
});

// DELETE order
router.delete("/orders/:id", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Commande non trouvée." });

    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: "Commande supprimée avec succès." });
  } catch (err) {
    console.error("Erreur suppression commande:", err);
    res.status(500).json({ message: "Erreur serveur lors de la suppression." });
  }
});

// ===================== ACTIVITIES ADMIN =====================
router.get("/activities", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const activities = await Activity.find().sort({ createdAt: -1 }).limit(50).populate("user", "username role");
    // Normalisation du tableau pour le front
    const data = activities.map(a => ({
      _id: a._id,
      createdAt: a.createdAt,
      details: a.details,
      username: a.user?.username || "Utilisateur"
    }));
    res.json(data);
  } catch (err) {
    console.error("Erreur activités admin:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des activités." });
  }
});

// DELETE activity
router.delete("/activities/:id", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: "Activité non trouvée." });

    await Activity.findByIdAndDelete(req.params.id);
    res.json({ message: "Activité supprimée avec succès." });
  } catch (err) {
    console.error("Erreur suppression activité:", err);
    res.status(500).json({ message: "Erreur serveur lors de la suppression." });
  }
});

// ===================== PUBLICATIONS ADMIN =====================
router.get("/publications", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const publications = await Publication.find().sort({ createdAt: -1 }).populate("author", "username");
    res.json(publications);
  } catch (err) {
    console.error("Erreur publications admin:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des publications." });
  }
});

// DELETE publication
router.delete("/publications/:id", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const pub = await Publication.findById(req.params.id);
    if (!pub) return res.status(404).json({ message: "Publication non trouvée." });

    await Publication.findByIdAndDelete(req.params.id);
    res.json({ message: "Publication supprimée avec succès." });
  } catch (err) {
    console.error("Erreur suppression publication:", err);
    res.status(500).json({ message: "Erreur serveur lors de la suppression." });
  }
});

// ===================== MICROCREDITS ADMIN =====================
router.get("/microcredits", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const applications = await MicrocreditApplication.find().sort({ createdAt: -1 }).populate("user", "username email");
    res.json(applications);
  } catch (err) {
    console.error("Erreur microcredits admin:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération des microcrédits." });
  }
});

// DELETE microcredit
router.delete("/microcredits/:id", verifyToken, authorize("admin"), async (req, res) => {
  try {
    const application = await MicrocreditApplication.findById(req.params.id);
    if (!application) return res.status(404).json({ message: "Demande de microcrédit non trouvée." });

    await MicrocreditApplication.findByIdAndDelete(req.params.id);
    res.json({ message: "Demande de microcrédit supprimée avec succès." });
  } catch (err) {
    console.error("Erreur suppression microcrédit:", err);
    res.status(500).json({ message: "Erreur serveur lors de la suppression." });
  }
});

module.exports = router;