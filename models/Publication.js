const mongoose = require('mongoose');

const PublicationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  content: {
    type: String,
    required: true,
    maxlength: 1000
  },
  category: {
    type: String,
    required: true,
    enum: ['produit', 'service']
  },
  price: {
    type: Number,
    required: function() { return this.category === 'produit'; },
    min: 0
  },
  unit: {
    type: String,
    required: function() { return this.category === 'produit'; },
    enum: ['kg', 'g', 'L', 'pièce', 'sachet', 'bot', 'autre', '']
  },
  location: {
    type: String,
    required: function() { return this.category === 'produit'; },
    enum: ['Conakry', 'Boké', 'Faranah', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'Nzérékoré', '']
  },
  imageUrl: {
    type: String
  },
  hashtags: [{
    type: String,
    trim: true
  }],
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isPublished: {
    type: Boolean,
    default: true
  },
  views: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index pour les recherches
PublicationSchema.index({ title: 'text', content: 'text' });
PublicationSchema.index({ category: 1, createdAt: -1 });
PublicationSchema.index({ seller: 1, createdAt: -1 });

module.exports = mongoose.model('Publication', PublicationSchema);