// agriconnect-backend/models/Transaction.js
const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: { // Référence à l'utilisateur qui a effectué la transaction
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subscription: { // Référence à l'abonnement concerné par cette transaction (si applicable)
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription',
    required: false // Une transaction peut ne pas être liée à un abonnement (ex: achat unique)
  },
  amount: { // Montant de la transaction
    type: Number,
    required: true,
    min: 0
  },
  currency: { // Devise (ex: 'GNF', 'USD')
    type: String,
    required: true,
    trim: true
  },
  status: { // Statut de la transaction (ex: 'succeeded', 'failed', 'pending')
    type: String,
    required: true,
    enum: ['succeeded', 'failed', 'pending', 'refunded'], // Statuts courants
  },
  paymentGateway: { // Service de paiement utilisé (ex: 'Stripe', 'PayPal', 'Mobile Money')
    type: String,
    required: false, // Peut être non spécifié si géré en interne ou hors ligne
    trim: true
  },
  gatewayTransactionId: { // ID de la transaction dans le système de paiement externe
    type: String,
    required: false,
    unique: true,
    sparse: true
  },
  paymentMethod: { // Méthode de paiement (ex: 'card', 'mobile_money_orange')
    type: String,
    required: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
  // Ajoutez d'autres champs pertinents (ex: description, metadata)
});

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;