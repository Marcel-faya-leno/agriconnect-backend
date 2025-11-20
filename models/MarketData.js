const mongoose = require("mongoose");

// Schéma pour les données de marché
const marketDataSchema = new mongoose.Schema(
  {
    // ⚡ Lien avec une publication initiale
    publication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Publication",
      unique: true,
      sparse: true,
    },

    // ✅ Nom du produit
    product: {
      type: String,
      required: [true, "Le nom du produit est requis."],
      trim: true,
      index: true,
    },

    // ✅ Prix du produit
    price: {
      type: Number,
      required: [true, "Le prix est requis."],
      min: [0, "Le prix ne peut pas être négatif."],
    },

    // ✅ Unité (kg, sac, litre, etc.)
    unit: {
      type: String,
      required: [true, "L'unité de mesure est requise."],
      trim: true,
    },

    // ✅ Localisation du vendeur
    location: {
      type: String,
      required: [true, "La localisation est requise."],
      trim: true,
      index: true,
    },

    // ✅ Source éventuelle
    source: {
      type: String,
      trim: true,
      default: "publication",
    },

    // ✅ Image du produit
    image: {
      type: String,
      default: null,
    },

    // ✅ Vendeur
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ✅ Compteur de ventes
    soldCount: {
      type: Number,
      default: 0,
    },

    // ✅ Statut de disponibilité
    isAvailable: {
      type: Boolean,
      default: true,
    },

    // 🔹 Statut de publication
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },

    // ✅ Catégorie du produit
    category: {
      type: String,
      trim: true,
      default: "agriculture",
    },

    // ✅ Description détaillée
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ✅ Virtual pour l'URL complète de l'image
marketDataSchema.virtual('imageUrl').get(function() {
  if (!this.image) return '/images/placeholder.png';
  if (this.image.startsWith('http')) return this.image;
  return this.image;
});

// ✅ Virtual pour le prix formaté
marketDataSchema.virtual('formattedPrice').get(function() {
  return `${this.price} ${this.unit}`;
});

// ✅ Méthode pour publier/dépublier
marketDataSchema.methods.togglePublish = function() {
  this.isPublished = !this.isPublished;
  return this.save();
};

// ✅ Méthode pour incrémenter les ventes
marketDataSchema.methods.incrementSales = function(quantity = 1) {
  this.soldCount += quantity;
  return this.save();
};

// ✅ Middleware pre-save pour validation
marketDataSchema.pre('save', function(next) {
  if (this.price < 0) {
    next(new Error('Le prix ne peut pas être négatif'));
  }
  next();
});

// ✅ Index composites pour optimiser les requêtes
marketDataSchema.index({ isPublished: 1, createdAt: -1 });
marketDataSchema.index({ seller: 1, isPublished: 1 });
marketDataSchema.index({ product: 'text', location: 'text' });

// ✅ Méthode statique pour les produits populaires
marketDataSchema.statics.getPopularProducts = function(limit = 10) {
  return this.find({ isPublished: true })
    .sort({ soldCount: -1, createdAt: -1 })
    .limit(limit)
    .populate('seller', 'nom email')
    .populate('publication');
};

// ✅ Méthode statique pour rechercher par localisation
marketDataSchema.statics.findByLocation = function(location, limit = 20) {
  return this.find({ 
    location: new RegExp(location, 'i'),
    isPublished: true 
  })
  .limit(limit)
  .populate('seller', 'nom email')
  .populate('publication');
};

// ✅ Export
module.exports = mongoose.models.MarketData || mongoose.model("MarketData", marketDataSchema);
