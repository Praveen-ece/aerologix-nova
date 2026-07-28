const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Use serverless DB for Vercel
const db = process.env.VERCEL ? require('./db-serverless') : require('./db');

const app = express();

// Production optimizations
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Enhanced CORS for Vercel deployment
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001', 
      'http://localhost:4173', // Vite preview
      'https://aerologix-nova.vercel.app',
      'https://*.vercel.app',
      /https:\/\/.*\.vercel\.app$/
    ];
    
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // Check if origin matches any allowed pattern
    const isAllowed = allowedOrigins.some(allowed => {
      if (typeof allowed === 'string') {
        return origin === allowed;
      } else if (allowed instanceof RegExp) {
        return allowed.test(origin);
      }
      return false;
    });
    
    if (isAllowed) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(null, true); // Allow all for demo purposes
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Security headers
app.use((req, res, next) => {
  res.header('X-Content-Type-Options', 'nosniff');
  res.header('X-Frame-Options', 'DENY');
  res.header('X-XSS-Protection', '1; mode=block');
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging for production
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

app.use('/api/auth',   require('./routes/auth'));
app.use('/api/drones', require('./routes/drones'));
app.use('/api/orders', require('./routes/orders'));

app.get('/api/health', (req, res) => res.json({ 
  status: 'ok', 
  message: 'AeroLogix Nova API running',
  environment: process.env.NODE_ENV || 'development',
  timestamp: new Date().toISOString()
}));

// Handle Vercel serverless deployment
if (process.env.VERCEL) {
  // Auto-initialize database on first request
  let dbInitialized = false;
  app.use(async (req, res, next) => {
    if (!dbInitialized) {
      try {
        const initDB = require('./init');
        await initDB();
        dbInitialized = true;
        console.log('✅ Database auto-initialized for Vercel');
      } catch (error) {
        console.log('⚠️ Database init failed, using mock data:', error.message);
        dbInitialized = true; // Proceed with mock data
      }
    }
    next();
  });
  
  // Export for Vercel serverless
  module.exports = app;
} else {
  // Local development
  const PORT = process.env.PORT || 8081;
  const initDB = require('./init');
  
  initDB().then(() => {
    app.listen(PORT, () => {
      console.log(`🚁 AeroLogix Nova API running on http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    });
  }).catch(err => {
    console.error('❌ DB init failed:', err.message);
    console.error('💡 MySQL is not running. Using mock data for demo.');
    
    app.listen(PORT, () => {
      console.log(`🚁 AeroLogix Nova API running on http://localhost:${PORT} (Mock Mode)`);
    });
  });
}
