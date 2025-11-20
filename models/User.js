const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/.+@.+\..+/, 'Veuillez utiliser une adresse email valide'],
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  role: {
    type: String,
    required: true,
    enum: ['agriculteur', 'acheteur', 'fournisseur', 'admin'],
    default: 'agriculteur',
  },
  nom: { type: String, trim: true },
  tel: { type: String, trim: true },
  region: { type: String, trim: true },
  photoUrl: { type: String },
  createdAt: { type: Date, default: Date.now },

  // Suivi de l'état de connexion
  isOnline: { type: Boolean, default: false },

  // Gestion des abonnements
  isPremium: { type: Boolean, default: false },
  active: { type: Boolean, default: true },

  // Reset mot de passe
  resetPasswordToken: String,
  resetPasswordExpire: Date,

  // 🔹 Statistiques du vendeur
  salesCount: { type: Number, default: 0, min: 0 },       // Nombre de ventes réalisées
  productsCount: { type: Number, default: 0, min: 0 },    // Nombre de produits publiés
  totalRevenue: { type: Number, default: 0, min: 0 },     // Total GNF gagné par l’utilisateur
});

// 🔹 Hachage du mot de passe avant sauvegarde
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// 🔹 Comparer un mot de passe
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// ✅ Correction OverwriteModelError
module.exports = mongoose.models.User || mongoose.model('User', userSchema);
