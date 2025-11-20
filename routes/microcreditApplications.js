const express = require('express');
const router = express.Router();
const MicrocreditApplication = require('../models/MicrocreditApplication');
const verifyToken = require('../middleware/verifyToken');
const authorize = require('../middleware/authorize');

// ➡️ Soumettre une nouvelle demande de microcrédit
router.post('/', verifyToken, async (req, res) => {
  try {
    const { fullName, phoneNumber, profession, requestedAmount, purpose } = req.body;

    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }

    if (!fullName || !phoneNumber || !profession || !requestedAmount || !purpose) {
      return res.status(400).json({ message: "Tous les champs sont requis." });
    }

    const newApplication = new MicrocreditApplication({
      applicant: req.user.id,
      fullName,
      phoneNumber,
      profession,
      requestedAmount,
      purpose,
      status: 'Soumise' // ✅ cohérent avec ton modèle
    });

    const application = await newApplication.save();

    res.status(201).json({ message: 'Demande de microcrédit soumise avec succès.', application });
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erreur du serveur lors de la soumission de la demande.');
  }
});

// ➡️ Obtenir toutes les demandes (ADMIN)
router.get('/', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const applications = await MicrocreditApplication.find()
      .populate('applicant', 'username email');
    res.status(200).json(applications);
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erreur du serveur lors de la récupération des demandes.');
  }
});

// ➡️ Obtenir les demandes de l’utilisateur connecté
router.get('/my-applications', verifyToken, async (req, res) => {
  try {
    const applications = await MicrocreditApplication.find({ applicant: req.user.id })
      .sort({ submissionDate: -1 });
    res.status(200).json(applications);
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erreur du serveur lors de la récupération de vos demandes.');
  }
});

// ➡️ Mettre à jour une demande (ADMIN)
router.put('/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const applicationId = req.params.id;
    const updatedFields = req.body;

    const application = await MicrocreditApplication.findByIdAndUpdate(
      applicationId,
      { $set: updatedFields, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!application) {
      return res.status(404).json({ message: 'Demande non trouvée.' });
    }

    res.status(200).json(application);
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'ID de demande invalide.' });
    }
    res.status(500).send('Erreur du serveur lors de la mise à jour de la demande.');
  }
});

// ➡️ Supprimer une demande (ADMIN)
router.delete('/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const applicationId = req.params.id;

    const application = await MicrocreditApplication.findByIdAndDelete(applicationId);

    if (!application) {
      return res.status(404).json({ message: 'Demande non trouvée.' });
    }

    res.status(200).json({ message: 'Demande supprimée avec succès.' });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'ID de demande invalide.' });
    }
    res.status(500).send('Erreur du serveur lors de la suppression de la demande.');
  }
});

module.exports = router;
