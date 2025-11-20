/**
 * Middleware d'autorisation basé sur le rôle de l'utilisateur.
 * @param {string[]|string} requiredRoles - Un ou plusieurs rôles autorisés (ex: 'admin' ou ['admin', 'moderator']).
 * @returns {Function} Middleware Express.
 */
const authorize = (requiredRoles) => {
  return (req, res, next) => {
    try {
      // Normaliser en tableau si une seule chaîne est passée
      const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];

      // Vérifie que verifyToken a bien injecté req.user
      if (!req.user || !req.user.role) {
        return res.status(403).json({
          success: false,
          message: 'Accès refusé : informations utilisateur manquantes. Veuillez vous reconnecter.',
        });
      }

      // Vérifie si le rôle est autorisé
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: `Accès refusé : rôle '${req.user.role}' non autorisé. Rôles requis : ${roles.join(', ')}`,
        });
      }

      // Tout est bon → continuer
      next();
    } catch (err) {
      console.error('Erreur middleware authorize:', err);
      return res.status(500).json({
        success: false,
        message: 'Erreur interne lors de l’autorisation.',
      });
    }
  };
};

module.exports = authorize;
