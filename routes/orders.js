// agriconnect-backend/routes/orders.js
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const verifyToken = require('../middleware/verifyToken');
const authorize = require('../middleware/authorize'); // ⚠️ utilisé pour certaines routes

/* ===============================
   📌 CRÉER UNE NOUVELLE COMMANDE
================================= */
router.post('/', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { items, shippingAddress, paymentMethod } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'La commande doit contenir au moins un article.' });
    }
    if (!shippingAddress) {
      return res.status(400).json({ message: 'L\'adresse de livraison est requise.' });
    }
    if (!paymentMethod) {
      return res.status(400).json({ message: 'Le mode de paiement est requis.' });
    }

    let subtotal = 0;
    const orderItems = [];

    await Promise.all(items.map(async item => {
      const product = await Product.findById(item.product);
      if (!product) throw new Error(`Produit avec l'ID ${item.product} non trouvé.`);
      if (product.stock < item.quantity) throw new Error(`Stock insuffisant pour le produit: ${product.name}.`);

      const unitPrice = item.unitPrice || product.price;
      subtotal += unitPrice * item.quantity;

      orderItems.push({
        product: product._id,
        productDetails: {
          name: product.name,
          image: product.images[0],
          price: product.price,
          unit: product.unit,
        },
        quantity: item.quantity,
        unitPrice: unitPrice
      });

      // Décrémenter stock
      product.stock -= item.quantity;
      await product.save();
    }));

    const commissionRate = 0.03;
    const commissionAmount = (paymentMethod === 'orange-money') ? subtotal * commissionRate : 0;
    const totalAmount = subtotal + commissionAmount;

    const newOrder = new Order({
      user: userId,
      items: orderItems,
      subtotal,
      commissionAmount,
      totalAmount,
      shippingAddress,
      paymentMethod,
      status: 'pending',
      paymentStatus: 'pending'
    });

    const order = await newOrder.save();
    res.status(201).json(order);

  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: `Erreur du serveur : ${error.message}` });
  }
});

/* ===============================
   📌 OBTENIR MES COMMANDES
================================= */
router.get('/', verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .populate('items.product');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur lors de la récupération des commandes.' });
  }
});

/* ===============================
   📌 OBTENIR UNE COMMANDE PAR ID
================================= */
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id })
      .populate('items.product');
    if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur lors de la récupération de la commande.' });
  }
});

/* ===============================
   📌 METTRE À JOUR UNE COMMANDE
================================= */
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });

    // Vérifier droits
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Accès non autorisé.' });
    }

    // Empêcher un client de changer le statut
    if (req.user.role !== 'admin' && req.body.status) {
      delete req.body.status;
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour de la commande.' });
  }
});

/* ===============================
   📌 ANNULER UNE COMMANDE
================================= */
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Commande non trouvée.' });

    // Vérifier droits
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Accès non autorisé.' });
    }

    // Réapprovisionner le stock
    await Promise.all(order.items.map(async item => {
      const product = await Product.findById(item.product);
      if (product) {
        product.stock += item.quantity;
        await product.save();
      }
    }));

    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: 'Commande annulée et stock rétabli.' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur lors de l\'annulation de la commande.' });
  }
});

module.exports = router;
