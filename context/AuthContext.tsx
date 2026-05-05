import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface AuthContextType {
  isLoggedIn: boolean;
  isAdmin: boolean;
  user: {
    email: string | null;
    userId: string | null;
    token: string | null;
    isAdmin: boolean;
  };
  login: (token: string, email: string, userId?: string, isAdmin?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SESSION_DURATION_DAYS = 7;
const SESSION_DURATION_MS = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000; // 7 days in milliseconds
const LOGIN_TIMESTAMP_KEY = 'loginTimestamp';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState({
    email: null as string | null,
    userId: null as string | null,
    token: null as string | null,
    isAdmin: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Check if user is already logged in on app startup
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        console.log('Checking auth status on app startup...');
        
        // Try to get token from AsyncStorage
        const token = await AsyncStorage.getItem('token');
        const email = await AsyncStorage.getItem('userEmail');
        const userId = await AsyncStorage.getItem('userId');
        const loginTimestampStr = await AsyncStorage.getItem(LOGIN_TIMESTAMP_KEY);
        const isAdminStr = await AsyncStorage.getItem('isAdmin');

        if (token && email) {
          // Check if session has expired (7 days)
          if (loginTimestampStr) {
            const loginTimestamp = parseInt(loginTimestampStr, 10);
            const currentTime = Date.now();
            const sessionAge = currentTime - loginTimestamp;

            if (sessionAge > SESSION_DURATION_MS) {
              console.log('Session expired (7 days passed), logging out...');
              // Session expired, clear everything
              await AsyncStorage.removeItem('token');
              await AsyncStorage.removeItem('userEmail');
              await AsyncStorage.removeItem('userId');
              await AsyncStorage.removeItem(LOGIN_TIMESTAMP_KEY);
              await AsyncStorage.removeItem('isAdmin');
              setIsLoggedIn(false);
              setIsAdmin(false);
              setIsLoading(false);
              return;
            } else {
              const daysRemaining = Math.ceil((SESSION_DURATION_MS - sessionAge) / (24 * 60 * 60 * 1000));
              console.log(`Session valid. ${daysRemaining} days remaining`);
            }
          }

          const isAdminValue = isAdminStr === 'true';
          console.log('Found existing session, restoring...', { email, isAdmin: isAdminValue });
          setUser({
            token,
            email,
            userId: userId || null,
            isAdmin: isAdminValue,
          });
          setIsLoggedIn(true);
          setIsAdmin(isAdminValue);
        } else {
          console.log('No existing session found');
          setIsLoggedIn(false);
          setIsAdmin(false);
        }
      } catch (error) {
        console.log('Error checking auth status:', error);
        setIsLoggedIn(false);
        setIsAdmin(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const login = async (token: string, email: string, userId?: string, isAdmin?: boolean) => {
    try {
      console.log('Auth Context: Logging in user:', { email, isAdmin: isAdmin || false });

      const now = Date.now();
      const loginTimestamp = now.toString();
      const isAdminValue = isAdmin || false;

      // Store in memory immediately
      setUser({
        token,
        email,
        userId: userId || null,
        isAdmin: isAdminValue,
      });
      setIsLoggedIn(true);
      setIsAdmin(isAdminValue);

      // Try to persist to AsyncStorage (non-blocking)
      try {
        await AsyncStorage.setItem('token', token);
        await AsyncStorage.setItem('userEmail', email);
        await AsyncStorage.setItem('isAdmin', isAdminValue.toString());
        if (userId) {
          await AsyncStorage.setItem('userId', userId);
        }
        // Store the login timestamp for session expiration tracking
        await AsyncStorage.setItem(LOGIN_TIMESTAMP_KEY, loginTimestamp);
        console.log('Auth data persisted to AsyncStorage with timestamp:', loginTimestamp);
      } catch (storageError) {
        console.log('Warning: Could not save to AsyncStorage, using in-memory storage', storageError);
        // Data is still in memory, so app will work this session
      }
    } catch (error) {
      console.log('Error in login:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      console.log('Auth Context: Logging out user');

      // Clear from memory immediately
      setUser({
        token: null,
        email: null,
        userId: null,
        isAdmin: false,
      });
      setIsLoggedIn(false);
      setIsAdmin(false);

      // Try to clear from AsyncStorage (non-blocking)
      try {
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('userEmail');
        await AsyncStorage.removeItem('userId');
        await AsyncStorage.removeItem(LOGIN_TIMESTAMP_KEY);
        await AsyncStorage.removeItem('isAdmin');
        console.log('Auth data cleared from AsyncStorage');
      } catch (storageError) {
        console.log('Warning: Could not clear AsyncStorage', storageError);
      }
    } catch (error) {
      console.log('Error in logout:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    isLoggedIn,
    isAdmin,
    user,
    login,
    logout,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
