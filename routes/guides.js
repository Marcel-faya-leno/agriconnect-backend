const express = require("express");
const router = express.Router();
const Guide = require("../models/Guide");
const verifyToken = require("../middleware/verifyToken");

// ===========================================
// LISTE DE TOUS LES GUIDES
// ===========================================
router.get("/", async (req, res) => {
  try {
    const guides = await Guide.find().sort({ createdAt: -1 });
    res.status(200).json(guides);
  } catch (error) {
    res.status(500).json({ message: "Erreur du serveur" });
  }
});

// ===========================================
// AJOUT D’UN GUIDE (ADMIN)
// ===========================================
router.post("/", verifyToken, async (req, res) => {
  try {
    const { titre, contenu, categorie } = req.body;

    const guide = new Guide({ titre, contenu, categorie });
    await guide.save();

    res.status(201).json({ message: "Guide ajouté avec succès", guide });
  } catch (error) {
    res.status(500).json({ message: "Erreur du serveur" });
  }
});

// ===========================================
// MODIFICATION D’UN GUIDE
// ===========================================
router.patch("/:id", verifyToken, async (req, res) => {
  try {
    const updatedGuide = await Guide.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedGuide) return res.status(404).json({ message: "Guide non trouvé" });
    res.status(200).json(updatedGuide);
  } catch (error) {
    res.status(500).json({ message: "Erreur du serveur" });
  }
});

// ===========================================
// SUPPRESSION D’UN GUIDE
// ===========================================
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const deletedGuide = await Guide.findByIdAndDelete(req.params.id);
    if (!deletedGuide) return res.status(404).json({ message: "Guide non trouvé" });
    res.status(200).json({ message: "Guide supprimé avec succès" });
  } catch (error) {
    res.status(500).json({ message: "Erreur du serveur" });
  }
});

module.exports = router;
