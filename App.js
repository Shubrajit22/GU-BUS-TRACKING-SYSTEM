// App.js (Root File)

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import { BusTrackingProvider } from './src/context/BusTrackingContext'; // Will create this next

const App = () => {
  return (
    <AuthProvider>
      <NavigationContainer>
        {/* The BusTrackingProvider will manage the WebSocket connection */}
        <BusTrackingProvider> 
          <AppNavigator />
        </BusTrackingProvider>
      </NavigationContainer>
    </AuthProvider>
  );
};

export default App;