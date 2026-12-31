import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { errorHandler, notFound } from './middleware/error-handler.js';
import productRoutes from './routes/products.routes.js';
import cartRoutes from './routes/cart.routes.js';
import orderRoutes from './routes/orders.routes.js';
import userRoutes from './routes/users.routes.js';
// Stripe routes are stubs — payments are intentionally not wired in this demo.
// import stripeRoutes from './routes/stripe.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(compression({}) as unknown as express.RequestHandler);
app.use(helmet());

/**
 * CORS allow-list
 *
 * Browser origins must be explicitly allow-listed via ALLOWED_ORIGINS
 * (comma-separated). FRONTEND_URL is honored for backwards compatibility.
 * In non-production environments a localhost-only default keeps local
 * development frictionless. Requests without an Origin header (curl,
 * server-to-server) are not restricted by CORS.
 */
const allowedOrigins = [
  ...(process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL.trim()] : []),
].filter(origin => origin.length > 0);

if (allowedOrigins.length === 0) {
  if (process.env.NODE_ENV === 'production') {
    console.warn(
      '⚠️  ALLOWED_ORIGINS is empty in production — no browser origin will be allowed.'
    );
  } else {
    allowedOrigins.push(
      'http://localhost:8080',
      'http://localhost:5173',
      'http://localhost:4173'
    );
  }
}

app.use(
  cors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void
    ) => {
      // Allow requests with no origin (mobile apps, curl, health checks)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Behind proxies (Vercel, Render, nginx) the socket IP is the proxy's — without
// this, every client would share the proxy's single rate-limit bucket.
app.set('trust proxy', 1);

const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 300, // requests per IP per window; tune via RATE_LIMIT_MAX_REQUESTS
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Root probe (Render's GET/HEAD /): a lightweight 200 so anyone opening the
// base URL — and platform health probes — get a clean response instead of
// falling through to the 404 catch-all.
app.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Natededev E-Commerce API',
    health: '/health',
    api: '/api',
  });
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes); // server-computed totals
app.use('/api/users', userRoutes);
// app.use('/api/stripe', stripeRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    app.listen(Number(PORT), '0.0.0.0', () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`🌐 Network access: http://0.0.0.0:${PORT}/health`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Unhandled rejections are logged but don't kill the process; a stray
// rejected promise must not take the whole API down.
process.on('unhandledRejection', (err: Error) => {
  console.error('Unhandled Promise Rejection:', err);
});

// Uncaught exceptions are fatal — log and exit.
process.on('uncaughtException', (err: Error) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

startServer();