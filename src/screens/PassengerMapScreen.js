// src/screens/PassengerMapScreen.js (UPDATED)

import React, { useContext, useState, useMemo, useCallback } from 'react';
import { 
  View, Text, Button, StyleSheet, ActivityIndicator, 
  ScrollView, TouchableOpacity // <-- FIX: ScrollView and TouchableOpacity added here
} from 'react-native';
import MapView, { Marker } from '../components/Map'; // Import Marker
import { AuthContext } from '../context/AuthContext';
import { BusTrackingContext } from '../context/BusTrackingContext'; // Import tracking context
import { Ionicons } from '@expo/vector-icons';

const PassengerMapScreen = () => {
  const { logout, userInfo } = useContext(AuthContext);
  const { buses, liveBusLocations, socket, fetchBuses } = useContext(BusTrackingContext); 

  //Tracks which bus IDs the user has actively selected to see
  const [trackedBusIds, setTrackedBusIds] = useState({});

  const activeBusCount = useMemo(() => {
    return buses.filter(bus => 
        bus.isTracking === true && trackedBusIds[bus.busId]
    ).length;
}, [buses, trackedBusIds]);

const handleRefreshList = useCallback(() => {
    // This function re-runs the REST API call inside the context
    if (fetchBuses) {
        console.log("Refreshing bus list via REST API...");
        fetchBuses();
    }
}, [fetchBuses]);


const toggleTracking = (busId, isCurrentlyTracking) => {
    // 1. Update local state
    setTrackedBusIds(prev => ({
        ...prev,
        [busId]: !prev[busId] // Toggle the boolean status
    }));

    // 2. Update Socket subscription
    if (socket && socket.connected) {
        const event = isCurrentlyTracking ? 'unsubscribeFromBus' : 'subscribeToBus';
        socket.emit(event, busId);
        console.log(`${event} emitted for Bus ID: ${busId}`);
    }
};

  // Set initial region to a centralized location (e.g., Guwahati University or a common bus route start)
  const initialRegion = {
    latitude: 26.1360, // Example center latitude (Guwahati area)
    longitude: 91.7342, // Example center longitude
    latitudeDelta: 0.1, // Zoom level
    longitudeDelta: 0.1,
  };

  const busMarkers = buses.map(bus => {
    // Marker Visibility Rule: Must be selected by user AND actively tracking AND have a non-(0,0) location
    if (!trackedBusIds[bus.busId] || !bus.isTracking) {
        return null;
    }

    const location = liveBusLocations[bus.busId];
    
    if (!location || (location.lat === 0 && location.lng === 0)) {
        return null; 
    }

    return (
        <Marker
        key={bus._id}
        coordinate={{ latitude: location.lat, longitude: location.lng }}
        title={`Bus: ${bus.busId}`}
        description={`Route: ${bus.route}`}
        pinColor="blue"
    >
        <MapView.Callout>
            <Text style={{ fontWeight: 'bold' }}>{bus.busId}</Text>
            <Text>{bus.route}</Text>
            <Text style={{ fontSize: 10 }}>Live: {new Date(location.timestamp).toLocaleTimeString()}</Text>
        </MapView.Callout>
    </Marker>
    );
});

  return (
    <View style={styles.container}>
      {/* ⚠️ Ensure you have configured your MapView API keys for production */}
      <MapView
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={true} // Shows the passenger's location
        followsUserLocation={true}
      >
        {busMarkers}
      </MapView>

      <View style={styles.busListOverlayRight}>
  <View style={styles.overlayHeader}>
    <Text style={styles.overlayTitle}>Available Buses</Text>
    <TouchableOpacity onPress={handleRefreshList} style={styles.refreshButton}>
      <Ionicons name="refresh" size={20} color="#007AFF" />
    </TouchableOpacity>
  </View>
  <ScrollView style={{ maxHeight: 150 }}>
    {buses.length === 0 ? (
      <ActivityIndicator size="small" color="#007AFF" />
    ) : (
      buses.map(bus => {
        const isSelected = trackedBusIds[bus.busId];
        const isLive = bus.isTracking;
        return (
          <TouchableOpacity
            key={bus._id}
            style={[styles.busItem, isSelected && styles.busItemSelected]}
            onPress={() => toggleTracking(bus.busId, isSelected)}
          >
            <View style={styles.busTextContainer}>
              <Text style={styles.busIdText}>{bus.busId}</Text>
              <Text style={styles.routeText}>{bus.route}</Text>
            </View>
            <View style={styles.statusPill}>
              <Text style={[styles.statusTextPill, isLive ? styles.statusLive : styles.statusOffline]}>
                {isLive ? 'LIVE' : 'OFFLINE'}
              </Text>
              <Ionicons
                name={isSelected ? 'eye' : 'eye-off'}
                size={20}
                color={isSelected ? '#007AFF' : '#666'}
                style={{ marginLeft: 10 }}
              />
            </View>
          </TouchableOpacity>
        );
      })
    )}
  </ScrollView>
</View>

      
      {/* Display area for user info and logout */}
      <View style={styles.infoBox}>
          <Text style={styles.welcomeText}>Welcome, {userInfo.name}!</Text>
          <Text style={styles.roleText}>Your role: {userInfo.role}</Text>
          {activeBusCount > 0 ? (
                    <Text style={styles.statusText}>Tracking {activeBusCount} Active Bus(es)</Text>
                ) : (
                    <Text style={styles.statusText}>No Buses Currently Tracking</Text>
                )}
          <Button title="Logout" onPress={logout} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        flex: 1, // Map takes up most of the screen
        width: '100%',
    },
    busListOverlayRight: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 250, // Fixed width for the vertical list
        maxHeight: '80%', // Maximum height relative to the screen
        backgroundColor: 'white',
        borderRadius: 10,
        padding: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    overlayHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 5,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        marginBottom: 5,
    },
    overlayTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    refreshButton: {
        padding: 5,
    },
  busItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: '#f0f0f0',
  },
  busItemSelected: {
      backgroundColor: '#e6f2ff', // Light blue background for selected items
      borderRadius: 5,
      paddingHorizontal: 5
  },
  busTextContainer: {
      flex: 1,
  },
  busIdText: {
      fontWeight: 'bold',
      fontSize: 15,
      color: '#333'
  },
  routeText: {
      fontSize: 12,
      color: '#666',
  },
  statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
  },
  statusTextPill: {
      fontSize: 10,
      fontWeight: 'bold',
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 10,
      color: 'white',
  },
  statusLive: {
      backgroundColor: 'green',
  },
  statusOffline: {
      backgroundColor: '#888',
  },
    infoBox: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        backgroundColor: 'white',
        padding: 15,
        borderTopLeftRadius: 15,
        borderTopRightRadius: 15,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 5,
    },
    welcomeText: {
        fontSize: 18, 
        fontWeight: 'bold', 
        marginBottom: 5
    },
    roleText: {
        fontSize: 14, 
        color: '#666', 
        marginBottom: 5
    },
    statusText: {
        fontSize: 14, 
        fontWeight: '500', 
        color: 'green',
        marginBottom: 10
    }
});

export default PassengerMapScreen;