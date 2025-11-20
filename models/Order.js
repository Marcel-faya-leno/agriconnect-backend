const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: false,
    },
    productDetails: {
      name: { type: String, required: true },
      price: { type: Number, required: true },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
    },
  }],
  subtotal: {
    type: Number,
    required: true,
    min: 0,
  },
  commissionAmount: {
    type: Number,
    required: false,
    min: 0,
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0,
  },
  shippingAddress: {
    fullName: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    address: { type: String, required: true },
  },
  paymentMethod: {
    type: String,
    required: true,
    trim: true,
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled'],
    default: 'pending',
  },
  paymentStatus: {
    type: String,
    required: true,
    enum: ['pending', 'succeeded', 'failed'],
    default: 'pending',
  },
  gatewayTransactionId: {
    type: String,
    required: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Middleware pour recalculer les montants
orderSchema.pre('save', function(next) {
  this.subtotal = this.items.reduce((acc, item) => acc + (item.unitPrice * item.quantity), 0);

  if (this.paymentMethod === 'orange-money') {
    this.commissionAmount = this.subtotal * 0.03;
  } else {
    this.commissionAmount = 0;
  }

  this.totalAmount = this.subtotal + this.commissionAmount;
  this.updatedAt = Date.now();
  next();
});

// ✅ Correction OverwriteModelError
module.exports = mongoose.models.Order || mongoose.model('Order', orderSchema);
