// src/navigation/AppNavigator.js

import React, { useContext } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { AuthContext } from '../context/AuthContext';
import { View, ActivityIndicator } from 'react-native';

// Import Screens (create these files next)
import LoginScreen from '../screens/Auth/LoginScreen';
import PassengerMapScreen from '../screens/PassengerMapScreen';
import DriverTrackingScreen from '../screens/DriverTrackingScreen';

const Stack = createStackNavigator();

const AppNavigator = () => {
  const { isLoading, userToken, userInfo } = useContext(AuthContext);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {userToken ? (
        // User is logged in
        userInfo.role === 'driver' ? (
          <Stack.Screen name="Driver" component={DriverTrackingScreen} options={{ title: 'Driver Tracker' }} />
        ) : (
          <Stack.Screen name="Passenger" component={PassengerMapScreen} options={{ title: 'Bus Tracker' }} />
        )
      ) : (
        // User is not logged in
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;