// agriconnect-backend/routes/cart.js
const express = require("express");
const Cart = require("../models/Cart");
const MarketData = require("../models/MarketData");
const Order = require("../models/Order");
const auth = require("../middleware/auth");

const router = express.Router();

// Middleware centralisé de gestion des erreurs
const handleErrors = (res, error) => {
  console.error("Erreur cart route:", error);
  if (error.kind === "ObjectId") {
    return res.status(400).json({ message: "ID invalide." });
  }
  res.status(500).json({ message: "Erreur serveur", error: error.message });
};

// 🔹 Ajouter un produit au panier
router.post("/add", auth, async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!productId) {
      return res.status(400).json({ message: "productId requis" });
    }

    const product = await MarketData.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Produit introuvable" });
    }

    let cart = await Cart.findOne({ userId: req.auth.userId });
    if (!cart) {
      cart = new Cart({ userId: req.auth.userId, items: [] });
    }

    const existingItem = cart.items.find(
      (item) => item.productId.toString() === productId
    );

    if (existingItem) {
      existingItem.quantity = (existingItem.quantity || 1) + quantity;
    } else {
      cart.items.push({
        productId,
        product: product.product,
        price: product.price,
        unit: product.unit,
        location: product.location,
        image: product.image,
        quantity,
      });
    }

    await cart.save();
    res.json({ message: "Produit ajouté au panier ✅", cart });
  } catch (error) {
    handleErrors(res, error);
  }
});

// 🔹 Récupérer le panier de l'utilisateur
router.get("/", auth, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.auth.userId }).populate(
      "items.productId"
    );
    if (!cart) {
      return res.json({ userId: req.auth.userId, items: [] });
    }
    res.json(cart);
  } catch (error) {
    handleErrors(res, error);
  }
});

// 🔹 Supprimer un produit du panier
router.delete("/remove/:productId", auth, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.auth.userId });
    if (!cart) {
      return res.status(404).json({ message: "Panier introuvable" });
    }

    const before = cart.items.length;
    cart.items = cart.items.filter(
      (item) => item.productId.toString() !== req.params.productId
    );

    if (before === cart.items.length) {
      return res.status(404).json({ message: "Produit non trouvé dans le panier" });
    }

    await cart.save();
    res.json({ message: "Produit retiré du panier ✅", cart });
  } catch (error) {
    handleErrors(res, error);
  }
});

// 🔹 Vider complètement le panier
router.delete("/clear", auth, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.auth.userId });
    if (!cart) {
      return res.status(404).json({ message: "Panier introuvable" });
    }

    cart.items = [];
    await cart.save();

    res.json({ message: "Panier vidé avec succès ✅" });
  } catch (error) {
    handleErrors(res, error);
  }
});

// 🔹 Valider l'achat (vider le panier et enregistrer une commande)
router.post("/checkout", auth, async (req, res) => {
  try {
    let cart = await Cart.findOne({ userId: req.auth.userId });
    if (!cart || cart.items.length === 0) {
      return res.status(404).json({ message: "Panier vide ou introuvable" });
    }

    // 🔹 Calcul du total
    const total = cart.items.reduce(
      (sum, item) => sum + (item.price || 0) * (item.quantity || 1),
      0
    );

    // 🔹 Créer une commande
    const order = new Order({
      userId: req.auth.userId,
      items: cart.items,
      total,
    });

    await order.save();

    // 🔹 Vider le panier après validation
    cart.items = [];
    await cart.save();

    res.json({ message: "Achat validé ✅", success: true, order });
  } catch (error) {
    handleErrors(res, error);
  }
});

module.exports = router;
