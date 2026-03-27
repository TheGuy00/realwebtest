require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const Book = require('./models/Book'); 

// IMPORT ROUTES
const bookRoutes = require('./routes/bookRoutes'); 

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_BUILD_PATH = path.resolve(__dirname, '../client/build');
const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  throw new Error('MONGO_URI is required to start the server.');
}

const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  }
}));
app.use(express.json());

// ATTACH ROUTES
app.use('/api/books', bookRoutes); 
app.use('/api/auth', require('./routes/authRoutes'));

mongoose.connect(mongoUri)
  .then(() => {
    console.log("MongoDB database connection established successfully");
    
    // 2. START THE TIMER (Runs every 1 hour)
    setInterval(checkExpiredHolds, 60 * 60 * 1000); 
    console.log("Hold cleanup task started...");
  })
  .catch(err => console.log("MongoDB connection error:", err));

const checkExpiredHolds = async () => {
  try {
    const expirationLimit = 48 * 60 * 60 * 1000;
    const cutoffTime = new Date(Date.now() - expirationLimit);

    const expiredBooks = await Book.find({
      isAvailable: false,
      borrowedBy: null,
      holdStartedAt: { $lt: cutoffTime },
      "holds.0": { $exists: true } 
    });

    for (let book of expiredBooks) {
      book.holds.shift(); 

      if (book.holds.length > 0) {
        book.holdStartedAt = new Date(); 
      } else {
        book.isAvailable = true;
        book.holdStartedAt = null;
      }
      await book.save();
      console.log(`Hold expired for book: ${book.title}. Window passed to next user.`);
    }
  } catch (err) {
    console.error("Hold cleanup error:", err);
  }
};

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime()
  });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(CLIENT_BUILD_PATH));

  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(CLIENT_BUILD_PATH, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('LibraTrack API is running. Build the client to serve the full app from this server.');
  });
}

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
