// src/models/Bus.js

const mongoose = require('mongoose');

const BusSchema = new mongoose.Schema({
  busId: { // A unique, human-readable identifier (e.g., "B-001")
    type: String,
    required: true,
    unique: true,
  },
  route: {
    type: String,
    required: true,
  },
  driver: { // Reference to the driver user
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  isTracking: {
    type: Boolean,
    default: false,
  },
  // Real-time location data (updated via WebSocket)
  currentLocation: {
    type: { // Required for MongoDB Geospatial Queries
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: { // [longitude, latitude] - MongoDB standard
      type: [Number],
      default: [0, 0],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  capacity: {
    type: Number,
    default: 50,
  }
}, {
  timestamps: true,
});

// Index the 'currentLocation.coordinates' field for fast geospatial queries
BusSchema.index({ 'currentLocation.coordinates': '2dsphere' });

const Bus = mongoose.model('Bus', BusSchema);

module.exports = Bus;