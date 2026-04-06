// src/navigation/AppNavigator.js
import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, TouchableOpacity, Text, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';

// Screens
import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import DonationsScreen from '../screens/DonationsScreen';
import DonorsScreen from '../screens/DonorsScreen';
import AddDonorScreen from '../screens/AddDonorsScreen';
import AddDonationScreen from '../screens/AddDonationScreen';
import EditDonationScreen from '../screens/EditDonationScreen';
import FundsScreen from '../screens/FundsScreen';
import AddFundScreen from '../screens/AddFundScreen';
import PaymentMethodsScreen from '../screens/PaymentMethodsScreen';
import AddPaymentMethodScreen from '../screens/AddPaymentMethodScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Bottom Tab Navigator
function TabNavigator({ setUserToken }) {
  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        onPress: async () => {
          await SecureStore.deleteItemAsync('userToken');
          setUserToken(null);
        }
      }
    ]);
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerRight: () => (
          <TouchableOpacity onPress={handleLogout} style={{ marginRight: 15 }}>
            <Text style={{ color: 'red', fontWeight: 'bold' }}>Logout</Text>
          </TouchableOpacity>
        ),
        tabBarIcon: ({ color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Donations') iconName = 'cash';
          else if (route.name === 'Donors') iconName = 'people';
          else if (route.name === 'Funds') iconName = 'cash';
          else if (route.name === 'PaymentMethods') iconName = 'cash';

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: 'blue',
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen name="Home">
        {props => <HomeScreen {...props} setUserToken={setUserToken} />}
      </Tab.Screen>

      <Tab.Screen name="Donations" component={DonationsScreen} />
      <Tab.Screen name="Donors" component={DonorsScreen} />
      <Tab.Screen name="Funds" component={FundsScreen} />
      <Tab.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
    </Tab.Navigator>
  );
}

// Main App Navigator
export default function AppNavigator() {
  const [userToken, setUserToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkToken = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      setUserToken(token);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkToken();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="blue" />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {userToken ? (
        <>
          {/* Main Tabs */}
          <Stack.Screen name="Main" options={{ headerShown: false }}>
            {props => <TabNavigator {...props} setUserToken={setUserToken} />}
          </Stack.Screen>

          {/* Donor Screens */}
          <Stack.Screen 
            name="AddDonor" 
            component={AddDonorScreen}
            options={{ title: "Add Donor" }}
          />

          {/* Donation Screens */}
          <Stack.Screen 
            name="AddDonation" 
            component={AddDonationScreen}
            options={{ title: "Add Donation" }}
          />
          <Stack.Screen 
            name="EditDonation" 
            component={EditDonationScreen}
            options={{ title: "Edit Donation" }}
          />

          {/* Fund Screens */}
          <Stack.Screen 
            name="AddFund" 
            component={AddFundScreen}
            options={{ title: "Add Funds" }}
          />

          <Stack.Screen 
            name="AddPaymentMethod" 
            component={AddPaymentMethodScreen}
            options={{ title: "Add Payment Method" }}
          />
        </>
      ) : (
        <Stack.Screen name="Login" options={{ headerShown: false }}>
          {props => <LoginScreen {...props} setUserToken={setUserToken} />}
        </Stack.Screen>
      )}
    </Stack.Navigator>
  );
}