// src/routes/auth.routes.js

const express = require('express');
const { loginUser, registerUser } = require('../controllers/authController');
const router = express.Router();

// Public Routes
router.post('/login', loginUser);
router.post('/register', registerUser); // Should be protected by admin middleware

module.exports = router;