// agriconnect-backend/routes/microcredits.js
const express = require('express');
const router = express.Router();
const Microcredit = require('../models/Microcredit');
const verifyToken = require('../middleware/verifyToken');
const authorize = require('../middleware/authorize');

// Route pour obtenir toutes les informations sur les microcrédits (avec options de filtrage)
// Cette route est publique.
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.institution) filter.institution = req.query.institution;
    if (req.query.type) filter.type = req.query.type;

    const microcredits = await Microcredit.find(filter).sort({ createdAt: -1 });

    res.status(200).json(microcredits);

  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erreur du serveur');
  }
});

// Route pour obtenir une seule information sur un microcrédit par ID
// Cette route est publique.
router.get('/:id', async (req, res) => {
  try {
    const microcredit = await Microcredit.findById(req.params.id);

    if (!microcredit) {
      return res.status(404).json({ message: 'Information sur le microcrédit non trouvée.' });
    }

    res.status(200).json(microcredit);

  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'ID de microcrédit invalide.' });
    }
    res.status(500).send('Erreur du serveur');
  }
});

// Route pour ajouter une nouvelle information sur un microcrédit
// Requiert que l'utilisateur soit un administrateur.
router.post('/', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { institution, type, amountRange, interestRate, repaymentTerms, eligibilityCriteria, contact, detailsUrl } = req.body;

    const newMicrocredit = new Microcredit({
      institution,
      type,
      amountRange,
      interestRate,
      repaymentTerms,
      eligibilityCriteria,
      contact,
      detailsUrl
    });

    const microcredit = await newMicrocredit.save();

    res.status(201).json(microcredit);

  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erreur du serveur');
  }
});

// Route pour mettre à jour une information sur un microcrédit
// Requiert que l'utilisateur soit un administrateur.
router.put('/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const microcreditId = req.params.id;
    const updatedFields = req.body;

    const microcredit = await Microcredit.findByIdAndUpdate(
      microcreditId,
      { $set: updatedFields, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!microcredit) {
      return res.status(404).json({ message: 'Information sur le microcrédit non trouvée.' });
    }

    res.status(200).json(microcredit);

  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'ID de microcrédit invalide.' });
    }
    res.status(500).send('Erreur du serveur');
  }
});

// Route pour supprimer une information sur un microcrédit
// Requiert que l'utilisateur soit un administrateur.
router.delete('/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const microcreditId = req.params.id;

    const microcredit = await Microcredit.findByIdAndDelete(microcreditId);

    if (!microcredit) {
      return res.status(404).json({ message: 'Information sur le microcrédit non trouvée.' });
    }

    res.status(200).json({ message: 'Information sur le microcrédit supprimée avec succès.' });

  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'ID de microcrédit invalide.' });
    }
    res.status(500).send('Erreur du serveur');
  }
});

module.exports = router;
