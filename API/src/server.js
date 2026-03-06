// Main API server
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { closeConnection } = require('./database/connection');

// Parse command line arguments
const args = process.argv.slice(2);
let port = 3001;
let serverName = 'API-3001';

args.forEach((arg, index) => {
  if (arg === '--port' && args[index + 1]) {
    port = parseInt(args[index + 1]);
  }
  if (arg === '--name' && args[index + 1]) {
    serverName = args[index + 1];
  }
});

// Initialize Express app
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Store serverName for route handlers
app.locals.serverName = serverName;

// Routes
const algorithmConfigRouter = require('./routes/algorithm-configuration');
const transactionHistoryRouter = require('./routes/transaction-history');
const performanceResultsRouter = require('./routes/performance-results');

app.use('/api/algorithm-configuration', algorithmConfigRouter);
app.use('/api/transactions', transactionHistoryRouter);
app.use('/api/performance-results', performanceResultsRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    serverName: serverName,
    port: port,
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Load Balancer API Server',
    serverName: serverName,
    version: '1.0.0'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
const server = app.listen(port, () => {
  console.log(`${serverName} running on port ${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log(`${serverName} received SIGTERM, shutting down gracefully`);
  server.close(async () => {
    await closeConnection();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log(`${serverName} received SIGINT, shutting down gracefully`);
  server.close(async () => {
    await closeConnection();
    process.exit(0);
  });
});

module.exports = app;
