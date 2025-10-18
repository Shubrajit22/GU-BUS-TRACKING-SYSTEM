// src/context/AuthContext.js

import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage'; // You'll need to install this library
import { API_URL } from '../config/config'; 

// IMPORTANT: Replace with your actual backend URL
const BASE_URL = API_URL || 'http://localhost:5000/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [userToken, setUserToken] = useState(null);
  const [userInfo, setUserInfo] = useState(null);

  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const response = await axios.post(`${BASE_URL}/auth/login`, {
        email,
        password,
      });

      let userData = response.data;
      setUserInfo(userData);
      setUserToken(userData.token);

      // Save user info and token for persistence
      await AsyncStorage.setItem('userInfo', JSON.stringify(userData));
      await AsyncStorage.setItem('userToken', userData.token);
      
    } catch (e) {
      console.error('Login error:', e.response ? e.response.data.message : e.message);
      alert('Login Failed: Check credentials or server status.');
    }
    setIsLoading(false);
  };

  const logout = async () => {
    setIsLoading(true);
    setUserToken(null);
    setUserInfo(null);
    await AsyncStorage.removeItem('userInfo');
    await AsyncStorage.removeItem('userToken');
    setIsLoading(false);
  };

  // Function to load token and user data on app start
  const isLoggedIn = async () => {
    try {
      let token = await AsyncStorage.getItem('userToken');
      let userData = await AsyncStorage.getItem('userInfo');
      
      if (token && userData) {
        setUserInfo(JSON.parse(userData));
        setUserToken(token);
      }
    } catch (e) {
      console.error('isLoggedIn error:', e);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    isLoggedIn();
  }, []);

  return (
    <AuthContext.Provider value={{ login, logout, isLoading, userToken, userInfo }}>
      {children}
    </AuthContext.Provider>
  );
};