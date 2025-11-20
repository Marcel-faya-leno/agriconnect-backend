const express = require("express");
const Publication = require("../models/Publication");

module.exports = (io, verifyToken) => {
  const router = express.Router();

  // GET produits pour le marché (lecture seule)
  router.get("/", async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 9;
      const skip = (page - 1) * limit;

      // Filtres optionnels
      const category = req.query.category;
      const search = req.query.search;
      
      let query = { isPublished: true };
      
      // Filtre par catégorie
      if (category && category !== 'all') {
        query.category = category;
      }
      
      // Filtre par recherche
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } }
        ];
      }

      const total = await Publication.countDocuments(query);
      
      const products = await Publication.find(query)
        .populate("seller", "name username email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      res.status(200).json({
        docs: products,
        page,
        totalPages: Math.ceil(total / limit),
        total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1
      });
    } catch (err) {
      console.error("❌ Market route error:", err);
      res.status(500).json({ message: "Erreur serveur", error: err.message });
    }
  });

  // GET un produit spécifique
  router.get("/:id", async (req, res) => {
    try {
      const product = await Publication.findById(req.params.id)
        .populate("seller", "name username email phone");
      
      if (!product) return res.status(404).json({ message: "Produit non trouvé" });
      
      res.status(200).json(product);
    } catch (err) {
      console.error("❌ Market product route error:", err);
      res.status(500).json({ message: "Erreur serveur", error: err.message });
    }
  });

  return router;
};