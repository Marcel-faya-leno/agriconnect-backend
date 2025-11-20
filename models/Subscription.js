// agriconnect-backend/models/Subscription.js
const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: { // Référence à l'utilisateur abonné
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true // Un utilisateur ne devrait avoir qu'un seul abonnement actif d'un certain type
  },
  plan: { // Le plan d'abonnement (ex: 'Premium')
    type: String,
    required: true,
    enum: ['Premium'], // Ajoutez d'autres plans si nécessaire
  },
  status: { // Statut de l'abonnement (ex: 'active', 'cancelled', 'past_due')
    type: String,
    required: true,
    enum: ['active', 'cancelled', 'past_due', 'trialing', 'incomplete', 'incomplete_expired'], // Statuts courants
    default: 'active'
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: { // Date de fin de l'abonnement
    type: Date,
    required: false // Peut être null pour un abonnement à vie ou si non défini
  },
  stripeSubscriptionId: { // ID de l'abonnement dans le système de paiement (ex: Stripe)
    type: String,
    required: false,
    unique: true, // Doit être unique si utilisé
    sparse: true // Permet plusieurs documents avec stripeSubscriptionId: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Met à jour le champ updatedAt à chaque sauvegarde du document
subscriptionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});


const Subscription = mongoose.model('Subscription', subscriptionSchema);

module.exports = Subscription;