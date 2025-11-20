// agriconnect-backend/routes/agriBot.js
const express = require('express');
const router = express.Router();
// Importer les modules nécessaires pour interagir avec le modèle d'IA ou la base de connaissances

// TODO: Assurez-vous d'avoir un fichier middleware/verifyToken.js
// J'ai mis à jour le chemin en supposant une structure de dossier standard
const verifyToken = require('../middleware/verifyToken');

// Route pour envoyer une requête à l'Agri-Bot
// J'ai ajouté le middleware 'verifyToken' pour protéger cette route
router.post('/query', verifyToken, async (req, res) => {
  try {
    const userMessage = req.body.message; // Suppose que le message de l'utilisateur est envoyé dans le corps sous la clé 'message'

    if (!userMessage) {
      return res.status(400).json({ message: 'Aucun message fourni.' });
    }

    console.log(`Message reçu pour Agri-Bot: ${userMessage}`);

    // TODO: Implémenter la logique d'interaction avec le modèle d'IA
    // Envoyer userMessage au modèle/service IA
    // Recevoir la réponse de l'IA

    // Réponse placeholder pour l'instant
    const aiResponse = `Réponse de l'Agri-Bot pour: "${userMessage}". (TODO: Intégrer le modèle IA)`;

    res.status(200).json({ response: aiResponse });

  } catch (error) {
    console.error('Erreur lors de l\'interaction avec Agri-Bot:', error);
    res.status(500).send('Erreur du serveur lors du traitement de la requête Agri-Bot.');
  }
});

// TODO: Ajouter d'autres routes si nécessaire (ex: historique des conversations)

module.exports = router;
