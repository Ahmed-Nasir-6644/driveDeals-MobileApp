import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const BACKEND_URL = 'https://drive-deals-backend.vercel.app';

interface DashboardStats {
  totalUsers: number;
  totalListings: number;
}

export default function AdminPanel() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalListings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'listings'>('dashboard');
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);

  // Load dashboard data
  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch listings (public endpoint used in BrowseCars)
      try {
        const res = await axios.get(`${BACKEND_URL}/ads/get/ads`);
        const adsData = Array.isArray(res.data) ? res.data : [];
        setListings(adsData);
        setStats((s) => ({ ...s, totalListings: adsData.length }));
      } catch (err) {
        console.log('Failed to fetch listings for admin panel:', err);
      }

      // Fetch users - try common endpoints
      const userEndpoints = [
        `${BACKEND_URL}/users`,
        `${BACKEND_URL}/users/get-all`,
        `${BACKEND_URL}/users/getAll`,
        `${BACKEND_URL}/users/all`,
      ];

      let usersData: any[] = [];
      for (const ep of userEndpoints) {
        try {
          const res = await axios.get(ep, {
            headers: user?.token ? { Authorization: `Bearer ${user.token}` } : undefined,
          });
          if (res && Array.isArray(res.data)) {
            usersData = res.data;
            break;
          }
        } catch (err) {
          // continue to next
        }
      }

      if (usersData.length > 0) {
        setUsers(usersData);
        setStats((s) => ({ ...s, totalUsers: usersData.length }));
      } else {
        console.log('No users endpoint responded with list data');
      }

    } catch (error) {
      console.log('Error loading dashboard:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', onPress: () => {} },
      {
        text: 'Logout',
        onPress: async () => {
          try {
            await logout();
            router.replace('/login' as any);
          } catch (error) {
            Alert.alert('Error', 'Failed to logout');
          }
        },
      },
    ]);
  };

  const confirmAndDeleteUser = (userId: number) => {
    Alert.alert('Delete User', 'Are you sure you want to delete this user?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteUser(userId),
      },
    ]);
  };

  const deleteUser = async (userId: number) => {
    try {
      const res = await axios.delete(`${BACKEND_URL}/users/${userId}`, {
        headers: user?.token ? { Authorization: `Bearer ${user.token}` } : undefined,
      });
      if (res.status === 200 || res.status === 204) {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        setStats((s) => ({ ...s, totalUsers: Math.max(0, s.totalUsers - 1) }));
        Alert.alert('Success', 'User deleted');
      } else {
        Alert.alert('Error', 'Failed to delete user');
      }
    } catch (err) {
      console.error('deleteUser error', err);
      Alert.alert('Error', 'Failed to delete user');
    }
  };

  const confirmAndDeleteListing = (listingId: number) => {
    Alert.alert('Delete Listing', 'Are you sure you want to delete this listing?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteListing(listingId) },
    ]);
  };

  const deleteListing = async (listingId: number) => {
    try {
      const res = await axios.delete(`${BACKEND_URL}/ads/admin/delete/${listingId}`);
      if (res.status === 200 || res.status === 204) {
        setListings((prev) => prev.filter((l) => l.id !== listingId));
        setStats((s) => ({ ...s, totalListings: Math.max(0, s.totalListings - 1) }));
        Alert.alert('Success', 'Listing deleted');
      } else {
        Alert.alert('Error', 'Failed to delete listing');
      }
    } catch (err) {
      console.error('deleteListing error', err);
      Alert.alert('Error', 'Failed to delete listing');
    }
  };

  const openListingAd = (listingId: number) => {
    router.push(`/ad/${listingId}` as any);
  };

  const renderDashboard = () => (
    <ScrollView
      contentContainerStyle={styles.dashboardContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#d4ff3a" />}
    >
      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Ionicons name="people" size={24} color="#d4ff3a" />
          </View>
          <Text style={styles.statValue}>{stats.totalUsers}</Text>
          <Text style={styles.statLabel}>Total Users</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Ionicons name="car" size={24} color="#00d4ff" />
          </View>
          <Text style={styles.statValue}>{stats.totalListings}</Text>
          <Text style={styles.statLabel}>Listings</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity style={styles.actionButton} onPress={() => setActiveTab('users')}>
            <Ionicons name="person-add" size={24} color="#d4ff3a" />
            <Text style={styles.actionButtonText}>Manage Users</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={() => setActiveTab('listings')}>
            <Ionicons name="list" size={24} color="#00d4ff" />
            <Text style={styles.actionButtonText}>Listings</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  const renderUsers = () => (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Users ({stats.totalUsers})</Text>
      {users.length === 0 ? (
        <Text style={styles.comingSoonText}>No users found or endpoint unavailable.</Text>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => String(item.id || item._id || item.email)}
          renderItem={({ item }) => (
            <View style={styles.pendingItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pendingItemTitle}>{item.first_name || item.name || item.email}</Text>
                <Text style={styles.pendingItemDesc}>{item.email || `ID: ${item.id || item._id}`}</Text>
              </View>
              <TouchableOpacity onPress={() => confirmAndDeleteUser(item.id || item._id)}>
                <Ionicons name="trash" size={20} color="#ff6b6b" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );

  const renderListings = () => (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Listings ({stats.totalListings})</Text>
      {listings.length === 0 ? (
        <Text style={styles.comingSoonText}>No listings found.</Text>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => String(item.id || item._id)}
          renderItem={({ item }) => (
            <View style={styles.pendingItem}>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                activeOpacity={0.85}
                onPress={() => openListingAd(Number(item.id || item._id))}
              >
                <Image
                  source={{ uri: item.images?.[0] || 'https://via.placeholder.com/80' }}
                  style={{ width: 80, height: 60, borderRadius: 8, marginRight: 12 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pendingItemTitle}>{`${item.make || ''} ${item.model || ''}`.trim() || 'Untitled'}</Text>
                  <Text style={styles.pendingItemDesc}>PKR {item.price ? item.price.toLocaleString() : '—'}</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmAndDeleteListing(Number(item.id || item._id))}>
                <Ionicons name="trash" size={20} color="#ff6b6b" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#d4ff3a" />
          <Text style={styles.loadingText}>Loading Admin Panel...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Admin Panel</Text>
          <Text style={styles.headerSubtitle}>Welcome, Admin</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out" size={24} color="#ff6b6b" />
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabNav}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'dashboard' && styles.activeTab]}
          onPress={() => setActiveTab('dashboard')}
        >
          <Text
            style={[styles.tabText, activeTab === 'dashboard' && styles.activeTabText]}
          >
            Dashboard
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'users' && styles.activeTab]}
          onPress={() => setActiveTab('users')}
        >
          <Text
            style={[styles.tabText, activeTab === 'users' && styles.activeTabText]}
          >
            Users
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'listings' && styles.activeTab]}
          onPress={() => setActiveTab('listings')}
        >
          <Text
            style={[styles.tabText, activeTab === 'listings' && styles.activeTabText]}
          >
            Listings
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'users' && renderUsers()}
      {activeTab === 'listings' && renderListings()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#d4ff3a',
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'rgba(22, 23, 31, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#d4ff3a',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6b6c7a',
    marginTop: 2,
  },
  logoutButton: {
    padding: 8,
  },
  tabNav: {
    flexDirection: 'row',
    backgroundColor: 'rgba(22, 23, 31, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#d4ff3a',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b6c7a',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  activeTabText: {
    color: '#d4ff3a',
  },
  dashboardContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    width: '48%',
    backgroundColor: 'rgba(22, 23, 31, 0.95)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#f4f4f7',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#6b6c7a',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f4f4f7',
    letterSpacing: -0.5,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    backgroundColor: 'rgba(22, 23, 31, 0.95)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#f4f4f7',
    marginTop: 8,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pendingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(22, 23, 31, 0.95)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pendingItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f4f4f7',
    marginBottom: 2,
  },
  pendingItemDesc: {
    fontSize: 11,
    color: '#a1a1b0',
    marginBottom: 4,
  },
  tabContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  comingSoonText: {
    fontSize: 16,
    color: '#6b6c7a',
    textAlign: 'center',
  },
});
