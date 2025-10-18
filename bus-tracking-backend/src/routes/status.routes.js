// src/routes/status.routes.js (NEW FILE)

const express = require('express');
const { getActiveConnections } = require('../websocket/socketManager');
const router = express.Router();

// @desc    Get real-time status (connected sockets)
// @route   GET /api/status/socket
// @access  Public
router.get('/socket', (req, res) => {
  res.json({
    message: 'Real-Time Socket Status',
    active_socket_connections: getActiveConnections(),
  });
});

module.exports = router;