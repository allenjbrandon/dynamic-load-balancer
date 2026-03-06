const express = require('express');
const router = express.Router();
const { getConnection } = require('../database/connection');

// GET /api/performance-results
router.get('/', async (req, res) => {
  try {
    const connection = await getConnection();
    const request = connection.request();
    
    const result = await request.query(
      'SELECT AlgorithmName, IsSynchronous, AvgMsPer100Requests FROM dbo.PerformanceResultsView'
    );
    
    res.json(result.recordset.map(row => ({
      algorithmName: row.AlgorithmName,
      isSynchronous: row.IsSynchronous,
      averageMs: row.AvgMsPer100Requests
    })));
  } catch (error) {
    console.error('Error fetching performance results:', error.message);
    res.status(500).json({ error: 'Failed to fetch performance results' });
  }
});

module.exports = router;
