// src/routes/bus.routes.js

const express = require('express');
const Bus = require('../models/Bus');
const router = express.Router();

// @desc    Get all buses (for passenger map)
// @route   GET /api/buses
// @access  Public
router.get('/', async (req, res) => {
  try {
    const buses = await Bus.find({}).select('-__v'); // Exclude the Mongoose version key
    res.json(buses);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Create a new bus (Admin only)
// @route   POST /api/buses
// @access  Private/Admin
router.post('/', async (req, res) => {
  const { busId, route, capacity } = req.body;
  try {
    const bus = new Bus({ busId, route, capacity });
    const createdBus = await bus.save();
    res.status(201).json(createdBus);
  } catch (error) {
    res.status(400).json({ message: 'Bus creation failed: ID/Route may be invalid or taken.' });
  }
});

// Add more routes here for GET /api/buses/:id, PUT/DELETE for bus management
// ...

module.exports = router;