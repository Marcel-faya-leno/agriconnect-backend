const express = require("express");
const Publication = require("../models/Publication");
const path = require("path");
const fs = require("fs");

module.exports = (io, upload, verifyToken) => {
  const router = express.Router();

  const handleErrors = (res, error) => {
    console.error("❌ Publication route error:", error);
    if (error.kind === "ObjectId") return res.status(400).json({ message: "ID invalide." });
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  };

  // GET toutes les publications (pour le marché)
  router.get("/", async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 9;
      const skip = (page - 1) * limit;

      const total = await Publication.countDocuments({ isPublished: true });
      const publications = await Publication.find({ isPublished: true })
        .populate("seller", "name username email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      res.status(200).json({
        docs: publications,
        page,
        totalPages: Math.ceil(total / limit),
        total,
      });
    } catch (err) {
      handleErrors(res, err);
    }
  });

  // POST créer une nouvelle publication
  router.post("/", verifyToken, upload.single("image"), async (req, res) => {
    try {
      const { title, content, category, price, unit, location, hashtags } = req.body;
      
      // Validation des champs requis
      if (!title || !content || !category) {
        return res.status(400).json({ message: "Titre, description et catégorie sont requis" });
      }

      if (category === "produit" && (!price || !unit || !location)) {
        return res.status(400).json({ message: "Pour les produits, prix, unité et lieu sont requis" });
      }

      const imageUrl = req.file ? `/uploads/publications/${req.file.filename}` : null;

      const publication = new Publication({
        title,
        content,
        category,
        price: category === "produit" ? price : null,
        unit: category === "produit" ? unit : null,
        location: category === "produit" ? location : null,
        imageUrl,
        hashtags: hashtags ? hashtags.split(',') : [],
        seller: req.userId, // ID de l'utilisateur connecté
        isPublished: true
      });

      await publication.save();
      
      // Populer les données du vendeur
      await publication.populate("seller", "name username email");

      // Émettre l'événement Socket.IO pour mise à jour du marché
      io.to('market-updates').emit("newPublication", publication);
      io.to('publication-updates').emit("newPublication", publication);
      
      console.log('✅ Nouvelle publication créée:', publication.title);
      
      res.status(201).json(publication);
    } catch (err) {
      handleErrors(res, err);
    }
  });

  // POST auto-save brouillon
  router.post("/auto-save", verifyToken, upload.single("image"), async (req, res) => {
    try {
      const { title, content, category, price, unit, location, isDraft } = req.body;
      
      // Logique simplifiée d'auto-save
      // En production, vous pourriez avoir une collection séparée pour les brouillons
      console.log("💾 Auto-save brouillon:", { 
        title: title?.substring(0, 50) + (title?.length > 50 ? '...' : ''),
        category 
      });
      
      res.status(200).json({ message: "Brouillon sauvegardé", timestamp: new Date() });
    } catch (err) {
      handleErrors(res, err);
    }
  });

  // PATCH modifier une publication
  router.patch("/:id", verifyToken, upload.single("image"), async (req, res) => {
    try {
      const updates = { ...req.body };
      if (req.file) updates.imageUrl = `/uploads/publications/${req.file.filename}`;

      const publication = await Publication.findById(req.params.id);
      if (!publication) return res.status(404).json({ message: "Publication non trouvée" });

      // Vérifier que l'utilisateur est le propriétaire
      if (publication.seller.toString() !== req.userId) {
        return res.status(403).json({ message: "Non autorisé à modifier cette publication" });
      }

      const updatedPublication = await Publication.findByIdAndUpdate(
        req.params.id, 
        updates, 
        { new: true }
      ).populate("seller", "name username email");

      io.to('market-updates').emit("updatePublication", updatedPublication);
      io.to('publication-updates').emit("updatePublication", updatedPublication);
      
      res.status(200).json(updatedPublication);
    } catch (err) {
      handleErrors(res, err);
    }
  });

  // DELETE supprimer une publication
  router.delete("/:id", verifyToken, async (req, res) => {
    try {
      const publication = await Publication.findById(req.params.id);
      if (!publication) return res.status(404).json({ message: "Publication non trouvée" });

      // Vérifier que l'utilisateur est le propriétaire
      if (publication.seller.toString() !== req.userId) {
        return res.status(403).json({ message: "Non autorisé à supprimer cette publication" });
      }

      await Publication.findByIdAndDelete(req.params.id);
      
      io.to('market-updates').emit("deletePublication", { id: req.params.id });
      io.to('publication-updates').emit("deletePublication", { id: req.params.id });
      
      res.status(200).json({ message: "Publication supprimée avec succès" });
    } catch (err) {
      handleErrors(res, err);
    }
  });

  return router;
};