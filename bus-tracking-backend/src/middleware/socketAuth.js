// src/middleware/socketAuth.js (NEW FILE)

const jwt = require('jsonwebtoken');
const User = require('../models/User'); // Assuming path is correct
require('dotenv').config();

const verifySocketToken = async (socket, next) => {
  // 1. Get the token from handshake headers (React Native often puts it here)
  const token = socket.handshake.auth.token || socket.handshake.query.token;

  if (token) {
    try {
      // 2. Verify the token using the same secret key
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // 3. Find the user in the database based on the ID in the token
      const user = await User.findById(decoded.id).select('-password');

      if (user) {
        // 4. Attach user data to the socket object for later use
        socket.user = {
          _id: user._id,
          name: user.name,
          role: user.role,
          bus: user.bus ? user.bus.toString() : null // Convert ObjectId to string
        };
        return next(); // Authentication successful
      }
    } catch (error) {
      console.error('Socket authentication failed:', error.message);
      // Fail with an unauthorized message
      return next(new Error('Authentication failed: Invalid token.'));
    }
  }

  // If no token is provided
  next(new Error('Authentication failed: No token provided.'));
};

module.exports = verifySocketToken;