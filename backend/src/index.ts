import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import productRoutes from './routes/product.routes';
import regulatoryRoutes from './routes/regulatory.routes';
import complianceRoutes from './routes/compliance.routes';
import translationRoutes from './routes/translation.routes';
import labelRoutes from './routes/label.routes';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (generated labels)
app.use('/labels', express.static('labels'));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.get('/api', (_req, res) => {
  res.json({ message: 'Food Export Compliance Service API' });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Product routes
app.use('/api/products', productRoutes);

// Regulatory routes
app.use('/api/regulations', regulatoryRoutes);

// Compliance routes
app.use('/api/compliance', complianceRoutes);

// Translation routes
app.use('/api/translate', translationRoutes);

// Label routes
app.use('/api/labels', labelRoutes);

// Start server only if not in test environment
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

export default app;
