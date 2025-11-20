// agriconnect-backend/models/MicrocreditApplication.js
const mongoose = require('mongoose');

const microcreditApplicationSchema = new mongoose.Schema({
  applicant: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fullName: { 
    type: String,
    required: true,
    trim: true
  },
  phoneNumber: { 
    type: String,
    required: true,
    trim: true
  },
  profession: { 
    type: String,
    required: true,
    trim: true
  },
  requestedAmount: { // Montant demandé
    type: Number,
    required: true,
    min: 0
  },
  purpose: { // But du microcrédit
    type: String,
    required: true,
    trim: true
  },
  status: { 
    type: String,
    required: true,
    enum: ['Soumise', 'En Cours', 'Approuvée', 'Rejetée'],
    default: 'Soumise'
  },
  submissionDate: {
    type: Date,
    default: Date.now
  },
  updatedAt: { // suivi des mises à jour par admin
    type: Date
  },
  adminNotes: { // facultatif, commentaires de l’admin
    type: String,
    trim: true
  }
});

// Index pour recherches rapides (ex: tableau admin)
microcreditApplicationSchema.index({ applicant: 1, status: 1, submissionDate: -1 });

const MicrocreditApplication = mongoose.model('MicrocreditApplication', microcreditApplicationSchema);

module.exports = MicrocreditApplication;
