import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  StatusBar,
  Dimensions,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

const { width } = Dimensions.get('window');

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const { isLoggedIn, user, logout } = useAuth();
  const menuSlideAnim = React.useRef(new Animated.Value(0)).current;

  const handleMenuOpen = () => {
    setMenuOpen(true);
    Animated.timing(menuSlideAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const handleMenuClose = () => {
    Animated.timing(menuSlideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      setMenuOpen(false);
    });
  };

  const navigateTo = (route: string) => {
    handleMenuClose();
    router.push(route as any);
  };

  const handleLogout = async () => {
    try {
      await logout();
      handleMenuClose();
      router.push('/' as any);
    } catch (error) {
      console.log('Logout error:', error);
    }
  };

  const overlayOpacity = menuSlideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.5],
  });

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0f" />
      
      {/* Header Bar */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>Drive Deals</Text>
        </View>

        {/* Three-Dot Menu */}
        <TouchableOpacity
          style={styles.menuButton}
          onPress={handleMenuOpen}
          activeOpacity={0.7}
        >
          <Ionicons name="ellipsis-vertical" size={24} color="#d4ff3a" />
        </TouchableOpacity>
      </View>

      {/* Menu Modal */}
      <Modal
        visible={menuOpen}
        transparent={true}
        animationType="none"
        onRequestClose={handleMenuClose}
      >
        {/* Overlay */}
        <Animated.View
          style={[
            styles.overlay,
            {
              opacity: overlayOpacity,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={handleMenuClose}
            style={styles.overlayTouchable}
          />
        </Animated.View>

        {/* Menu Content */}
        <View style={styles.menuContainer}>
          <Animated.View
            style={[
              styles.menuContent,
              {
                transform: [
                  {
                    translateX: menuSlideAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-320, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {/* Menu Header */}
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>Menu</Text>
              <TouchableOpacity onPress={handleMenuClose}>
                <Ionicons name="close" size={28} color="#f4f4f7" />
              </TouchableOpacity>
            </View>

            {/* User Info (if logged in) */}
            {isLoggedIn && user.email && (
              <View style={styles.userInfo}>
                <Ionicons name="person-circle" size={48} color="#d4ff3a" />
                <Text style={styles.userEmail}>{user.email}</Text>
              </View>
            )}

            {/* Menu Items */}
            <ScrollView style={styles.menuItems} showsVerticalScrollIndicator={false}>
              {/* Home */}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/')}
              >
                <Ionicons name="home" size={20} color="#d4ff3a" />
                <Text style={styles.menuItemText}>Home</Text>
              </TouchableOpacity>

              {/* Browse Cars */}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/BrowseCars')}
              >
                <Ionicons name="list" size={20} color="#d4ff3a" />
                <Text style={styles.menuItemText}>Browse Cars</Text>
              </TouchableOpacity>

              {/* About Us */}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigateTo('/AboutUs')}
              >
                <Ionicons name="information-circle" size={20} color="#d4ff3a" />
                <Text style={styles.menuItemText}>About Us</Text>
              </TouchableOpacity>

              {/* Divider */}
              {isLoggedIn && <View style={styles.menuDivider} />}

              {/* Authenticated User Menu Items */}
              {isLoggedIn ? (
                <>
                  {/* My Bids */}
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => navigateTo('/myBids')}
                  >
                    <Ionicons name="list-circle" size={20} color="#d4ff3a" />
                    <Text style={styles.menuItemText}>My Bids</Text>
                  </TouchableOpacity>

                  {/* My Ads */}
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => navigateTo('/MyAds')}
                  >
                    <Ionicons name="newspaper" size={20} color="#d4ff3a" />
                    <Text style={styles.menuItemText}>My Ads</Text>
                  </TouchableOpacity>

                  {/* Chat */}
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => navigateTo('/chat')}
                  >
                    <Ionicons name="chatbubbles" size={20} color="#d4ff3a" />
                    <Text style={styles.menuItemText}>Chat</Text>
                  </TouchableOpacity>

                  {/* Post Ad */}
                  <TouchableOpacity
                    style={[styles.menuItem, styles.postAdItem]}
                    onPress={() => navigateTo('/MyAds')}
                  >
                    <Ionicons name="add-circle" size={20} color="#0a0a0f" />
                    <Text style={[styles.menuItemText, styles.postAdText]}>Post Ad</Text>
                  </TouchableOpacity>

                  {/* Divider */}
                  <View style={styles.menuDivider} />

                  {/* Profile */}
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => navigateTo('/profile')}
                  >
                    <Ionicons name="person" size={20} color="#d4ff3a" />
                    <Text style={styles.menuItemText}>My Profile</Text>
                  </TouchableOpacity>

                  {/* Logout */}
                  <TouchableOpacity
                    style={[styles.menuItem, styles.logoutItem]}
                    onPress={handleLogout}
                  >
                    <Ionicons name="log-out" size={20} color="#ff3355" />
                    <Text style={[styles.menuItemText, styles.logoutText]}>Logout</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  {/* Divider */}
                  <View style={styles.menuDivider} />

                  {/* Login */}
                  <TouchableOpacity
                    style={[styles.menuItem, styles.loginItem]}
                    onPress={() => navigateTo('/login')}
                  >
                    <Ionicons name="log-in" size={20} color="#0a0a0f" />
                    <Text style={[styles.menuItemText, styles.loginText]}>Login</Text>
                  </TouchableOpacity>

                  {/* Sign Up */}
                  <TouchableOpacity
                    style={[styles.menuItem, styles.signupItem]}
                    onPress={() => navigateTo('/signup')}
                  >
                    <Ionicons name="person-add" size={20} color="#0a0a0f" />
                    <Text style={[styles.menuItemText, styles.signupText]}>Sign Up</Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0a0a0f',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: StatusBar.currentHeight || 0,
  },
  logoContainer: {
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#d4ff3a',
    letterSpacing: 1,
  },
  menuButton: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(212, 255, 58, 0.08)',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
  },
  overlayTouchable: {
    flex: 1,
  },
  menuContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  menuContent: {
    backgroundColor: '#16171f',
    width: '75%',
    maxWidth: 320,
    height: '100%',
    paddingBottom: 20,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.16)',
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f4f4f7',
    letterSpacing: 0.5,
  },
  userInfo: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  userEmail: {
    color: '#c8c8d2',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '500',
  },
  menuItems: {
    flex: 1,
    paddingTop: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f4f4f7',
    letterSpacing: 0.2,
    flex: 1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 6,
    marginHorizontal: 12,
  },
  postAdItem: {
    backgroundColor: 'rgba(212, 255, 58, 0.12)',
    marginHorizontal: 8,
    borderRadius: 10,
    marginVertical: 4,
  },
  postAdText: {
    color: '#d4ff3a',
    fontWeight: '700',
  },
  loginItem: {
    backgroundColor: 'rgba(212, 255, 58, 0.12)',
    marginHorizontal: 8,
    borderRadius: 10,
    marginVertical: 4,
  },
  loginText: {
    color: '#d4ff3a',
    fontWeight: '700',
  },
  signupItem: {
    backgroundColor: 'rgba(212, 255, 58, 0.12)',
    marginHorizontal: 8,
    borderRadius: 10,
    marginVertical: 4,
  },
  signupText: {
    color: '#d4ff3a',
    fontWeight: '700',
  },
  logoutItem: {
    marginTop: 4,
  },
  logoutText: {
    color: '#ff8095',
  },
});
