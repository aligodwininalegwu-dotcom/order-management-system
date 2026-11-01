const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const validateEnv = require('./utils/validateEnv');
const { sanitize } = require('./middleware/sanitize');
const { expireStaleOrders } = require('./utils/expireOrders');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const healthRoutes = require('./routes/healthRoutes');
const { handleWebhook } = require('./controllers/transactionController');

validateEnv();

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Required for correct client IPs (rate limiting) behind a proxy/load balancer.
if (isProduction) app.set('trust proxy', 1);
app.disable('x-powered-by');

// --- Global middleware ---
// Strict security headers. The content policy only allows what the store really needs:
// its own scripts, Google Fonts, product photos over HTTPS, and no framing by other sites.
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        'img-src': ["'self'", 'data:', 'https:'],
        'connect-src': ["'self'"],
        'object-src': ["'none'"],
        'frame-ancestors': ["'none'"],
        'form-action': ["'self'"],
        // Only force https when the site really is served over https (not for local testing).
        'upgrade-insecure-requests': process.env.CLIENT_URL.startsWith('https') ? [] : null,
      },
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use((req, res, next) => {
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  next();
});
// CLIENT_URL may hold several comma-separated origins (for example the www and non-www address).
const allowedOrigins = process.env.CLIENT_URL.split(',').map((o) => o.trim().replace(/\/$/, ''));
app.use(
  cors({
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
  })
);

// The Paystack webhook signature is computed over the raw bytes, so this
// route must be registered BEFORE express.json() parses the body.
app.post(
  '/api/transactions/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  handleWebhook
);

app.use(express.json({ limit: '100kb' })); // Parses incoming JSON request bodies
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Never let browsers or proxies cache API responses (they contain personal data).
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Strip MongoDB operators from user input before it reaches any query.
app.use(sanitize);

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev')); // Logs each request to the console during development
}

// --- Rate limiting ---
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again later' },
});

const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please slow down' },
});

app.use('/api', apiLimiter);
app.post(['/api/orders', '/api/transactions/initialize'], writeLimiter);
app.use(['/api/auth/login', '/api/auth/register', '/api/auth/forgot-password'], authLimiter);

// --- Routes ---
app.use('/api/health', healthRoutes);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// --- Optional: serve the built React app from this server ---
// With SERVE_CLIENT=true the whole store (website + API) runs from one address, which
// removes the need for cross-origin access and a second hosting service.
const clientDist = path.join(__dirname, '..', 'frontend', 'dist');
if (process.env.SERVE_CLIENT === 'true' && fs.existsSync(path.join(clientDist, 'index.html'))) {
  // Built files have content hashes in their names, so they can be cached for a year.
  app.use('/assets', express.static(path.join(clientDist, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
  // Any other page address belongs to the single-page app. Paths that look like files
  // (they contain a dot) are not pages, so a missing file gets a real 404.
  app.get(/^\/(?!api\/)[^.]*$/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// --- Error handling middleware (must be registered last) ---
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();

  // Release stock held by unpaid orders that were abandoned (hourly).
  const sweeper = setInterval(() => expireStaleOrders().catch((e) => console.error('Order expiry failed:', e.message)), 60 * 60 * 1000);
  sweeper.unref();
  expireStaleOrders().catch(() => {});

  const server = app.listen(PORT, () => {
    console.log(
      `Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
    );
  });

  // Finish in-flight requests and close the DB connection on shutdown.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down gracefully`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

if (require.main === module) {
  start();
}

module.exports = app;
