import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    PanResponder,
    SafeAreaView,
    ScrollView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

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
  features: string | string[];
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

interface Bid {
  user: string;
  amount: number;
  time: string;
}

export default function AdDetailPage() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [ad, setAd] = useState<Ad | null>(null);
  const [features, setFeatures] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [bids, setBids] = useState<Bid[]>([]);
  const [newBid, setNewBid] = useState('');
  const [timeLeft, setTimeLeft] = useState('');
  const [auctionEnded, setAuctionEnded] = useState(false);
  const [placingBid, setPlacingBid] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [userId, setUserId] = useState<number | null>(null);
  const panResponder = useRef<any>(null);
  const swipeThreshold = 50;
  const currentUserId = userId ?? (user.userId ? Number(user.userId) : null);
  const isOwner = Boolean(ad?.owner?.id && currentUserId && currentUserId === ad.owner.id);

  const BACKEND_URL = 'https://drive-deals-backend.vercel.app';

  // Setup swipe gestures
  useEffect(() => {
    panResponder.current = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderRelease: (evt, gestureState) => {
        const { dx } = gestureState;
        if (!ad?.images) return;

        if (dx > swipeThreshold) {
          // Swiped right - show previous image
          setImageIndex((prev) => (prev === 0 ? ad.images.length - 1 : prev - 1));
        } else if (dx < -swipeThreshold) {
          // Swiped left - show next image
          setImageIndex((prev) => (prev === ad.images.length - 1 ? 0 : prev + 1));
        }
      },
    });
  }, [ad?.images]);

  useEffect(() => {
    fetchAd();
  }, [id]);

  const fetchAd = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/ads/get/adById/${id}`);
      const data = response.data;

      // Parse features
      let parsedFeatures: string[] = [];
      if (typeof data.features === 'string') {
        try {
          parsedFeatures = JSON.parse(data.features);
        } catch {
          parsedFeatures = data.features
            .replace('[', '')
            .replace(']', '')
            .replaceAll('"', '')
            .split(',')
            .map((f: string) => f.trim());
        }
      } else if (Array.isArray(data.features)) {
        parsedFeatures = data.features;
      }

      setAd(data);
      setFeatures(parsedFeatures);
      fetchBids();
    } catch (err) {
      console.error('Error fetching ad:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBids = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/bids/get/byAd/${id}`);
      setBids(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Error fetching bids:', err);
    }
  };

  // Fetch logged-in user ID
  useEffect(() => {
    const fetchUserId = async () => {
      try {
        // If user ID is already in auth context, use it
        if (user.userId) {
          setUserId(Number(user.userId));
          return;
        }

        // Otherwise, fetch from backend
        if (!user.token || !user.email) {
          return;
        }

        const res = await fetch(`${BACKEND_URL}/users/get-by-email?email=${user.email}`, {
          headers: { Authorization: `Bearer ${user.token}` },
        });
        const userData = await res.json();
        if (userData.id) {
          setUserId(userData.id);
        }
      } catch (err) {
        console.error('Error fetching user ID:', err);
      }
    };

    if (user.token) {
      fetchUserId();
    }
  }, [user.token, user.email, user.userId]);

  useEffect(() => {
    if (!ad) return;

    let end = new Date(ad.created_at);
    end.setHours(end.getHours() + 24);

    function updateTimer() {
      const diff = end.getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('Auction Ended');
        setAuctionEnded(true);
        return;
      }
      setAuctionEnded(false);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft(
        `${days}d ${String(hours).padStart(2, '0')}h:${String(minutes).padStart(2, '0')}m:${String(seconds).padStart(2, '0')}s`
      );
    }

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [ad]);

  const highestBid = bids.length > 0 ? Math.max(...bids.map((b) => b.amount)) : ad?.price ?? 0;
  const minBid = Math.max(highestBid, ad?.price ?? 0) + 0.1;

  const handlePlaceBid = async () => {
    if (!newBid || auctionEnded || isOwner) {
      if (isOwner) {
        Alert.alert('Bidding Not Allowed', 'Owners cannot place bids on their own ads.');
      }
      return;
    }

    if (!user.token) {
      Alert.alert('Not Logged In', 'Please log in again before placing a bid.');
      return;
    }

    const bidAmount = parseFloat(newBid);
    if (isNaN(bidAmount) || bidAmount < minBid) {
      alert(`Minimum bid is ${minBid}`);
      return;
    }

    setPlacingBid(true);
    try {
      await axios.post(
        `${BACKEND_URL}/bids/create`,
        {
          adId: Number(id),
          amount: bidAmount,
          token: user.token,
        },
        {
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        }
      );

      setNewBid('');
      fetchBids();
    } catch (err) {
      console.error('Error placing bid:', err);
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || err.response?.data?.error || 'Failed to place bid'
        : 'Failed to place bid';
      alert(message);
    } finally {
      setPlacingBid(false);
    }
  };

  const shareAd = async () => {
    try {
      await Share.share({
        message: `Check out this ${ad?.make} ${ad?.model} on Drive Deals! Price: PKR ${ad?.price} lacs`,
        title: `${ad?.make} ${ad?.model}`,
      });
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const handleChatWithSeller = () => {
    if (!userId) {
      Alert.alert('Not Logged In', 'Please log in to chat with the seller.');
      return;
    }

    if (!ad?.owner?.id) {
      Alert.alert('Error', 'Seller information not available.');
      return;
    }

    if (userId === ad.owner.id) {
      Alert.alert('Cannot Chat', 'You cannot chat with yourself.');
      return;
    }

    // Generate chatId: min_id-max_id to ensure consistency
    const buyerId = userId;
    const sellerId = ad.owner.id;
    const chatId = `${Math.min(buyerId, sellerId)}-${Math.max(buyerId, sellerId)}`;

    router.push({ pathname: '/chat/[chatId]', params: { chatId } });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#d4ff3a" />
        <Text style={styles.loadingText}>Loading ad...</Text>
      </View>
    );
  }

  if (!ad) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Ad not found</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0f" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>
            {ad.make} {ad.model}
          </Text>
          <Text style={styles.variant}>{ad.variant}</Text>
          <View style={styles.priceTag}>
            <Text style={styles.price}>PKR {ad.price} lacs</Text>
          </View>
        </View>

        {/* Image Slider */}
        {ad.images && ad.images.length > 0 && (
          <View
            style={styles.imageSection}
            {...(panResponder.current ? panResponder.current.panHandlers : {})}
          >
            <Image
              source={{ uri: ad.images[imageIndex] }}
              style={styles.mainImage}
              onError={() => console.log('Image failed to load')}
            />
            <View style={styles.imageIndicator}>
              <Text style={styles.imageCounter}>
                {imageIndex + 1} / {ad.images.length}
              </Text>
            </View>
            {ad.images.length > 1 && (
              <>
                {/* Swipe hint arrows */}
                <View style={styles.swipeHint}>
                  {imageIndex > 0 && (
                    <TouchableOpacity
                      style={styles.swipeArrowLeft}
                      onPress={() => setImageIndex((prev) => prev - 1)}
                    >
                      <Ionicons name="chevron-back" size={32} color="#d4ff3a" />
                    </TouchableOpacity>
                  )}
                  {imageIndex < ad.images.length - 1 && (
                    <TouchableOpacity
                      style={styles.swipeArrowRight}
                      onPress={() => setImageIndex((prev) => prev + 1)}
                    >
                      <Ionicons name="chevron-forward" size={32} color="#d4ff3a" />
                    </TouchableOpacity>
                  )}
                </View>
                <View style={styles.imageThumbnails}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {ad.images.map((img, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => setImageIndex(idx)}
                        style={[styles.thumbnail, imageIndex === idx && styles.activeThumbnail]}
                      >
                        <Image source={{ uri: img }} style={styles.thumbnailImage} />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </>
            )}
          </View>
        )}

        {/* Bidding Section */}
        <View style={styles.bidSection}>
          <View style={styles.bidHeader}>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Live Auction</Text>
            </View>
            <Text style={styles.timer}>{timeLeft}</Text>
          </View>

          {/* Top Bids */}
          <View style={styles.topBidsContainer}>
            <Text style={styles.topBidsTitle}>Top Bids</Text>
            {bids.length === 0 ? (
              <Text style={styles.noBids}>No bids yet</Text>
            ) : (
              bids
                .slice()
                .sort((a, b) => b.amount - a.amount)
                .slice(0, 3)
                .map((bid, idx) => (
                  <View key={idx} style={styles.bidRow}>
                    <View style={styles.bidRank}>
                      <Text style={styles.rankNumber}>#{idx + 1}</Text>
                    </View>
                    <View style={styles.bidInfo}>
                      <Text style={styles.bidUser}>{bid.user}</Text>
                      <Text style={styles.bidTime}>{new Date(bid.time).toLocaleString()}</Text>
                    </View>
                    <Text style={styles.bidAmount}>PKR {bid.amount}L</Text>
                  </View>
                ))
            )}
          </View>

          {/* Place Bid */}
          {!auctionEnded ? (
            isOwner ? (
              <View style={styles.placeBidContainer}>
                <Text style={styles.placeBidTitle}>Bidding Unavailable</Text>
                <Text style={styles.ownerBidNotice}>
                  You posted this ad, so you cannot place bids on it.
                </Text>
              </View>
            ) : (
              <View style={styles.placeBidContainer}>
                <Text style={styles.placeBidTitle}>Place a New Bid</Text>
                <Text style={styles.minBidText}>Minimum bid: PKR {minBid.toFixed(1)} lacs</Text>
                <TextInput
                  placeholder="Enter your bid"
                  placeholderTextColor="#666"
                  value={newBid}
                  onChangeText={setNewBid}
                  keyboardType="decimal-pad"
                  style={styles.bidInput}
                />
                <TouchableOpacity
                  style={[styles.placeBidButton, placingBid && styles.placeBidButtonDisabled]}
                  onPress={handlePlaceBid}
                  disabled={placingBid}
                >
                  <Text style={styles.placeBidButtonText}>
                    {placingBid ? 'Placing Bid...' : 'Place Bid'}
                  </Text>
                </TouchableOpacity>
              </View>
            )
          ) : (
            <View style={styles.auctionEndedContainer}>
              <Text style={styles.auctionEndedText}>🎉 Auction Ended 🎉</Text>
              <Text style={styles.winningBid}>Highest Bid: PKR {highestBid} lacs</Text>
            </View>
          )}
        </View>

        {/* Car Details */}
        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>Car Details</Text>
          <DetailRow label="Mileage" value={`${ad.mileage} km`} />
          <DetailRow label="Model Year" value={ad.model_year.toString()} />
          <DetailRow label="Transmission" value={ad.transmission} />
          <DetailRow label="Fuel Type" value={ad.fuel_type} />
          <DetailRow label="Color" value={ad.color} />
          <DetailRow label="Location" value={ad.location} />
          <DetailRow label="Registered In" value={ad.registered_in} />
          <DetailRow label="Body Type" value={ad.body_type} />
        </View>

        {/* Features */}
        {features.length > 0 && (
          <View style={styles.featuresSection}>
            <Text style={styles.sectionTitle}>Features</Text>
            <View style={styles.featuresList}>
              {features.map((feature, idx) => (
                <View key={idx} style={styles.featureTag}>
                  <Ionicons name="checkmark-circle" size={16} color="#d4ff3a" />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Description */}
        <View style={styles.descriptionSection}>
          <Text style={styles.sectionTitle}>Seller Comments</Text>
          <Text style={styles.descriptionText}>{ad.description}</Text>
        </View>

        {/* Owner Info */}
        <View style={styles.ownerSection}>
          <Text style={styles.sectionTitle}>Posted By</Text>
          <View style={styles.ownerCard}>
            <Ionicons name="person-circle" size={48} color="#d4ff3a" />
            <View style={styles.ownerInfo}>
              <Text style={styles.ownerName}>
                {ad.owner?.first_name} {ad.owner?.last_name}
              </Text>
              <Text style={styles.ownerDate}>
                Posted on {new Date(ad.created_at).toDateString()}
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.shareButton} onPress={shareAd}>
            <Ionicons name="share-social" size={20} color="#0a0a0f" />
            <Text style={styles.shareButtonText}>Share This Ad</Text>
          </TouchableOpacity>
          {userId && ad?.owner?.id && userId !== ad.owner.id && (
            <TouchableOpacity style={styles.chatButton} onPress={handleChatWithSeller}>
              <Ionicons name="chatbubble" size={20} color="#0a0a0f" />
              <Text style={styles.chatButtonText}>Chat with Seller</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0f',
  },
  loadingText: {
    color: '#d4ff3a',
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
  },
  variant: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  priceTag: {
    marginTop: 12,
    backgroundColor: '#d4ff3a',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  price: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0a0a0f',
  },
  imageSection: {
    backgroundColor: '#16171f',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    paddingBottom: 12,
  },
  mainImage: {
    width: '100%',
    height: 300,
    backgroundColor: '#1e1f2a',
  },
  imageIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  imageCounter: {
    color: '#d4ff3a',
    fontWeight: '700',
    fontSize: 12,
  },
  swipeHint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  swipeArrowLeft: {
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
  },
  swipeArrowRight: {
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
  },
  imageThumbnails: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  thumbnail: {
    width: 70,
    height: 70,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activeThumbnail: {
    borderColor: '#d4ff3a',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  bidSection: {
    backgroundColor: '#16171f',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    marginVertical: 16,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
  },
  bidHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ff6b6b',
  },
  liveText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  timer: {
    color: '#d4ff3a',
    fontWeight: '700',
    fontSize: 14,
    backgroundColor: 'rgba(212,255,58,0.1)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  topBidsContainer: {
    marginBottom: 16,
  },
  topBidsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 12,
  },
  noBids: {
    color: '#888',
    fontSize: 13,
    fontStyle: 'italic',
  },
  bidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: '#0a0a0f',
    borderRadius: 8,
    marginBottom: 8,
  },
  bidRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#d4ff3a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rankNumber: {
    color: '#0a0a0f',
    fontWeight: '800',
    fontSize: 12,
  },
  bidInfo: {
    flex: 1,
  },
  bidUser: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  bidTime: {
    color: '#888',
    fontSize: 11,
    marginTop: 2,
  },
  bidAmount: {
    color: '#d4ff3a',
    fontWeight: '800',
    fontSize: 14,
  },
  placeBidContainer: {
    backgroundColor: '#0a0a0f',
    padding: 12,
    borderRadius: 8,
  },
  placeBidTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  ownerBidNotice: {
    color: '#aaa',
    fontSize: 12,
    lineHeight: 18,
  },
  minBidText: {
    color: '#888',
    fontSize: 12,
    marginBottom: 12,
  },
  bidInput: {
    backgroundColor: '#1e1f2a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    marginBottom: 12,
    fontSize: 14,
  },
  placeBidButton: {
    backgroundColor: '#d4ff3a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  placeBidButtonDisabled: {
    opacity: 0.6,
  },
  placeBidButtonText: {
    color: '#0a0a0f',
    fontWeight: '800',
    fontSize: 14,
  },
  auctionEndedContainer: {
    backgroundColor: '#0a0a0f',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  auctionEndedText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#d4ff3a',
    marginBottom: 8,
  },
  winningBid: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4ade80',
  },
  detailsSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#16171f',
    marginHorizontal: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  detailLabel: {
    color: '#d4ff3a',
    fontWeight: '600',
    fontSize: 13,
  },
  detailValue: {
    color: '#aaa',
    fontSize: 13,
  },
  featuresSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#16171f',
    marginHorizontal: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  featuresList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a0a0f',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  featureText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  descriptionSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#16171f',
    marginHorizontal: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  descriptionText: {
    color: '#aaa',
    fontSize: 14,
    lineHeight: 20,
  },
  ownerSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#16171f',
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  ownerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  ownerInfo: {
    marginLeft: 12,
    flex: 1,
  },
  ownerName: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  ownerDate: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d4ff3a',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  shareButtonText: {
    color: '#0a0a0f',
    fontWeight: '800',
    fontSize: 14,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D3D47',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 12,
    borderWidth: 2,
    borderColor: '#d4ff3a',
  },
  chatButtonText: {
    color: '#d4ff3a',
    fontWeight: '800',
    fontSize: 14,
  },
});
