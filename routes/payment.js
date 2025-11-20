// agriconnect-backend/routes/payment.js
const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subscription');
const Transaction = require('../models/Transaction');
const Order = require('../models/Order'); // Importe le modèle Order
const verifyToken = require('../middleware/verifyToken'); // Middleware pour vérifier le token
const User = require('../models/User'); // Pour trouver l'utilisateur

// TODO: Importer la librairie ou le code pour interagir avec votre service Mobile Money (ex: Orange Money API)

// Route pour créer une session de paiement (initiée par le front-end pour les ABONNEMENTS PREMIUM)
// L'utilisateur doit être authentifié
router.post('/create-checkout-session', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        // TODO: Définir les détails du plan d'abonnement à acheter
        const premiumPlanPrice = 7000;
        const paymentMethod = req.body.paymentMethod;
        let totalAmount = premiumPlanPrice;
        let commissionAmount = 0;
        const commissionRate = 0.03;

        if (paymentMethod === 'orange-money') {
            commissionAmount = premiumPlanPrice * commissionRate;
            totalAmount = premiumPlanPrice + commissionAmount;
        }

        // Créer l'entrée d'abonnement en attente
        const newSubscription = new Subscription({
            user: userId,
            plan: 'premium',
            status: 'pending'
        });
        await newSubscription.save();
        
        // TODO: Interagir avec l'API Mobile Money pour initier le paiement
        console.log(`Initiation du paiement d'abonnement pour l'utilisateur ${userId}. Montant: ${totalAmount} GNF.`);
        // Exemple (pseudocode pour interaction Mobile Money API):
        // const paymentInitiationResult = await mobileMoneyApi.initiatePayment({
        //     customerPhoneNumber: user.phoneNumber, // Assurez-vous d'avoir le numéro de téléphone dans votre modèle User
        //     amount: totalAmount,
        //     currency: 'GNF',
        //     description: `Abonnement Premium AgriConnect`,
        //     callbackUrl: `${process.env.BACKEND_URL}/api/payment/webhook`,
        // });

        // Enregistrer une transaction en attente
        const newTransaction = new Transaction({
            user: userId,
            subscription: newSubscription._id, // Lie la transaction à l'abonnement
            amount: totalAmount,
            currency: 'GNF',
            status: 'pending',
            paymentMethod: paymentMethod,
            // gatewayTransactionId: paymentInitiationResult.transactionId,
        });
        await newTransaction.save();
        
        res.status(200).json({
            message: 'Paiement d\'abonnement initié. Veuillez confirmer sur votre téléphone.',
            transactionId: newTransaction._id,
        });

    } catch (error) {
        console.error('Erreur lors de la création de la session de paiement (abonnement):', error.message);
        res.status(500).send('Erreur du serveur lors de l\'initialisation du paiement d\'abonnement.');
    }
});


// *************************************************
// NOUVELLES ROUTES POUR LE PAIEMENT DES COMMANDES
// *************************************************


// Route pour initier un paiement pour une commande spécifique
// L'utilisateur doit être authentifié
router.post('/initiate-order-payment/:orderId', verifyToken, async (req, res) => {
    try {
        const orderId = req.params.orderId;
        const userId = req.user.id;

        const order = await Order.findOne({ _id: orderId, user: userId, paymentStatus: 'pending' });

        if (!order) {
            return res.status(404).json({ message: 'Commande non trouvée, déjà payée ou vous n\'avez pas les droits.' });
        }

        const { fullName, phoneNumber, address, paymentMethod } = req.body;

        if (!fullName || !phoneNumber || !address || !paymentMethod) {
            return res.status(400).json({ message: 'Informations de livraison et mode de paiement incomplets.' });
        }

        // Mettre à jour l'adresse de livraison et le mode de paiement dans la commande
        order.shippingAddress = { fullName, phoneNumber, address };
        order.paymentMethod = paymentMethod;

        // Le calcul de la commission a déjà été fait lors de la création de la commande, on utilise la valeur stored.
        // Si le mode de paiement change, on recalcule la commission
        const commissionRate = 0.03;
        if (order.paymentMethod === 'orange-money') {
            order.commissionAmount = order.subtotal * commissionRate;
        } else {
            order.commissionAmount = 0;
        }
        order.totalAmount = order.subtotal + order.commissionAmount;
        await order.save();

        // TODO: Interagir avec l'API Mobile Money (Orange Money, etc.) pour initier le paiement
        console.log(`Initiation du paiement Mobile Money pour la commande ${orderId}. Montant: ${order.totalAmount} GNF.`);
        // const paymentInitiationResult = await mobileMoneyApi.initiatePayment({...});

        const newTransaction = new Transaction({
            user: userId,
            order: order._id,
            amount: order.totalAmount,
            currency: 'GNF',
            status: 'pending',
            paymentMethod: order.paymentMethod,
            // gatewayTransactionId: paymentInitiationResult.transactionId,
        });
        await newTransaction.save();

        res.status(200).json({
            message: 'Paiement Mobile Money initié. Veuillez confirmer sur votre téléphone.',
            orderId: order._id,
            transactionId: newTransaction._id,
        });

    } catch (error) {
        console.error('Erreur lors de l\'initiation du paiement de commande:', error.message);
        res.status(500).send('Erreur du serveur lors de l\'initiation du paiement de commande.');
    }
});


// Route Webhook pour recevoir les événements de votre service de paiement
// Aucune authentification requise ici car c'est un appel externe.
router.post('/webhook', async (req, res) => {
   try {
     // TODO: Valider la requête entrante (signature, IP source, etc.) pour la sécurité
     const payload = req.body; // Les données envoyées par l'API de paiement

     console.log('Webhook reçu:', payload);

     // Exemple de données attendues
     const { transactionId, status, type } = payload;
     
     // Trouver la transaction correspondante dans votre base de données
     const transaction = await Transaction.findOne({ gatewayTransactionId: transactionId });

     if (!transaction) {
         console.error(`Webhook Error: Transaction ID ${transactionId} non trouvée.`);
         return res.status(404).send('Transaction non trouvée.');
     }

     if (status === 'success') {
         transaction.status = 'succeeded';
         await transaction.save();

         // Cas d'une transaction d'abonnement
         if (transaction.subscription) {
             const subscription = await Subscription.findById(transaction.subscription);
             if (subscription && subscription.status === 'pending') {
                 subscription.status = 'active';
                 subscription.startDate = new Date();
                 const endDate = new Date(subscription.startDate);
                 endDate.setMonth(endDate.getMonth() + 1);
                 subscription.endDate = endDate;
                 await subscription.save();
                 console.log(`Abonnement ${subscription._id} marqué comme actif.`);
             }
         }
         
         // Cas d'une transaction de commande
         if (transaction.order) {
             const order = await Order.findById(transaction.order);
             if (order && order.paymentStatus === 'pending') {
                 order.status = 'paid';
                 order.paymentStatus = 'succeeded';
                 order.gatewayTransactionId = transaction.gatewayTransactionId;
                 await order.save();
                 console.log(`Commande ${order._id} marquée comme payée.`);
             }
         }
     } else if (status === 'failure') {
         transaction.status = 'failed';
         await transaction.save();
         console.log(`Paiement échoué pour la transaction ${transaction._id}.`);
         
         // Si la transaction était pour une commande, on pourrait annuler la commande ici ou la laisser en attente
         if (transaction.order) {
            const order = await Order.findById(transaction.order);
            if (order && order.paymentStatus === 'pending') {
               order.status = 'payment_failed';
               order.paymentStatus = 'failed';
               await order.save();
               console.log(`Commande ${order._id} marquée comme échouée.`);
            }
         }
     }

     res.status(200).json({ received: true });

   } catch (error) {
     console.error('Erreur lors du traitement du webhook:', error.message);
     res.status(500).send('Erreur du serveur lors du traitement du webhook.');
   }
});


// Route pour obtenir le statut de l'abonnement de l'utilisateur connecté
router.get('/status', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const subscription = await Subscription.findOne({ user: userId, status: 'active' });

        if (subscription) {
            res.status(200).json({
                isPremium: true,
                plan: subscription.plan,
                startDate: subscription.startDate,
                endDate: subscription.endDate
            });
        } else {
            res.status(200).json({ isPremium: false });
        }

    } catch (error) {
        console.error('Erreur lors de la récupération du statut Premium:', error.message);
        res.status(500).send('Erreur du serveur lors de la récupération du statut Premium.');
    }
});


module.exports = router;
