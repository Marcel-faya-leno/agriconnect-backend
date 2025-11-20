// agriconnect-backend/models/Microcredit.js
const mongoose = require('mongoose');

const microcreditSchema = new mongoose.Schema({
  institution: { // Nom de l'institution qui propose le microcrédit
    type: String,
    required: true,
    trim: true
  },
  type: { // Type de microcrédit (ex: pour l'achat de semences, équipement, etc.)
    type: String,
    required: false, // Peut-être pas toujours un type spécifique
    trim: true
  },
  amountRange: { // Plage de montants disponibles (ex: "100 000 - 500 000 GNF")
    type: String,
    required: false,
    trim: true
  },
  interestRate: { // Taux d'intérêt
    type: String, // Utiliser String pour gérer les pourcentages ou descriptions
    required: false,
    trim: true
  },
  repaymentTerms: { // Conditions de remboursement
    type: String,
    required: false
  },
  eligibilityCriteria: { // Critères d'éligibilité
    type: String,
    required: false
  },
  contact: { // Informations de contact de l'institution
    type: String,
    required: false
  },
  detailsUrl: { // URL pour plus de détails
    type: String,
    required: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
  // Ajoutez d'autres champs pertinents ici
});

// Optionnel: Indexer les champs fréquemment recherchés
microcreditSchema.index({ institution: 1, type: 1 });

const Microcredit = mongoose.model('Microcredit', microcreditSchema);

module.exports = Microcredit;