// middleware/logger.js

/**
 * Middleware de journalisation des requêtes.
 * Journalise la méthode et l'URL de chaque requête entrante.
 * @param {Object} req - L'objet de la requête.
 * @param {Object} res - L'objet de la réponse.
 * @param {Function} next - Le middleware suivant.
 */
const logger = (req, res, next) => {
  // Crée un timestamp au format ISO pour la journalisation
  const d = new Date().toISOString();
  // Affiche la méthode de la requête et son URL dans la console
  console.log(`[${d}] ${req.method} ${req.url}`);
  next(); // Passe au prochain middleware ou à la route finale
};

module.exports = logger;
