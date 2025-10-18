// src/components/Map.web.js 
// Chosen by RN/Expo for the web platform

import React from 'react';
import { GoogleMap, useJsApiLoader, Marker as WebMarker } from '@react-google-maps/api';

const libraries = ['places'];
const containerStyle = { width: '100%', height: '100%' };

// --- 1. Web Marker Component ---
const Marker = (props) => {
    // Web Marker expects position, not coordinate
    const position = { 
        lat: props.coordinate.latitude, 
        lng: props.coordinate.longitude 
    };
    return (
        <WebMarker 
            position={position} 
            title={props.title} 
            // In a real app, you would add more logic for tooltips/callouts
        />
    );
};
export { Marker };

// --- 2. Web Map View Component ---
const MapView = (props) => {
    const { isLoaded } = useJsApiLoader({
        // ⚠️ IMPORTANT: Replace 'YOUR_GOOGLE_MAPS_API_KEY'
        googleMapsApiKey: 'AIzaSyCHluxL3uFsdlKH2ZhpDLNOMeAdBmZsl0c', 
        libraries,
    });

    const center = {
        lat: props.initialRegion.latitude,
        lng: props.initialRegion.longitude,
    };

    return isLoaded ? (
        <GoogleMap
            mapContainerStyle={containerStyle}
            center={center}
            zoom={props.initialRegion.latitudeDelta ? 12 : 10} // Simple zoom logic
        >
            {/* Render children (Markers) passed from PassengerMapScreen */}
            {props.children}
        </GoogleMap>
    ) : 
    <div style={containerStyle}>Loading Map...</div>;
};

// MapView is the default export
export default MapView;