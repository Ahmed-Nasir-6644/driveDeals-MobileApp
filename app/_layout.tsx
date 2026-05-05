import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import Header from '@/components/Header';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AuthGate>
          <View style={{ flex: 1, backgroundColor: '#0a0a0f' }}>
            <Header />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
              <Stack.Screen name="login" options={{ headerShown: false }} />
              <Stack.Screen name="signup" options={{ headerShown: false }} />
              <Stack.Screen name="profile" options={{ headerShown: false }} />
              <Stack.Screen name="MyAds" options={{ headerShown: false }} />
              <Stack.Screen name="admin-panel" options={{ headerShown: false }} />
              <Stack.Screen name="chat" options={{ headerShown: false }} />
              <Stack.Screen name="chat/[chatId]" options={{ headerShown: false }} />
            </Stack>
          </View>
        </AuthGate>
        <StatusBar style="auto" />
      </ThemeProvider>
    </AuthProvider>
  );
}

function AuthGate({ children }: { children: ReactNode }) {
  const { isLoggedIn, isAdmin, isLoading } = useAuth();
  const segments = useSegments();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0a0a0f' }}>
        <ActivityIndicator color="#d4ff3a" size="large" />
      </View>
    );
  }

  const currentRoute = segments[0];
  const isAuthRoute = currentRoute === 'login' || currentRoute === 'signup';
  const isAdminRoute = currentRoute === 'admin-panel';
  
  // Public routes (accessible without login)
  const isPublicRoute =
    currentRoute === '(tabs)' ||
    currentRoute === 'AboutUs' ||
    currentRoute === 'BrowseCars' ||
    currentRoute === 'ad';
  
  // Protected routes (require login)
  const isProtectedRoute = currentRoute === 'profile' || currentRoute === 'MyAds' || currentRoute === 'chat' || currentRoute === 'myBids' || currentRoute === 'post-ad';

  // If not logged in and on a protected route, redirect to login
  if (!isLoggedIn && isProtectedRoute) {
    return <Redirect href="/login" />;
  }

  // If logged in and on auth routes, redirect to appropriate home
  if (isLoggedIn && isAuthRoute) {
    return isAdmin ? <Redirect href="/admin-panel" /> : <Redirect href="/(tabs)" />;
  }

  // If admin is logged in but trying to access user routes, redirect to admin panel
  if (isLoggedIn && isAdmin && !isAdminRoute && !isAuthRoute && !isPublicRoute) {
    return <Redirect href="/admin-panel" />;
  }

  // If non-admin is logged in and trying to access admin routes, redirect to home
  if (isLoggedIn && !isAdmin && isAdminRoute) {
    return <Redirect href="/(tabs)" />;
  }

  return children;
}
