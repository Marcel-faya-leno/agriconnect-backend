// middleware/errorHandler.js

/**
 * Middleware générique pour la gestion des erreurs.
 * Ce middleware attrape toutes les erreurs non gérées et renvoie une réponse JSON standardisée.
 * @param {Object} err - L'objet d'erreur.
 * @param {Object} req - L'objet de la requête.
 * @param {Object} res - L'objet de la réponse.
 * @param {Function} next - Le middleware suivant (n'est pas toujours nécessaire dans ce cas, mais requis par Express).
 */
const errorHandler = (err, req, res, next) => {
  // Journalise l'erreur complète pour le débogage côté serveur
  console.error(err.stack);

  // Détermine le code d'état HTTP, par défaut à 500 (Internal Server Error)
  const statusCode = err.statusCode || 500;
  
  // Envoie une réponse JSON au client avec un message d'erreur
  res.status(statusCode).json({
    message: err.message || 'Une erreur du serveur est survenue.',
    // N'inclut la pile d'appels (stack) que dans un environnement de développement pour des raisons de sécurité
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
};

module.exports = errorHandler;
