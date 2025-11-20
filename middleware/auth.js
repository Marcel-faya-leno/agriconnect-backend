// middleware/auth.js
const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Vérifier si le header Authorization existe
    if (!authHeader) {
      return res.status(401).json({ error: "Token manquant dans l'en-tête Authorization" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ error: "Format du token invalide" });
    }

    // Décoder le token avec la clé secrète
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    // Extraire l'ID de l'utilisateur du token
    const userId = decodedToken.userId;
    if (!userId) {
      return res.status(401).json({ error: "Token invalide : userId manquant" });
    }

    // Ajouter l'ID de l'utilisateur à l'objet de la requête
    req.user = { id: userId };

    // Passer à la suite
    next();
  } catch (error) {
    res.status(401).json({ error: "Requête non authentifiée !" });
  }
};
