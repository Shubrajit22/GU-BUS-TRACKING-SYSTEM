// src/app.js (FINALIZED)

const express = require('express');
const http = require('http');
const dotenv = require('dotenv');

// CALL DOTENV CONFIG FIRST!
dotenv.config();
const connectDB = require('./config/db');
const { initSocketServer } = require('./websocket/socketManager');

// Initialize DB Connection
connectDB();

const app = express();
const server = http.createServer(app); 

// --- Middleware ---
app.use(express.json()); 
app.use(require('cors')()); 

// --- Import Routes ---
const authRoutes = require('./routes/auth.routes');
const busRoutes = require('./routes/bus.routes');
const statusRoutes = require('./routes/status.routes'); // NEW IMPORT

// --- REST API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/buses', busRoutes);
app.use('/api/status', statusRoutes); // NEW ROUTE

// Basic Health Check Route
app.get('/', (req, res) => {
    res.send('Bus Tracking API Running!');
});

// --- Initialize Socket.IO Server ---
const io = initSocketServer(server);


// --- Start Server ---
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    const { address, port } = server.address(); 
    const host = address === '::' ? 'localhost' : address;
    
    console.log(`Server running on port ${PORT}`);
    console.log(`Access API at: http://${host}:${port}`); 
});