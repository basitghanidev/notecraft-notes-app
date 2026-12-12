const express = require('express');
const db = require('../config/database');

const router = express.Router();

router.get('/', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    await db.checkConnection();
    dbStatus = 'connected';
  } catch {
    dbStatus = 'unreachable';
  }

  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'notes-app-backend',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
