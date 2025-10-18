// src/context/BusTrackingContext.js (UPDATED)

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { AuthContext } from './AuthContext';
import { SOCKET_URL, API_URL } from '../config/config'; // Make sure API_URL is defined

export const BusTrackingContext = createContext();

export const BusTrackingProvider = ({ children }) => {
  const { userToken } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);
  const [buses, setBuses] = useState([]); // Stores static bus data (route, name)
  const [liveBusLocations, setLiveBusLocations] = useState({}); // Stores real-time location {busId: {lat, lng}}

  // --- REST API: Fetch initial list of all buses ---
  const fetchBuses = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/buses`);

      const initialLocations = {};
      response.data.forEach(bus => {
        const [lng, lat] = bus.currentLocation.coordinates;
        initialLocations[bus.busId] = { lat, lng, timestamp: bus.currentLocation.timestamp };
      });

      setBuses(response.data);
      setLiveBusLocations(initialLocations);

      return response.data; // Return the fetched data
    } catch (e) {
      console.error('Error fetching buses:', e.message);
      return [];
    }
  }, [API_URL]);

  // --- WebSocket Connection and Subscription Logic ---
  useEffect(() => {
    let newSocket;
    if (userToken) {
      console.log('Attempting to connect to socket...');
      newSocket = io(SOCKET_URL, {
        auth: { token: userToken },
      });

      newSocket.on('connect', async () => {
        console.log('🚌 Socket: Connected successfully!');

        // 2. Fetch all buses and subscribe to their rooms
        const allBuses = await fetchBuses();

        if (allBuses.length > 0) {
          allBuses.forEach(bus => {
            newSocket.emit('subscribeToBus', bus.busId);
            console.log(`Subscribed to Bus ID: ${bus.busId}`);
          });
        }
      });

      // 3. Listen for Live Location Updates
      newSocket.on('locationUpdate', (data) => {
        console.log(`Received update for ${data.busId}`);
        setLiveBusLocations(prevLocations => ({
          ...prevLocations,
          [data.busId]: {
            lat: data.lat,
            lng: data.lng,
            timestamp: data.timestamp
          }
        }));
      });

      newSocket.on('statusUpdate', (data) => {
        // Find the bus and update its tracking status
        setBuses(prevBuses =>
          prevBuses.map(bus =>
            bus.busId === data.busId ? { ...bus, isTracking: data.isTracking } : bus
          )
        );
        console.log(`Bus ${data.busId} tracking status set to ${data.isTracking}`);
      });

      // Cleanup
      setSocket(newSocket);
      return () => {
        if (newSocket) {
          console.log('🚌 Socket: Cleaning up connection.');
          newSocket.close();
        }
      };
    }
  }, [userToken, fetchBuses]);


  const contextValue = {
    socket,
    buses, // Static bus details
    liveBusLocations,
    fetchBuses // Real-time location data
  };

  return (
    <BusTrackingContext.Provider value={contextValue}>
      {children}
    </BusTrackingContext.Provider>
  );
};