const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");

// Modèles
const User = require("../models/User");
const Publication = require("../models/Publication");
const Order = require("../models/Order");
const SoilData = require("../models/SoilData");
const Activity = require("../models/Activity");

// --- Dashboard par rôle ---
router.get("/", verifyToken, async (req, res) => {
  try {
    const role = req.user.role;
    const userId = req.user.id;
    let dashboard = {};

    switch (role) {
      // ======================== ADMIN ========================
      case "admin":
        const usersCount = await User.countDocuments();
        const onlineUsersCount = await User.countDocuments({ isOnline: true });
        const publicationsCount = await Publication.countDocuments();
        const ordersCount = await Order.countDocuments();
        const soilCount = await SoilData.countDocuments();
        const activitiesList = await Activity.find()
          .sort({ createdAt: -1 })
          .limit(50)
          .populate("user", "username role");

        const activitiesAdmin = activitiesList.map((a) => {
          const username = a.user ? a.user.username : "Utilisateur";
          return `[${a.createdAt.toLocaleString()}] ${username} - ${a.details}`;
        });

        dashboard = {
          title: "Tableau de bord Admin",
          stats: {
            utilisateurs: usersCount,
            enLigne: onlineUsersCount,
            publications: publicationsCount,
            commandes: ordersCount,
            analysesSol: soilCount,
          },
          activities: activitiesAdmin,
          message: "Bienvenue sur le dashboard admin 🚀",
        };
        break;

      // ======================== AGRICULTEUR ========================
      case "agriculteur":
        const user = await User.findById(userId);

        const userPublications = await Publication.countDocuments({ seller: userId });
        const userSol = await SoilData.countDocuments({ user: userId });

        // ⚠️ pas de champ "seller" dans Order → on récupère via les items
        const ordersAsSeller = await Order.find({ "items.productDetails.seller": userId });
        const userVentes = ordersAsSeller.filter((o) => o.status === "completed").length;

        const recentPub = await Publication.find({ seller: userId }).sort({ createdAt: -1 }).limit(5);
        const recentOrders = ordersAsSeller.slice(-5);
        const recentSoil = await SoilData.find({ user: userId }).sort({ createdAt: -1 }).limit(5);

        const userActivities = [];
        recentPub.forEach((p) =>
          userActivities.push(`[${p.createdAt.toLocaleString()}] Nouvelle publication: ${p.product}`)
        );
        recentOrders.forEach((o) =>
          userActivities.push(
            `[${o.createdAt.toLocaleString()}] Nouvelle commande reçue (${o.items.length} articles)`
          )
        );
        recentSoil.forEach((s) =>
          userActivities.push(`[${s.createdAt.toLocaleString()}] Analyse sol enregistrée: ${s.location}`)
        );

        dashboard = {
          title: "Tableau de bord Agriculteur",
          publications: userPublications,
          ventes: userVentes,
          analysesSol: userSol,
          premium: user?.isPremium || false,
          activities: userActivities,
          message: "Bienvenue sur le dashboard agriculteur 🌱",
        };
        break;

      // ======================== ACHETEUR ========================
      case "acheteur":
        const commandesPassees = await Order.countDocuments({ user: userId });
        const commandesEnCours = await Order.countDocuments({ user: userId, status: "pending" });
        const totalDepensesAgg = await Order.aggregate([
          { $match: { user: userId, status: "completed" } },
          { $group: { _id: null, total: { $sum: "$totalAmount" } } }, // ✅ corrigé
        ]);
        const totalDepenses = totalDepensesAgg[0]?.total || 0;

        const recentOrdersBuyer = await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(5);
        const buyerActivities = recentOrdersBuyer.map((o) => {
          const items = o.items.map((i) => i.productDetails?.name || "Produit").join(", ");
          return `[${o.createdAt.toLocaleString()}] Commande: ${items}, status: ${o.status}`;
        });

        dashboard = {
          title: "Tableau de bord Acheteur",
          stats: {
            commandesPassees,
            commandesEnCours,
            totalDepenses,
          },
          activities: buyerActivities,
          message: "Bienvenue sur le dashboard acheteur 🛒",
        };
        break;

      // ======================== FOURNISSEUR ========================
      case "fournisseur":
        const produitsDispo = await Publication.countDocuments({ seller: userId });

        // ⚠️ pareil, pas de champ direct → il faut filtrer les orders contenant ses produits
        const ordersAsSupplier = await Order.find({ "items.productDetails.seller": userId });
        const ventesFournisseur = ordersAsSupplier.filter((o) => o.status === "completed").length;

        const revenusAgg = await Order.aggregate([
          { $match: { "items.productDetails.seller": userId, status: "completed" } },
          { $group: { _id: null, total: { $sum: "$totalAmount" } } }, // ✅ corrigé
        ]);
        const revenus = revenusAgg[0]?.total || 0;

        const recentPubFournisseur = await Publication.find({ seller: userId }).sort({ createdAt: -1 }).limit(5);
        const fournisseurActivities = recentPubFournisseur.map(
          (p) => `[${p.createdAt.toLocaleString()}] Publication: ${p.product}`
        );

        dashboard = {
          title: "Tableau de bord Fournisseur",
          stats: {
            produitsDisponibles: produitsDispo,
            ventes: ventesFournisseur,
            revenus,
          },
          activities: fournisseurActivities,
          message: "Bienvenue sur le dashboard fournisseur 🏪",
        };
        break;

      default:
        return res.status(403).json({ msg: "Rôle non reconnu ou accès interdit." });
    }

    res.json(dashboard);
  } catch (err) {
    console.error("Erreur dashboard:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
});

module.exports = router;
