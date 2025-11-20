const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
  // Vérifie que req, res et next existent (protection supplémentaire)
  if (!req || !res || !next) {
    console.error("verifyToken appelé sans req, res ou next");
    return;
  }

  try {
    const authHeader = req.headers?.authorization;
    const token = authHeader?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ msg: "Aucun token, autorisation refusée." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user || decoded; // supporte {user:{...}} ou {id, role}

    next();
  } catch (err) {
    console.error("Token invalide:", err.message);
    return res.status(403).json({ msg: "Token invalide." });
  }
};

module.exports = verifyToken;
