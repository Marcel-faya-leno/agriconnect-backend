// agriconnect-backend/models/Guide.js
const mongoose = require('mongoose');

const guideSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: { // Contenu du guide (peut être HTML, Markdown, ou simple texte)
    type: String,
    required: true
  },
  author: { // Auteur du guide (pourrait être un utilisateur ou une institution)
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Ou un autre modèle si les auteurs ne sont pas nécessairement des utilisateurs réguliers
    required: false // L'auteur n'est peut-être pas toujours un utilisateur de la plateforme
  },
  category: { // Catégorie du guide (ex: Culture, Élevage, Financement, Technologie)
    type: String,
    required: false,
    trim: true
  },
  tags: [ // Mots-clés pour faciliter la recherche
    {
        type: String,
        trim: true
    }
  ],
  // NOUVEAU CHAMP pour indiquer si le guide est Premium
  isPremium: {
      type: Boolean,
      default: false, // Par défaut, un guide n'est pas Premium
      required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
  // Ajoutez d'autres champs pertinents (ex: image de couverture, sources)
});

// Met à jour le champ updatedAt à chaque sauvegarde du document
guideSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});


// Optionnel: Indexer les champs fréquemment recherchés
guideSchema.index({ category: 1, tags: 1, createdAt: -1 }); // Index par catégorie, tags et date de création
guideSchema.index({ isPremium: 1, createdAt: -1 }); // Index pour filtrer par Premium

const Guide = mongoose.model('Guide', guideSchema);

module.exports = Guide;