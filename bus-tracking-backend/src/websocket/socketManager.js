// src/websocket/socketManager.js (UPDATED to track connection count)

const { Server } = require('socket.io');
const verifySocketToken = require('../middleware/socketAuth');
const Bus = require('../models/Bus');

// A simple counter to track active connections
let activeConnections = 0; 

// Function to initialize the Socket.IO server
const initSocketServer = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: [
                "http://localhost:8081",
                "http://192.168.29.98:8081", // Your IP for mobile/other devices
                "http://localhost:19006" 
            ], // Replace with your React Native host later
            methods: ["GET", "POST"]
        }
    });

    console.log('Socket.IO Server initialized.');

    io.use(verifySocketToken); 

    // --- Connection Handling ---
    io.on('connection', (socket) => {
        activeConnections++; // Increment on connection
        console.log(`\n================================`);
        // 👇 THIS LINE SHOWS THE AUTHENTICATED USER IN THE CONSOLE
        console.log(`✅ USER LOGGED IN: ${socket.user.name} (${socket.user.role})`);
        console.log(`Socket ID: ${socket.id}`);
        console.log(`Active Socket Users: ${activeConnections}`);
        console.log(`================================`);

        // --- Driver Location Update ---
        socket.on('sendLocation', async (data) => { // NOTE: Added 'async' keyword
            const mongoBusId = data.busId; 
            const { busId, lat, lng } = data;

            const busRecord = await Bus.findById(mongoBusId).select('busId');
            if (!busRecord) return console.error(`Bus record not found for _id: ${mongoBusId}`);
            
            const humanBusId = busRecord.busId;
            
            // 1. (Security Check) Ensure the authenticated user is the driver of this bus
            if (socket.user.bus !== busId) {
                console.warn(`Unauthorized location update attempt by ${socket.user.name} for ${busId}`);
                // Optional: send error back to driver
                return socket.emit('error', 'Unauthorized to update this bus location.');
            }

            try {
                const updatedBus = await Bus.findByIdAndUpdate(
                    mongoBusId,
                    { 
                        isTracking: true,
                        'currentLocation.coordinates': [lng, lat],
                        'currentLocation.timestamp': new Date()
                    },
                    { new: true }
                );
                
                if (!updatedBus) {
                    console.error(`Bus not found for ID: ${mongoBusId}`);
                    return;
                }
                
                io.to(updatedBus.busId).emit('locationUpdate', {
                    busId: updatedBus.busId,  // GU-001
                    lat,
                    lng,
                    timestamp: new Date().toISOString(),
                });
                
                io.to(updatedBus.busId).emit('statusUpdate', {
                    busId: updatedBus.busId,
                    isTracking: true,
                    message: 'Tracking started.'
                });
                
                
            } catch (error) {
                console.error('Error updating bus location:', error.message);
            }
        });
        socket.on('stopTracking', async (data) => { 
            const { busId } = data; // Expected: { busId: '68d94730f4ad4eef03ecbeee' }
    
            // 1. (Security Check) 
            if (socket.user.bus !== busId) {
                console.warn(`Unauthorized stop tracking attempt by ${socket.user.name}`);
                return;
            }
    
            try {
                // 2. Update the Bus status in MongoDB
                await Bus.findOneAndUpdate(
                    { busId: busId }, // Use busId for consistency
                    { isTracking: false },
                    { new: true }
                );
    
                // 3. Broadcast the status change to all passengers in the room
                io.to(busId).emit('statusUpdate', {
                    busId: busId,
                    isTracking: false,
                    message: 'Bus tracking has ended.'
                });
    
                console.log(`Tracking stopped and broadcasted for Bus ID: ${busId}`);
    
            } catch (error) {
                console.error('Error stopping tracking:', error.message);
            }
        });

        // --- Passenger/Client Subscribes to a Bus ---
        socket.on('subscribeToBus', (busId) => {
            // BusId here is the human-readable ID (GU-001) from the passenger list
            socket.join(busId); 
            console.log(`${socket.user.name} subscribed to bus room: ${busId}`);
        });
        socket.on('unsubscribeFromBus', (busId) => {
            // BusId here is the human-readable ID (GU-001)
            socket.leave(busId);
            console.log(`${socket.user.name} unsubscribed from bus room: ${busId}`);
        });

        // --- Disconnection ---
        socket.on('disconnect', () => {
            activeConnections--; // Decrement on disconnection
            console.log(`\n--- ❌ USER DISCONNECTED ---`);
            console.log(`User: ${socket.user.name}`);
            console.log(`Active Socket Users: ${activeConnections}`);
        });
        
        socket.on('error', (err) => {
            console.error('Socket Error:', err.message);
        });


    });
    
    return io;
};

// We can optionally export the count function for API integration if needed
const getActiveConnections = () => activeConnections;

module.exports = { initSocketServer, getActiveConnections };