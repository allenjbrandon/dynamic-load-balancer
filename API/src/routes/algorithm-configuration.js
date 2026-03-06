// Algorithm Configuration Routes
const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../database/connection');

const VALID_ALGORITHMS = ['RoundRobin', 'LeastConnections', 'Random', 'WeightedRoundRobin', 'SingleServer'];

// GET /api/algorithm-configuration
router.get('/', async (req, res) => {
  try {
    const connection = await getConnection();
    const request = connection.request();
    
    const result = await request.query(
      'SELECT TOP 1 * FROM AlgorithmConfiguration ORDER BY Datetime DESC'
    );
    
    const config = result.recordset[0];
    
    res.json({
      id: config.Id,
      name: config.Name,
      datetime: config.Datetime
    });
  } catch (error) {
    console.error('Error fetching algorithm configuration:', error.message);
    res.status(500).json({ error: 'Failed to fetch algorithm configuration' });
  }
});

// POST /api/algorithm-configuration
router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!VALID_ALGORITHMS.includes(name)) {
      return res.status(400).json({ error: 'Invalid algorithm name' });
    }
    
    const connection = await getConnection();
    const request = connection.request();
    
    request.input('name', sql.VarChar, name);
    
    const result = await request.query(
      'INSERT INTO AlgorithmConfiguration (Name, Datetime) OUTPUT INSERTED.* VALUES (@name, GETDATE())'
    );
    
    const newConfig = result.recordset[0];
    
    res.status(201).json({
      id: newConfig.Id,
      name: newConfig.Name,
      datetime: newConfig.Datetime
    });
  } catch (error) {
    console.error('Error creating algorithm configuration:', error.message);
    res.status(500).json({ error: 'Failed to create algorithm configuration' });
  }
});

module.exports = router;
