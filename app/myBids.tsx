import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

const BACKEND_URL = 'https://drive-deals-backend.vercel.app';
const { width } = Dimensions.get('window');

interface Ad {
  id: number;
  make: string;
  model: string;
  variant: string;
  color: string;
  engine_capacity: number;
  fuel_type: string;
  transmission: string;
  mileage: number;
  body_type: string;
  features: string;
  images: string[];
  location: string;
  registered_in: string;
  model_year: number;
  description: string;
  price: number;
  created_at: string;
  updated_at: string;
  owner: {
    id: number;
    first_name: string;
    last_name: string;
  };
}

export default function MyBidsPage() {
  const [bids, setBids] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user.token) {
      setError('Not authenticated. Please login first.');
      setLoading(false);
      return;
    }

    const fetchBids = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${BACKEND_URL}/bids/getMyBids`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch bids: ${response.status}`);
        }

        const data = await response.json();
        console.log('Bids fetched:', data);
        setBids(Array.isArray(data) ? data : []);
        setError('');
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to load bids';
        console.error('Error fetching bids:', errorMsg);
        setError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    fetchBids();
  }, [user.token]);

  const formatPrice = (price: number) =>
    price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#d4ff3a" />
          <Text style={styles.loadingText}>Loading your bids...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bids</Text>
        <Text style={styles.headerSubtitle}>
          {bids.length} {bids.length === 1 ? 'bid' : 'bids'}
        </Text>
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#ff3355" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Bids List */}
      {bids.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="hammer" size={64} color="#444" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>No bids yet</Text>
          <Text style={styles.emptySubtitle}>
            Start bidding on cars to see them here
          </Text>
          <TouchableOpacity
            style={styles.browseCarsBtn}
            onPress={() => router.push('/BrowseCars' as any)}
          >
            <Text style={styles.browseCarsText}>Browse Cars</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        >
          {bids.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.card}
              onPress={() => router.push(`/ad/${item.id}` as any)}
              activeOpacity={0.8}
            >
              <View style={styles.cardImageWrapper}>
                <Image
                  source={{ uri: item.images?.[0] || 'https://via.placeholder.com/300' }}
                  style={styles.image}
                  progressiveRenderingEnabled={true}
                />
                <View style={styles.badge}>
                  <Ionicons name="hammer" size={14} color="#0a0a0f" />
                  <Text style={styles.badgeText}>BID</Text>
                </View>
              </View>

              <View style={styles.info}>
                <Text style={styles.carTitle}>
                  {item.make} {item.model}
                </Text>
                <Text style={styles.variant}>{item.variant}</Text>

                <Text style={styles.price}>PKR {formatPrice(item.price)}</Text>

                <View style={styles.details}>
                  <View style={styles.detailItem}>
                    <Ionicons name="calendar" size={14} color="#d4ff3a" />
                    <Text style={styles.detailText}>{item.model_year}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Ionicons name="speedometer" size={14} color="#d4ff3a" />
                    <Text style={styles.detailText}>{item.mileage} km</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Ionicons name="color-palette" size={14} color="#d4ff3a" />
                    <Text style={styles.detailText}>{item.color}</Text>
                  </View>
                </View>

                <View style={styles.locationRow}>
                  <Ionicons name="location" size={14} color="#d4ff3a" />
                  <Text style={styles.location}>
                    {item.location}, {item.registered_in}
                  </Text>
                </View>

                <Text style={styles.description} numberOfLines={2}>
                  {item.description}
                </Text>

                <TouchableOpacity
                  style={styles.viewButton}
                  onPress={() => router.push(`/ad/${item.id}` as any)}
                >
                  <Text style={styles.viewButtonText}>View Details</Text>
                  <Ionicons name="arrow-forward" size={16} color="#0a0a0f" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  header: {
    backgroundColor: '#1D3D47',
    paddingHorizontal: 20,
    paddingVertical: 24,
    paddingTop: 32,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#d4ff3a',
    marginTop: 6,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ccc',
    fontWeight: '500',
  },
  errorContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 51, 85, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 51, 85, 0.3)',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorText: {
    color: '#ff3355',
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
    textAlign: 'center',
    marginBottom: 24,
  },
  browseCarsBtn: {
    backgroundColor: '#d4ff3a',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  browseCarsText: {
    color: '#0a0a0f',
    fontSize: 16,
    fontWeight: '700',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  card: {
    backgroundColor: '#16171f',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardImageWrapper: {
    height: 200,
    width: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#d4ff3a',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0a0a0f',
  },
  info: {
    padding: 16,
  },
  carTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  variant: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  price: {
    fontSize: 18,
    fontWeight: '900',
    color: '#d4ff3a',
    marginTop: 8,
  },
  details: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#222',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#ccc',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 8,
  },
  location: {
    fontSize: 12,
    color: '#ccc',
    flex: 1,
  },
  description: {
    fontSize: 12,
    color: '#888',
    marginVertical: 8,
    lineHeight: 16,
  },
  viewButton: {
    backgroundColor: '#d4ff3a',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0f',
  },
});
