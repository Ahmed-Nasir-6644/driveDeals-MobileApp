import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, Image, 
  TouchableOpacity, FlatList, ActivityIndicator, 
  Dimensions, Platform 
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import axios from 'axios';
import { LinearGradient } from 'expo-linear-gradient'; // npx expo install expo-linear-gradient
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

interface Ad {
  id: number;
  make: string;
  model: string;
  variant: string;
  images: string[];
  created_at: string;
  price: number;
}

export default function HomePage() {
  const [recentAds, setRecentAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Replace with your Vercel URL
  const BACKEND_URL = "https://drive-deals-backend.vercel.app";

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/ads/get/ads?limit=10&sort=recent`);
      setRecentAds(response.data);
      console.log('Ads fetched:', response.data);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error('Error fetching ads:', errorMsg);
      setError("Failed to load cars. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => 
    price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  const renderAdCard = ({ item }: { item: Ad }) => (
    <TouchableOpacity 
      style={styles.slideCard} 
      onPress={() => router.push(`/ad/${item.id}` as any)}
    >
      <View style={styles.cardImageWrapper}>
        <Image 
          source={{ uri: item.images?.[0] || 'https://via.placeholder.com/300' }} 
          style={styles.slideImage} 
        />
        <View style={styles.newBadge}>
          <Text style={styles.newBadgeText}>NEW</Text>
        </View>
      </View>
      <View style={styles.slideText}>
        <Text style={styles.carTitle}>{item.make} {item.model}</Text>
        <Text style={styles.carVariant}>{item.variant}</Text>
        <View style={styles.cardFooter}>
          <Text style={styles.price}>PKR {formatPrice(item.price)}</Text>
          <Ionicons name="chevron-forward" size={16} color="#d4ff3a" />
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* HERO SECTION */}
      <LinearGradient
        colors={['#1D3D47', '#0a0a0f']}
        style={styles.header}
      >
        <View style={styles.eyebrow}>
          <View style={styles.dot} />
          <Text style={styles.eyebrowText}>PAKISTAN'S #1 CAR MARKETPLACE</Text>
        </View>
        
        <Text style={styles.title}>
          Drive Your <Text style={styles.neonText}>Dream</Text>.{'\n'}
          Sell Your <Text style={styles.neonText}>Car</Text> with <Text style={styles.neonText}>Confidence</Text>.
        </Text>
        
        <Text style={styles.subtitle}>
          Thousands of verified used cars and direct chat with trusted sellers.
        </Text>

        <View style={styles.heroActions}>
          <TouchableOpacity style={styles.ctaButton} onPress={() => router.push('/BrowseCars')}>
            <Text style={styles.ctaButtonText}>Browse Cars →</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.ctaSecondary} onPress={() => router.push('/MyAds')}>
            <Text style={styles.ctaSecondaryText}>Sell Your Car</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* STATS */}
      <View style={styles.headerStats}>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>5,000+</Text>
          <Text style={styles.statLabel}>Cars Listed</Text>
        </View>
        <View style={[styles.stat, styles.statBorder]}>
          <Text style={styles.statNumber}>10K+</Text>
          <Text style={styles.statLabel}>Happy Users</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>24/7</Text>
          <Text style={styles.statLabel}>Support</Text>
        </View>
      </View>

      {/* RECENTLY ADDED */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recently Added</Text>
        <TouchableOpacity onPress={() => router.push('/BrowseCars')}>
          <Text style={styles.viewAll}>View All →</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#d4ff3a" style={{ marginVertical: 20 }} />
      ) : (
        <FlatList
          data={recentAds}
          renderItem={renderAdCard}
          keyExtractor={(item) => item.id.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sliderPadding}
        />
      )}

      {/* SERVICES GRID */}
      <View style={styles.featuresSection}>
        <Text style={styles.sectionTitle}>Explore Services</Text>
        
        <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/myBids')}>
          <Ionicons name="cash-outline" size={32} color="#ff6b2c" />
          <Text style={styles.serviceCardTitle}>My Bids</Text>
          <Text style={styles.serviceCardSub}>Track active negotiations.</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/AboutUs')}>
          <Ionicons name="information-circle-outline" size={32} color="#4f8bff" />
          <Text style={styles.serviceCardTitle}>About Us</Text>
          <Text style={styles.serviceCardSub}>Trusted marketplace info.</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0f' },
  header: { padding: 30, paddingTop: 60, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  eyebrow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: 'rgba(212,255,58,0.1)', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 20, 
    alignSelf: 'flex-start',
    marginBottom: 15
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#d4ff3a', marginRight: 8 },
  eyebrowText: { color: '#d4ff3a', fontSize: 10, fontWeight: '700' },
  title: { fontSize: 36, fontWeight: '900', color: '#fff', lineHeight: 40 },
  neonText: { color: '#d4ff3a' },
  subtitle: { color: '#ccc', marginTop: 15, fontSize: 14, lineHeight: 20 },
  heroActions: { flexDirection: 'row', marginTop: 25, gap: 10 },
  ctaButton: { backgroundColor: '#d4ff3a', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 25 },
  ctaButtonText: { fontWeight: '800', color: '#000' },
  ctaSecondary: { borderWidth: 1, borderColor: '#444', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 25 },
  ctaSecondaryText: { color: '#fff', fontWeight: '700' },
  headerStats: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: 30 },
  stat: { alignItems: 'center' },
  statBorder: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#222', paddingHorizontal: 20 },
  statNumber: { color: '#d4ff3a', fontSize: 24, fontWeight: '900' },
  statLabel: { color: '#666', fontSize: 10, textTransform: 'uppercase', marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 15 },
  sectionTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  viewAll: { color: '#d4ff3a', fontWeight: '600' },
  sliderPadding: { paddingLeft: 20, paddingBottom: 20 },
  slideCard: { width: 280, backgroundColor: '#16171f', borderRadius: 20, marginRight: 15, overflow: 'hidden', borderWidth: 1, borderColor: '#222' },
  cardImageWrapper: { height: 160, width: '100%' },
  slideImage: { width: '100%', height: '100%' },
  newBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: '#d4ff3a', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  newBadgeText: { fontSize: 10, fontWeight: '900' },
  slideText: { padding: 15 },
  carTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  carVariant: { color: '#888', fontSize: 12, marginTop: 4 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, borderTopWidth: 1, borderTopColor: '#222', paddingTop: 10 },
  price: { color: '#d4ff3a', fontSize: 18, fontWeight: '900' },
  featuresSection: { padding: 20, marginTop: 10 },
  serviceCard: { backgroundColor: '#16171f', padding: 20, borderRadius: 20, marginBottom: 15, borderWidth: 1, borderColor: '#222' },
  serviceCardTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 10 },
  serviceCardSub: { color: '#666', fontSize: 12, marginTop: 4 }
});