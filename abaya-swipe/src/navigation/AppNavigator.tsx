import React, { useState, useEffect, useRef } from 'react';
import { Text, ActivityIndicator, View, Platform } from 'react-native';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { storageService } from '../services/storageService';

import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { OtpScreen } from '../screens/OtpScreen';
import { EmirateSelectionScreen } from '../screens/EmirateSelectionScreen';
import { TermsScreen } from '../screens/TermsScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen';
import { SwipeScreen } from '../screens/SwipeScreen';
import { LikedScreen } from '../screens/LikedScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { DetailScreen } from '../screens/DetailScreen';
import { ExploreCollectionsScreen } from '../screens/ExploreCollectionsScreen';
import { CategorySwipeScreen } from '../screens/CategorySwipeScreen';
import { OpinionResponseScreen } from '../screens/OpinionResponseScreen';
import { CartScreen } from '../screens/CartScreen';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { PaymentSuccessScreen } from '../screens/PaymentSuccessScreen';
import { PaymentCancelScreen } from '../screens/PaymentCancelScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  return (
    <Tab.Navigator
      id="MainTabs"
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          display: 'none',
        },
        tabBarActiveTintColor: '#FFD700',
        tabBarInactiveTintColor: '#666',
      }}
    >
      <Tab.Screen
        name="SwipeTab"
        component={SwipeScreen}
        options={{
          tabBarLabel: 'Swipe',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 22, color }}>◇</Text>
          ),
        }}
      />
      <Tab.Screen
        name="SavedTab"
        component={LikedScreen}
        options={{
          tabBarLabel: 'Saved',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 22, color }}>♥</Text>
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 22, color }}>○</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [paymentRedirect, setPaymentRedirect] = useState<{ status: string; orderId: string } | null>(null);
  const navigationRef = useRef<NavigationContainerRef<any>>(null);

  useEffect(() => {
    checkOnboardingStatus();
    checkPaymentRedirect();
  }, []);

  const checkPaymentRedirect = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paymentStatus = params.get('payment_status');
      const orderId = params.get('order_id');
      
      if (paymentStatus && orderId) {
        setPaymentRedirect({ status: paymentStatus, orderId });
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  };

  useEffect(() => {
    if (!isLoading && hasCompletedOnboarding && paymentRedirect && navigationRef.current) {
      const timer = setTimeout(() => {
        if (paymentRedirect.status === 'success') {
          navigationRef.current?.navigate('PaymentSuccess', { orderId: paymentRedirect.orderId });
        } else if (paymentRedirect.status === 'cancelled') {
          navigationRef.current?.navigate('PaymentCancel', { orderId: paymentRedirect.orderId });
        }
        setPaymentRedirect(null);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isLoading, hasCompletedOnboarding, paymentRedirect]);

  const checkOnboardingStatus = async () => {
    try {
      const completed = await storageService.hasCompletedOnboarding();
      setHasCompletedOnboarding(completed);
    } catch (error) {
      console.error('Error checking onboarding status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        id="RootStack"
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#000' },
          animation: 'fade',
        }}
        initialRouteName={hasCompletedOnboarding ? 'Main' : 'Splash'}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="OtpScreen" component={OtpScreen} />
        <Stack.Screen name="EmirateSelection" component={EmirateSelectionScreen} />
        <Stack.Screen name="Terms" component={TermsScreen} />
        <Stack.Screen name="Privacy" component={PrivacyScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen
          name="Detail"
          component={DetailScreen}
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="ExploreCollections"
          component={ExploreCollectionsScreen}
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="CategorySwipe"
          component={CategorySwipeScreen}
          options={{
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="OpinionResponse"
          component={OpinionResponseScreen}
          options={{
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="Cart"
          component={CartScreen}
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="Checkout"
          component={CheckoutScreen}
          options={{
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="PaymentSuccess"
          component={PaymentSuccessScreen}
          options={{
            presentation: 'card',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="PaymentCancel"
          component={PaymentCancelScreen}
          options={{
            presentation: 'card',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
