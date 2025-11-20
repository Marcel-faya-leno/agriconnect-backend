const multer = require("multer");
const path = require("path");
const express = require("express");
const router = express.Router();
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const verifyToken = require("../middleware/verifyToken");

// NOUVEAUX PACKAGES
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// ===========================================
// CONFIGURATION MULTER (photos de profil)
// ===========================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/profiles/");
  },
  filename: (req, file, cb) => {
    cb(null, `photo-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage });

// ===========================================
// ROUTE INSCRIPTION
// ===========================================
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password, role, nom, tel, region, photoUrl } = req.body;

    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: "Cet email existe déjà." });

    user = new User({
      username,
      email,
      password,
      role,
      nom,
      tel,
      region,
      photoUrl,
      isOnline: false,
    });

    await user.save();

    const payload = { user: { id: user.id, email: user.email } };

    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" }, (err, token) => {
      if (err) throw err;
      res.status(201).json({ message: "Utilisateur enregistré avec succès.", token });
    });
  } catch (error) {
    res.status(500).send("Erreur du serveur");
  }
});

// ===========================================
// ROUTE CONNEXION
// ===========================================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Identifiants invalides." });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(400).json({ message: "Identifiants invalides." });

    // ✅ Mettre l’utilisateur en ligne
    user.isOnline = true;
    await user.save();

    const payload = { user: { id: user.id, email: user.email } };

    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" }, (err, token) => {
      if (err) throw err;
      res.status(200).json({ message: "Connexion réussie.", token });
    });
  } catch (error) {
    res.status(500).send("Erreur du serveur");
  }
});

// ===========================================
// ROUTE DÉCONNEXION
// ===========================================
router.post("/logout", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "Utilisateur non trouvé." });

    user.isOnline = false;
    await user.save();

    res.status(200).json({ message: "Déconnexion réussie." });
  } catch (error) {
    res.status(500).send("Erreur du serveur");
  }
});

// ===========================================
// ROUTE ADMIN → LISTE ET COMPTE DES CONNECTÉS
// ===========================================
router.get("/online-users", verifyToken, async (req, res) => {
  try {
    const admin = await User.findById(req.user.id);
    if (!admin || admin.role !== "admin") {
      return res.status(403).json({ message: "Accès refusé. Admin uniquement." });
    }

    const onlineUsers = await User.find({ isOnline: true }).select("-password");
    res.status(200).json({
      count: onlineUsers.length,
      users: onlineUsers,
    });
  } catch (error) {
    res.status(500).send("Erreur du serveur");
  }
});

// ===========================================
// MOT DE PASSE OUBLIÉ & RÉINITIALISATION
// ===========================================
// (inchangé, je le laisse comme dans ta version)

// ===========================================
// GESTION DU PROFIL
// ===========================================

// ✅ Récupérer profil
router.get("/profile", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "Profil utilisateur non trouvé." });

    res.status(200).json(user);
  } catch (error) {
    res.status(500).send("Erreur du serveur");
  }
});

// ✅ Mise à jour profil (PATCH + photo)
router.patch("/profile", verifyToken, upload.single("photo"), async (req, res) => {
  try {
    const updates = {
      nom: req.body.nom,
      tel: req.body.tel,
      region: req.body.region,
    };

    if (req.file) {
      updates.photoUrl = `/uploads/profiles/${req.file.filename}`;
    }

    const updatedUser = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!updatedUser) return res.status(404).json({ message: "Utilisateur non trouvé." });

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Erreur PATCH profile:", error);
    res.status(500).send("Erreur du serveur");
  }
});

// ✅ Suppression du compte
router.delete("/account", verifyToken, async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.user.id);
    if (!deletedUser) return res.status(404).json({ message: "Utilisateur non trouvé." });

    res.status(200).json({ message: "Compte supprimé avec succès." });
  } catch (error) {
    res.status(500).send("Erreur du serveur");
  }
});

module.exports = router;
