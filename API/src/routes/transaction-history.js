// Transaction History Routes
const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../database/connection');

// Concurrency limiter - simulates real server capacity
let activeRequests = 0;
const MAX_CONCURRENT = 5;

async function waitForCapacity() {
  while (activeRequests >= MAX_CONCURRENT) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  activeRequests++;
}

function releaseCapacity() {
  activeRequests--;
}

// GET /api/transactions/:requestGroupId
router.get('/:requestGroupId', async (req, res) => {
  try {
    const { requestGroupId } = req.params;
    
    const connection = await getConnection();
    const request = connection.request();
    
    request.input('requestGroupId', sql.UniqueIdentifier, requestGroupId);
    
    const result = await request.query(
      'SELECT * FROM dbo.GetTransactionsByRequestGroupId(@requestGroupId) ORDER BY RequestOrder ASC'
    );
    
    res.json(result.recordset.map(transaction => ({
      id: transaction.Id,
      algorithmName: transaction.AlgorithmName,
      requestGroupId: transaction.RequestGroupId,
      serverProcessed: transaction.ServerProcessed,
      requestOrder: transaction.RequestOrder,
      datetime: transaction.Datetime
    })));
  } catch (error) {
    console.error('Error fetching transactions:', error.message);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// POST /api/transactions
router.post('/', async (req, res) => {
  // Wait for server capacity before processing
  await waitForCapacity();
  
  try {
    const { algorithmName, requestGroupId, requestOrder, isSynchronous } = req.body;
    const serverName = req.app.locals.serverName;
    
    const connection = await getConnection();
    
    // Get algorithm ID from name
    const algorithmRequest = connection.request();
    algorithmRequest.input('name', sql.VarChar, algorithmName);
    const algorithmResult = await algorithmRequest.query(
      'SELECT Id FROM AlgorithmConfiguration WHERE Name = @name'
    );
    
    const algorithmId = algorithmResult.recordset[0].Id;
    
    // Simulate realistic API work time (required for concurrency demo)
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Insert transaction
    const transactionRequest = connection.request();
    transactionRequest.input('algorithmId', sql.UniqueIdentifier, algorithmId);
    transactionRequest.input('requestGroupId', sql.UniqueIdentifier, requestGroupId);
    transactionRequest.input('serverProcessed', sql.VarChar, serverName);
    transactionRequest.input('requestOrder', sql.Int, requestOrder);
    transactionRequest.input('isSynchronous', sql.Bit, isSynchronous || false);
    
    const result = await transactionRequest.query(
      'INSERT INTO TransactionHistory (AlgorithmId, RequestGroupId, ServerProcessed, RequestOrder, IsSynchronous, Datetime) OUTPUT INSERTED.* VALUES (@algorithmId, @requestGroupId, @serverProcessed, @requestOrder, @isSynchronous, GETDATE())'
    );
    
    const transaction = result.recordset[0];
    
    res.status(201).json({
      id: transaction.Id,
      algorithmId: transaction.AlgorithmId,
      requestGroupId: transaction.RequestGroupId,
      serverProcessed: transaction.ServerProcessed,
      requestOrder: transaction.RequestOrder,
      datetime: transaction.Datetime
    });
  } catch (error) {
    console.error('Error creating transaction:', error.message);
    res.status(500).json({ error: 'Failed to create transaction' });
  } finally {
    releaseCapacity();
  }
});

module.exports = router;
