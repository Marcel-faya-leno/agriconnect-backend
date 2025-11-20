const mongoose = require('mongoose');

const soilDataSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  soilType: {
    type: String,
    required: false,
    trim: true
  },
  ph: {
    type: Number,
    required: false,
    min: 0,
    max: 14
  },
  nutrients: {
    nitrogen: { type: Number, required: false },
    phosphorus: { type: Number, required: false },
    potassium: { type: Number, required: false },
    organicMatter: { type: Number, required: false }
  },
  analysisDate: {
    type: Date,
    required: false
  },
  recommendations: {
    type: String,
    required: false
  },
  notes: {
    type: String,
    required: false
  },
  photos: [{
    type: String,
    required: false
  }],
  
  // NOUVEAUX CHAMPS IA
  iaAnalysis: {
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending'
    },
    analysisResult: {
      soilQuality: { type: Number, min: 0, max: 100 },
      nutrientBalance: { type: Number, min: 0, max: 100 },
      recommendations: [{
        type: { type: String, enum: ['fertilizer', 'amendment', 'irrigation', 'rotation'] },
        product: String,
        quantity: String,
        frequency: String,
        reason: String
      }],
      predictedYield: { type: Number },
      riskFactors: [{
        type: String,
        level: { type: String, enum: ['low', 'medium', 'high'] },
        description: String
      }],
      compatibleCrops: [{
        crop: String,
        suitability: { type: Number, min: 0, max: 100 }
      }],
      summary: String
    },
    analysisDate: Date,
    modelVersion: String,
    confidence: { type: Number, min: 0, max: 1 }
  },
  
  coordinates: {
    latitude: Number,
    longitude: Number
  },
  climateZone: String,
  previousCrops: [String],
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

soilDataSchema.index({ user: 1, location: 1, analysisDate: -1 });

module.exports = mongoose.model('SoilData', soilDataSchema);