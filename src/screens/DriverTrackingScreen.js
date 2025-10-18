// src/screens/DriverTrackingScreen.js (UPDATED)

import React, { useState, useContext, useEffect, useRef } from 'react';
import { View, Text, Button, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import * as Location from 'expo-location'; // For GPS tracking
import { AuthContext } from '../context/AuthContext';
import { BusTrackingContext } from '../context/BusTrackingContext';

const DriverTrackingScreen = () => {
  const { logout, userInfo } = useContext(AuthContext);
  const { socket } = useContext(BusTrackingContext);
  
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [statusMessage, setStatusMessage] = useState('Ready to track.');
  const locationWatcher = useRef(null); // To hold the GPS listener reference
  const socketInterval = useRef(null); // To hold the socket sending interval reference

  const busId = userInfo.bus; // This should be the MongoDB ObjectId or the human-readable ID

  // --- 1. Request Location Permissions on load ---
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setStatusMessage('Permission to access location was denied.');
        Alert.alert('Permission Denied', 'Location access is required to track the bus.');
        return;
      }
    })();
  }, []);

  // --- 2. Start Location Tracking (GPS Listener) ---
  const startTracking = async () => {
    if (!socket || socket.disconnected) {
      return Alert.alert('Connection Error', 'Not connected to the server.');
    }
    if (!busId) {
      return Alert.alert('Bus Error', 'Driver not linked to a bus ID.');
    }
  
    setIsTracking(true);
    setStatusMessage('Starting GPS tracking...');
  
    // Watch GPS changes and send directly
    locationWatcher.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 5,
      },
      (location) => {
        const { latitude, longitude } = location.coords;
        setCurrentLocation({ lat: latitude, lng: longitude });
        setStatusMessage(`Tracking... Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
  
        // 👇 Emit here instead of setInterval
        if (socket && socket.connected) {
          socket.emit('sendLocation', {
            busId: busId,  // must be MongoDB _id, backend converts to GU-001
            lat: latitude,
            lng: longitude,
          });
          console.log(`[Socket] Emitted location for ${busId}`);
        }
      }
    );
  };
  

  // --- 4. Stop Tracking ---
  const stopTracking = () => {
    if (socket && socket.connected && busId) {
      // ⚠️ This expects GU-001 in backend — so either
      // 1. adjust backend to accept _id, or
      // 2. fetch GU-001 from userInfo and send that here
      socket.emit('stopTracking', { busId });
      console.log(`[Socket] Emitted stopTracking for ${busId}`);
    }
  
    if (locationWatcher.current) {
      locationWatcher.current.remove();
      locationWatcher.current = null;
    }
  
    setIsTracking(false);
    setStatusMessage('Tracking stopped.');
    setCurrentLocation(null);
  };

  // --- 5. Cleanup on unmount/logout ---
  useEffect(() => {
    return () => {
      if (locationWatcher.current) {
        locationWatcher.current.remove();
      }
      if (socketInterval.current) {
        clearInterval(socketInterval.current);
      }
    };
  }, []);


  return (
    <View style={styles.container}>
      <Text style={styles.title}>Driver Panel</Text>
      <Text style={styles.busInfo}>Tracking Bus ID: {busId || 'Unassigned'}</Text>
      
      <View style={styles.buttonContainer}>
        <Button 
          title={isTracking ? "STOP TRACKING" : "START TRACKING"} 
          onPress={isTracking ? stopTracking : startTracking}
          color={isTracking ? 'red' : 'green'}
          disabled={!socket || !busId}
        />
      </View>

      <Text style={styles.status}>{statusMessage}</Text>
      
      <View style={styles.locationDisplay}>
          {isTracking && currentLocation && (
            <Text style={styles.locationText}>
              Lat: {currentLocation.lat.toFixed(6)}, Lng: {currentLocation.lng.toFixed(6)}
            </Text>
          )}
          {isTracking && !currentLocation && <ActivityIndicator size="small" />}
      </View>

      <Button title="Logout" onPress={logout} color="#888" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, alignItems: 'center', justifyContent: 'space-around' },
  title: { fontSize: 24, fontWeight: 'bold' },
  busInfo: { fontSize: 16, marginBottom: 20, color: '#333' },
  buttonContainer: { width: '80%', marginVertical: 20 },
  status: { fontSize: 14, color: '#007AFF', textAlign: 'center', marginVertical: 10 },
  locationDisplay: { height: 50, justifyContent: 'center' },
  locationText: { fontSize: 16, fontWeight: '500' },
});

export default DriverTrackingScreen;