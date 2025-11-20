require('dotenv').config();
const express = require('express');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

// Middleware JWT
const verifyToken = require("./middleware/verifyToken");

// DB (connexion MongoDB ou autre)
const connectDB = require('./config/db');

// Express
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const port = process.env.PORT || 3000;

// Connect DB
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Frontend statique
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// --- Uploads ---
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let dest = uploadsDir;
    if (file.fieldname === 'photo') dest = path.join(uploadsDir, 'profiles');
    if (file.fieldname === 'images') dest = path.join(uploadsDir, 'publications');
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Servir les fichiers uploadés
app.use('/uploads', express.static(uploadsDir));

// --- Données de démo ---
let demoProducts = [
  {
    _id: "1",
    title: "Tomates Fraîches",
    price: 2500,
    unit: "kg",
    location: "Conakry",
    image: "https://images.unsplash.com/photo-1561136594-7f68413baa99?auto=format&fit=crop&w=500&q=80",
    images: [],
    category: "agriculture",
    description: "Tomates bio locales.",
    seller: { name: "Ferme Bio Keita", _id: "seller1" },
    createdAt: new Date()
  },
  {
    _id: "2",
    title: "Riz Local",
    price: 35000,
    unit: "sac",
    location: "Kankan",
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80",
    images: [],
    category: "agriculture",
    description: "Riz de qualité de Kankan.",
    seller: { name: "Coopérative de Kankan", _id: "seller2" },
    createdAt: new Date(Date.now() - 86400000)
  }
];

// --- Route MARKET ---
app.get('/api/market', (req, res) => {
  try {
    res.json({
      docs: demoProducts,
      page: 1,
      totalPages: 1,
      total: demoProducts.length,
      hasNextPage: false,
      hasPrevPage: false
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message, docs: [] });
  }
});

// --- Route PUBLICATIONS ---
app.post('/api/publications', verifyToken, upload.array('images', 5), async (req, res) => {
  try {
    const { title, content, category, price, unit, location } = req.body;

    const publication = {
      _id: Date.now().toString(),
      title,
      content,
      category,
      price: category === 'produit' ? parseInt(price) : null,
      unit: category === 'produit' ? unit : null,
      location: category === 'produit' ? location : null,
      images: req.files ? req.files.map(f => `/uploads/publications/${f.filename}`) : [],
      image: req.files && req.files.length > 0 ? `/uploads/publications/${req.files[0].filename}` : null,
      seller: { _id: req.userId, name: 'Utilisateur Test' },
      isPublished: true,
      createdAt: new Date()
    };

    demoProducts.unshift(publication);

    // Diffusion live
    io.emit('marketUpdate', publication);

    res.status(201).json(publication);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
});

// --- Route PROFIL (upload photo) ---
app.post('/api/profile/photo', verifyToken, upload.single('photo'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Photo manquante' });
    const photoUrl = `/uploads/profiles/${req.file.filename}`;
    res.json({ message: 'Photo uploadée', photoUrl });
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur', error: err.message });
  }
});

// --- Auth routes ---
app.use("/api/auth", require('./routes/auth'));

// Accueil
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// --- Socket.IO ---
io.on('connection', (socket) => {
  socket.on('join-market', () => socket.join('market-updates'));
});

// 404
app.use((req, res) => res.status(404).json({ message: 'Route non trouvée' }));

// Start server
server.listen(port, () => console.log(`🚀 Server démarré sur http://localhost:${port}`));
