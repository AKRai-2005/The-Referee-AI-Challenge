import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Import middleware
import { errorHandler, requestLogger, corsConfig } from './middleware/validation';

// Import API routes
import servicesRouter from './routes/services';
import scoringRouter from './routes/scoring';
import comparisonsRouter from './routes/comparisons';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors(corsConfig));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'The Refree API'
  });
});

// API routes
app.use('/api/services', servicesRouter);
app.use('/api/scoring', scoringRouter);
app.use('/api/comparisons', comparisonsRouter);

// Root API endpoint
app.get('/api', (req, res) => {
  res.json({ 
    message: 'The Refree API - Cloud Service Comparison Tool',
    version: '1.0.0',
    endpoints: {
      services: '/api/services',
      scoring: '/api/scoring',
      comparisons: '/api/comparisons',
      health: '/health'
    }
  });
});

// Use custom error handler
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false,
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Start server only if this file is run directly
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 The Refree API server running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🔗 API endpoint: http://localhost:${PORT}/api`);
  });
}

export default app;