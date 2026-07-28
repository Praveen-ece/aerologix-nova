const express = require('express');
const cors = require('cors');
require('dotenv').config();
const initDB = require('./init');

const app = express();

// Production optimizations
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Enhanced CORS for production
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001', 
      'http://localhost:4173', // Vite preview
      'https://your-domain.com'
    ];
    
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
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

app.get('/api/health', (req, res) => res.json({ status: 'ok', message: 'Drone Delivery API running' }));

const PORT = process.env.PORT || 8080;

initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚁 Drone Delivery API running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  });
}).catch(err => {
  console.error('❌ DB init failed:', err.message)
  console.error('💡 MySQL is not running. Open Services → Start MySQL80, then retry.')
  process.exit(1)
})
