/**
 * Example: How to use the Auth Context in any page
 * 
 * This example shows how to:
 * 1. Check if user is logged in
 * 2. Access user data (email, token, userId)
 * 3. Logout
 * 4. Show different UI for logged-in vs logged-out users
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '@/context/AuthContext';

export default function ExamplePage() {
  const { isLoggedIn, user, logout } = useAuth();

  // Example 1: Show content only for logged-in users
  if (!isLoggedIn) {
    return (
      <View>
        <Text>Please login to access this page</Text>
      </View>
    );
  }

  // Example 2: Access user data
  const handleCreateAd = () => {
    console.log('Creating ad for:', user.email);
    console.log('User token:', user.token?.substring(0, 20) + '...');
    console.log('User ID:', user.userId);
    // Create ad logic here
  };

  // Example 3: Access user email or token for API calls
  const handlePlaceBid = () => {
    // Use user.token in API headers
    // Use user.email for notifications, etc.
    console.log('Placing bid with token:', user.token);
  };

  return (
    <View>
      <Text>Welcome, {user.email}!</Text>
      <TouchableOpacity onPress={handleCreateAd}>
        <Text>Create Ad</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={handlePlaceBid}>
        <Text>Place Bid</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * IMPORTANT: In any page that makes API calls, use user.token in headers:
 * 
 * Example API call:
 * const { user } = useAuth();
 * 
 * const createAd = async (adData) => {
 *   const res = await axios.post('/ads/create', adData, {
 *     headers: {
 *       Authorization: `Bearer ${user.token}`
 *     }
 *   });
 * };
 */
