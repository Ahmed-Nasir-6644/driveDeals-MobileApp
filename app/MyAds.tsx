import { useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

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
  features: string[];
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

const FuelTypes = ['Petrol', 'Diesel', 'Hybrid', 'Electric'];
const BodyTypes = ['Sedan', 'SUV', 'Crossover', 'Hatchback', 'Van', 'Mini Van', 'Coupe', 'Car'];
const RegisteredIn = ['Lahore', 'Punjab', 'Sindh', 'Islamabad', 'KPK', 'Balochistan', 'Un-registered'];
const Transmission = ['Manual', 'Automatic'];
const FeatureOptions = [
  'ABS',
  'AM/FM Radio',
  'Air Bags',
  'Air Conditioning',
  'Alloy Wheels',
  'Immobilizer Key',
  'Keyless Entry',
  'Navigation System',
  'Power Locks',
  'Power Mirrors',
  'Power Steering',
  'Power Windows',
  'Climate Control',
  'Cruise Control',
  'Front Camera',
  'Speakers',
  'Steering Switches',
  'Sun Roof',
  'Moon Roof',
  'CoolBox',
];

export default function MyAdsPage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const router = useRouter();

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Ad | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [showPriceModal, setShowPriceModal] = useState(false);
  const [priceTarget, setPriceTarget] = useState<Ad | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const [priceLoading, setPriceLoading] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [createLoading, setCreateLoading] = useState(false);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const [newAd, setNewAd] = useState({
    make: '',
    model: '',
    variant: '',
    color: '',
    engine_capacity: 0,
    fuel_type: FuelTypes[0],
    transmission: Transmission[0],
    mileage: 0,
    body_type: BodyTypes[0],
    features: [] as string[],
    location: '',
    registered_in: RegisteredIn[0],
    model_year: new Date().getFullYear(),
    price: 0,
    description: '',
    files: [] as any[],
  });
  const [priceInput, setPriceInput] = useState('');

  // Fetch ads on mount
  useEffect(() => {
    if (!user.token) {
      setError('Not authenticated. Please login first.');
      setLoading(false);
      return;
    }

    const fetchAds = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${BACKEND_URL}/ads/get/adsByOwner`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user.token}`,
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch ads: ${response.status}`);
        }

        const data = await response.json();
        console.log('Ads fetched:', data);
        setAds(Array.isArray(data) ? data : []);
        setError('');
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to load ads';
        console.error('Error fetching ads:', errorMsg);
        setError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    fetchAds();
  }, [user.token]);

  const filteredAds = ads.filter((ad) => {
    const car = `${ad.make}${ad.model} ${ad.variant}`;
    return car.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const formatPrice = (price: number) =>
    price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // Delete ad
  const handleDeleteAd = async () => {
    if (!deleteTarget) return;

    try {
      setDeleteLoading(true);
      const response = await fetch(`${BACKEND_URL}/ads/delete/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Delete failed: ${response.status}`);
      }

      setAds((prev) => prev.filter((ad) => ad.id !== deleteTarget.id));
      setShowDeleteModal(false);
      setDeleteTarget(null);
      Alert.alert('Success', 'Ad deleted successfully');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to delete ad');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Update price
  const handleUpdatePrice = async () => {
    if (!priceTarget || !newPrice) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    try {
      setPriceLoading(true);
      const response = await fetch(`${BACKEND_URL}/ads/update-price/${priceTarget.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ price: parseFloat(newPrice) }),
      });

      if (!response.ok) {
        throw new Error(`Update failed: ${response.status}`);
      }

      const updatedAd = await response.json();
      setAds((prev) => prev.map((ad) => (ad.id === updatedAd.id ? updatedAd : ad)));
      setShowPriceModal(false);
      setPriceTarget(null);
      setNewPrice('');
      Alert.alert('Success', 'Price updated successfully');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to update price');
    } finally {
      setPriceLoading(false);
    }
  };

  // Select images for ad creation
  const handleSelectImages = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need access to your photos');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 7,
        aspect: [4, 3],
        quality: 0.45,
      });

      if (!result.canceled && result.assets.length > 0) {
        if (result.assets.length > 7) {
          Alert.alert('Error', 'Maximum 7 images allowed');
          return;
        }

        const compressedAssets = await Promise.all(
          result.assets.map(async (asset, index) => {
            const compressed = await ImageManipulator.manipulateAsync(
              asset.uri,
              [{ resize: { width: 1280 } }],
              {
                compress: 0.6,
                format: ImageManipulator.SaveFormat.JPEG,
              }
            );

            return {
              previewUri: compressed.uri,
              file: {
                uri: compressed.uri,
                type: 'image/jpeg',
                name: asset.fileName || `image-${Date.now()}-${index}.jpg`,
              },
            };
          })
        );

        const previews = compressedAssets.map((item) => item.previewUri);
        const files = compressedAssets.map((item) => item.file);

        setImagePreviews(previews);
        setNewAd((prev) => ({ ...prev, files }));
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to select images');
    }
  };

  // Submit ad creation
  // Helper function to get proper MIME type from file
  const getMimeType = (fileName: string, fileType: string): string => {
    if (fileType && fileType.startsWith('image/')) {
      return fileType;
    }
    
    const ext = fileName?.toLowerCase().split('.').pop() || '';
    const mimeTypes: { [key: string]: string } = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
    };
    
    return mimeTypes[ext] || 'image/jpeg';
  };

  const executeCreateAd = async (attempts = 0) => {
    if (
      !newAd.make ||
      !newAd.model ||
      !newAd.color ||
      !newAd.variant ||
      !newAd.engine_capacity ||
      !newAd.fuel_type ||
      !newAd.transmission ||
      !newAd.mileage ||
      !newAd.body_type ||
      !newAd.location ||
      !newAd.registered_in ||
      !newAd.price ||
      !newAd.description
    ) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (newAd.files.length === 0) {
      Alert.alert('Error', 'Please upload at least one image');
      return;
    }

    if (newAd.features.length === 0) {
      Alert.alert('Error', 'Please select at least one feature');
      return;
    }

    try {
      setCreateLoading(true);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);

      const formData = new FormData();
      formData.append('make', newAd.make);
      formData.append('model', newAd.model);
      formData.append('variant', newAd.variant);
      formData.append('color', newAd.color);
      formData.append('engine_capacity', String(newAd.engine_capacity));
      formData.append('fuel_type', newAd.fuel_type);
      formData.append('transmission', newAd.transmission);
      formData.append('mileage', String(newAd.mileage));
      formData.append('body_type', newAd.body_type);
      formData.append('features', JSON.stringify(newAd.features));
      formData.append('location', newAd.location);
      formData.append('registered_in', newAd.registered_in);
      formData.append('model_year', String(newAd.model_year));
      formData.append('price', String(newAd.price));
      formData.append('description', newAd.description);

      console.log('Starting ad creation with files:', newAd.files.length);

      newAd.files.forEach((file: any, idx: number) => {
        const mimeType = getMimeType(file.name, file.type);
        console.log(`File ${idx}:`, {
          name: file.name,
          originalType: file.type,
          correctedType: mimeType,
          uri: file.uri,
        });
        
        formData.append('files', {
          uri: file.uri,
          type: mimeType,
          name: file.name || `image-${idx}.jpg`,
        } as any);
      });

      console.log('Sending to:', `${BACKEND_URL}/ads/post-ad`);

      const headers: any = {};
      if (user?.token) headers.Authorization = `Bearer ${user.token}`;

      const response = await fetch(`${BACKEND_URL}/ads/post-ad`, {
        method: 'POST',
        body: formData,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      if (!response.ok) {
        const errorData = await response.text();
        console.log('Create ad non-OK response:', errorData);

        // Handle service unavailable with retries
        if (response.status === 503) {
          const maxAttempts = 2;
          if (attempts < maxAttempts) {
            const backoffMs = 2000 * (attempts + 1);
            console.warn(`Service unavailable, retrying in ${backoffMs}ms (attempt ${attempts + 1})`);
            await new Promise((res) => setTimeout(res, backoffMs));
            return executeCreateAd(attempts + 1);
          }

          Alert.alert('Service Unavailable', 'The ad service is temporarily unavailable. Please try again later.');
          return;
        }

        Alert.alert('Error', `Create ad failed: ${response.status}`);
        return;
      }

      const createdAd = await response.json();
      console.log('Ad created successfully:', createdAd);
      setAds((prev) => [...prev, createdAd]);
      setShowCreateModal(false);
      resetForm();
      Alert.alert('Success', 'Ad created successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create ad';

      if (errorMessage.includes('temporarily unavailable') || errorMessage.includes('SERVICE_UNAVAILABLE')) {
        Alert.alert(
          'Service Unavailable',
          'The ad service is temporarily unavailable right now. Please try again later.'
        );
        return;
      }

      if (err instanceof Error && err.name === 'AbortError') {
        Alert.alert('Error', 'Request timeout. Please check your internet connection and try again.');
        return;
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleCreateAd = () => {
    void executeCreateAd();
  };

  const resetForm = () => {
    setNewAd({
      make: '',
      model: '',
      variant: '',
      color: '',
      engine_capacity: 0,
      fuel_type: FuelTypes[0],
        transmission: Transmission[0],
      mileage: 0,
      body_type: BodyTypes[0],
      features: [],
      location: '',
      registered_in: RegisteredIn[0],
      model_year: new Date().getFullYear(),
      price: 0,
      description: '',
      files: [],
    });
    setPriceInput('');
    setImagePreviews([]);
    setCurrentStep(1);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#d4ff3a" />
          <Text style={styles.loadingText}>Loading your ads...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Ads</Text>
        <Text style={styles.headerSubtitle}>{ads.length} {ads.length === 1 ? 'ad' : 'ads'}</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#d4ff3a" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by make, model..."
          placeholderTextColor="#666"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Create Ad Button */}
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => setShowCreateModal(true)}
      >
        <Ionicons name="add-circle" size={20} color="#0a0a0f" />
        <Text style={styles.createButtonText}>Create Ad</Text>
      </TouchableOpacity>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#ff3355" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Ads List */}
      {filteredAds.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="car" size={64} color="#444" />
          <Text style={styles.emptyTitle}>No ads yet</Text>
          <Text style={styles.emptySubtitle}>Create your first ad to get started</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false}>
          {filteredAds.map((ad) => (
            <View key={ad.id} style={styles.card}>
              <TouchableOpacity onPress={() => router.push(`/ad/${ad.id}` as any)}>
                <Image source={{ uri: ad.images?.[0] || 'https://via.placeholder.com/300' }} style={styles.image} />
              </TouchableOpacity>

              <View style={styles.cardContent}>
                <Text style={styles.carTitle}>
                  {ad.make} {ad.model}
                </Text>
                <Text style={styles.variant}>{ad.variant}</Text>
                <Text style={styles.price}>PKR {formatPrice(ad.price)}</Text>

                <View style={styles.details}>
                  <Text style={styles.detailText}>📍 {ad.location}</Text>
                  <Text style={styles.detailText}>📅 {ad.model_year}</Text>
                  <Text style={styles.detailText}>⛽ {ad.mileage} km</Text>
                </View>

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => router.push(`/ad/${ad.id}` as any)}
                  >
                    <Text style={styles.actionBtnText}>View</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => {
                      setPriceTarget(ad);
                      setNewPrice(String(ad.price));
                      setShowPriceModal(true);
                    }}
                  >
                    <Text style={styles.actionBtnText}>Price</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.deleteBtn]}
                    onPress={() => {
                      setDeleteTarget(ad);
                      setShowDeleteModal(true);
                    }}
                  >
                    <Text style={styles.deleteText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Delete Modal */}
      <Modal visible={showDeleteModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Ad?</Text>
            <Text style={styles.modalText}>
              Are you sure you want to delete {deleteTarget?.make} {deleteTarget?.model}?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowDeleteModal(false)}
                disabled={deleteLoading}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.deleteConfirmBtn, deleteLoading && styles.disabledBtn]}
                onPress={handleDeleteAd}
                disabled={deleteLoading}
              >
                <Text style={styles.deleteConfirmText}>{deleteLoading ? 'Deleting...' : 'Delete'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Price Update Modal */}
      <Modal visible={showPriceModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Change Price</Text>
            <Text style={styles.modalSubtitle}>
              Current: PKR {priceTarget ? formatPrice(priceTarget.price) : 0}
            </Text>
            <TextInput
              style={styles.priceInput}
              placeholder="Enter new price"
              placeholderTextColor="#666"
              keyboardType="decimal-pad"
              value={newPrice}
              onChangeText={setNewPrice}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowPriceModal(false)}
                disabled={priceLoading}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, priceLoading && styles.disabledBtn]}
                onPress={handleUpdatePrice}
                disabled={priceLoading}
              >
                <Text style={styles.confirmText}>{priceLoading ? 'Updating...' : 'Update'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Ad Modal */}
      <Modal visible={showCreateModal} transparent animationType="slide">
        <View style={styles.createModalContainer}>
          <View style={styles.createModalHeader}>
            <View>
              <Text style={styles.createModalTitle}>Create Your Ad</Text>
              <View style={styles.stepsIndicator}>
                {[1, 2, 3, 4, 5].map((step) => (
                  <View
                    key={step}
                    style={[styles.step, currentStep >= step && styles.stepActive]}
                  >
                    <Text
                      style={[
                        styles.stepNumber,
                        currentStep >= step && styles.stepNumberActive,
                      ]}
                    >
                      {step}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(currentStep / 5) * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.stepLabel}>Step {currentStep} of 5</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setShowCreateModal(false);
                resetForm();
              }}
            >
              <Ionicons name="close" size={28} color="#d4ff3a" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.createModalContent}
            contentContainerStyle={styles.createModalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Step 1 */}
            {currentStep === 1 && (
              <>
                <View style={styles.sectionHeader}>
                  <Ionicons name="car" size={24} color="#d4ff3a" />
                  <Text style={styles.stepTitle}>Basic Information</Text>
                </View>
                <Text style={styles.sectionDescription}>Tell us about your vehicle</Text>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Car Make *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., Toyota, Honda"
                    placeholderTextColor="#555"
                    value={newAd.make}
                    onChangeText={(text) => setNewAd({ ...newAd, make: text })}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Model *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., Civic, Accord"
                    placeholderTextColor="#555"
                    value={newAd.model}
                    onChangeText={(text) => setNewAd({ ...newAd, model: text })}
                  />
                </View>

                <View style={styles.formRow}>
                  <View style={styles.formRowItem}>
                    <Text style={styles.formLabel}>Model Year</Text>
                    <TextInput
                      style={styles.input}
                      placeholder={String(new Date().getFullYear())}
                      placeholderTextColor="#555"
                      keyboardType="number-pad"
                      value={String(newAd.model_year)}
                      onChangeText={(text) =>
                        setNewAd({ ...newAd, model_year: parseInt(text) || 0 })
                      }
                    />
                  </View>
                  <View style={styles.formRowItem}>
                    <Text style={styles.formLabel}>Color *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., Black"
                      placeholderTextColor="#555"
                      value={newAd.color}
                      onChangeText={(text) => setNewAd({ ...newAd, color: text })}
                    />
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Variant</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., GT, Sport"
                    placeholderTextColor="#555"
                    value={newAd.variant}
                    onChangeText={(text) => setNewAd({ ...newAd, variant: text })}
                  />
                </View>
              </>
            )}

            {/* Step 2 */}
            {currentStep === 2 && (
              <>
                <View style={styles.sectionHeader}>
                  <Ionicons name="settings" size={24} color="#d4ff3a" />
                  <Text style={styles.stepTitle}>Specifications</Text>
                </View>
                <Text style={styles.sectionDescription}>Engine and transmission details</Text>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Engine Capacity (cc) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., 1800"
                    placeholderTextColor="#555"
                    keyboardType="number-pad"
                    value={String(newAd.engine_capacity)}
                    onChangeText={(text) =>
                      setNewAd({ ...newAd, engine_capacity: parseInt(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.selectContainer}>
                  <Text style={styles.selectLabel}>Fuel Type *</Text>
                  <ScrollView
                    horizontal
                    style={styles.selectOptions}
                    showsHorizontalScrollIndicator={false}
                  >
                    {FuelTypes.map((fuel) => (
                      <TouchableOpacity
                        key={fuel}
                        style={[
                          styles.selectOption,
                          newAd.fuel_type === fuel && styles.selectOptionActive,
                        ]}
                        onPress={() => setNewAd({ ...newAd, fuel_type: fuel })}
                      >
                        <Text
                          style={[
                            styles.selectOptionText,
                            newAd.fuel_type === fuel && styles.selectOptionTextActive,
                          ]}
                        >
                          {fuel}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.selectContainer}>
                  <Text style={styles.selectLabel}>Transmission *</Text>
                  <ScrollView
                    horizontal
                    style={styles.selectOptions}
                    showsHorizontalScrollIndicator={false}
                  >
                    {Transmission.map((tr) => (
                      <TouchableOpacity
                        key={tr}
                        style={[
                          styles.selectOption,
                          newAd.transmission === tr && styles.selectOptionActive,
                        ]}
                        onPress={() => setNewAd({ ...newAd, transmission: tr })}
                      >
                        <Text
                          style={[
                            styles.selectOptionText,
                            newAd.transmission === tr && styles.selectOptionTextActive,
                          ]}
                        >
                          {tr}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Mileage (km)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., 50000"
                    placeholderTextColor="#555"
                    keyboardType="number-pad"
                    value={String(newAd.mileage)}
                    onChangeText={(text) =>
                      setNewAd({ ...newAd, mileage: parseInt(text) || 0 })
                    }
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Body Type</Text>
                  <ScrollView
                    horizontal
                    style={styles.selectOptions}
                    showsHorizontalScrollIndicator={false}
                  >
                    {BodyTypes.map((bt) => (
                      <TouchableOpacity
                        key={bt}
                        style={[
                          styles.selectOption,
                          newAd.body_type === bt && styles.selectOptionActive,
                        ]}
                        onPress={() => setNewAd({ ...newAd, body_type: bt })}
                      >
                        <Text
                          style={[
                            styles.selectOptionText,
                            newAd.body_type === bt && styles.selectOptionTextActive,
                          ]}
                        >
                          {bt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </>
            )}

            {/* Step 3 */}
            {currentStep === 3 && (
              <>
                <View style={styles.sectionHeader}>
                  <Ionicons name="location" size={24} color="#d4ff3a" />
                  <Text style={styles.stepTitle}>Location & Price</Text>
                </View>
                <Text style={styles.sectionDescription}>
                  Where is your car and what's your asking price?
                </Text>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Location *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., Lahore"
                    placeholderTextColor="#555"
                    value={newAd.location}
                    onChangeText={(text) => setNewAd({ ...newAd, location: text })}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Registered In</Text>
                  <ScrollView
                    horizontal
                    style={styles.selectOptions}
                    showsHorizontalScrollIndicator={false}
                  >
                    {RegisteredIn.slice(0, 4).map((ri) => (
                      <TouchableOpacity
                        key={ri}
                        style={[
                          styles.selectOption,
                          newAd.registered_in === ri && styles.selectOptionActive,
                        ]}
                        onPress={() => setNewAd({ ...newAd, registered_in: ri })}
                      >
                        <Text
                          style={[
                            styles.selectOptionText,
                            newAd.registered_in === ri && styles.selectOptionTextActive,
                          ]}
                        >
                          {ri}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Price (PKR Lacs) *</Text>
                  <View style={styles.priceInputWrapper}>
                    <Text style={styles.pricePrefix}>₨</Text>
                    <TextInput
                      style={styles.priceInputField}
                      placeholder="e.g., 25.50"
                      placeholderTextColor="#555"
                      keyboardType="decimal-pad"
                      value={priceInput}
                      onChangeText={(text) => {
                        // normalize comma to dot and remove invalid characters except one dot
                        let normalized = text.replace(/,/g, '.');
                        // keep only digits and dots
                        normalized = normalized.replace(/[^0-9.]/g, '');
                        // collapse multiple dots to single
                        const parts = normalized.split('.');
                        if (parts.length > 2) {
                          normalized = parts[0] + '.' + parts.slice(1).join('');
                        }
                        setPriceInput(normalized);
                        const parsed = parseFloat(normalized);
                        setNewAd({ ...newAd, price: isNaN(parsed) ? 0 : parsed });
                      }}
                    />
                    <Text style={styles.priceSuffix}>Lac</Text>
                  </View>
                </View>

                {newAd.price > 0 && (
                  <View style={styles.priceDisplay}>
                    <Text style={styles.priceDisplayText}>
                      ₨ {(newAd.price * 100000).toLocaleString()}
                    </Text>
                  </View>
                )}
              </>
            )}

            {/* Step 4 */}
            {currentStep === 4 && (
              <>
                <View style={styles.sectionHeader}>
                  <Ionicons name="images" size={24} color="#d4ff3a" />
                  <Text style={styles.stepTitle}>Images & Features</Text>
                </View>
                <Text style={styles.sectionDescription}>
                  Upload photos and select features
                </Text>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Car Images (min 1, max 7) *</Text>
                  <TouchableOpacity style={styles.uploadBtn} onPress={handleSelectImages}>
                    <Text style={styles.uploadIcon}>📸</Text>
                    <Text style={styles.uploadBtnText}>Click to upload</Text>
                    <Text style={styles.uploadBtnSubtext}>JPG, PNG up to 5MB each</Text>
                  </TouchableOpacity>
                </View>

                {imagePreviews.length > 0 && (
                  <View style={styles.previewContainer}>
                    <Text style={styles.previewLabel}>
                      Selected Images ({imagePreviews.length})
                    </Text>
                    <View style={styles.imageGrid}>
                      {imagePreviews.map((preview, idx) => (
                        <Image
                          key={idx}
                          source={{ uri: preview }}
                          style={styles.preview}
                        />
                      ))}
                    </View>
                  </View>
                )}

                <View style={styles.featureLabelContainer}>
                  <View style={styles.featureLabelText}>
                    <Ionicons name="sparkles" size={18} color="#d4ff3a" />
                    <Text style={styles.formLabel}>Select Features</Text>
                  </View>
                  <View style={styles.featureCount}>
                    <Text style={{ color: '#d4ff3a', fontWeight: '700' }}>
                      {newAd.features.length}
                    </Text>
                  </View>
                </View>

                <View style={styles.featureGrid}>
                  {FeatureOptions.map((feature) => (
                    <TouchableOpacity
                      key={feature}
                      style={[
                        styles.featureBadge,
                        newAd.features.includes(feature) && styles.featureBadgeActive,
                      ]}
                      onPress={() => {
                        setNewAd((prev) => ({
                          ...prev,
                          features: prev.features.includes(feature)
                            ? prev.features.filter((f) => f !== feature)
                            : [...prev.features, feature],
                        }));
                      }}
                    >
                      <Text
                        style={[
                          styles.featureBadgeText,
                          newAd.features.includes(feature) &&
                            styles.featureBadgeTextActive,
                        ]}
                      >
                        {feature}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Step 5 */}
            {currentStep === 5 && (
              <>
                <View style={styles.sectionHeader}>
                  <Ionicons name="checkmark-circle" size={24} color="#d4ff3a" />
                  <Text style={styles.stepTitle}>Description & Review</Text>
                </View>
                <Text style={styles.sectionDescription}>
                  Tell buyers more about your vehicle
                </Text>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Description *</Text>
                  <TextInput
                    style={[styles.input, styles.textarea]}
                    placeholder="Describe the condition, maintenance history, special features..."
                    placeholderTextColor="#555"
                    value={newAd.description}
                    onChangeText={(text) => setNewAd({ ...newAd, description: text })}
                    multiline
                    numberOfLines={8}
                    maxLength={1000}
                  />
                  <Text style={styles.charCount}>
                    {newAd.description.length}/1000
                  </Text>
                </View>

                {/* Summary Card */}
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryCardTitle}>📋 AD SUMMARY</Text>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryItemLabel}>Vehicle</Text>
                    <Text style={styles.summaryItemValue}>
                      {newAd.make} {newAd.model}
                    </Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryItemLabel}>Price</Text>
                    <Text style={styles.summaryItemValue}>
                      PKR {newAd.price} Lac
                    </Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryItemLabel}>Location</Text>
                    <Text style={styles.summaryItemValue}>{newAd.location}</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryItemLabel}>Images</Text>
                    <Text style={styles.summaryItemValue}>{newAd.files.length}</Text>
                  </View>
                  <View style={[styles.summaryItem, { borderBottomWidth: 0 }]}>
                    <Text style={styles.summaryItemLabel}>Features</Text>
                    <Text style={styles.summaryItemValue}>
                      {newAd.features.length}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </ScrollView>

          {/* Navigation Buttons */}
          <View style={styles.createModalFooter}>
            <TouchableOpacity
              style={currentStep === 1 ? styles.navBtnDisabled : styles.navBtn}
              onPress={() => setCurrentStep(currentStep - 1)}
              disabled={currentStep === 1}
            >
              <Text style={styles.navBtnText}>← Back</Text>
            </TouchableOpacity>

            {currentStep < 5 ? (
              <TouchableOpacity style={styles.navBtn} onPress={() => setCurrentStep(currentStep + 1)}>
                <Text style={styles.navBtnText}>Next →</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.submitBtn, createLoading && styles.disabledBtn]}
                onPress={() => handleCreateAd()}
                disabled={createLoading}
              >
                <Ionicons
                  name="rocket"
                  size={16}
                  color="#0a0a0f"
                  style={{ display: createLoading ? 'none' : 'flex' }}
                />
                <Text style={styles.submitBtnText}>
                  {createLoading ? 'Creating...' : 'Create Ad'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16171f',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#222',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    color: '#fff',
    fontSize: 14,
  },
  createButton: {
    backgroundColor: '#d4ff3a',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0a0a0f',
    textAlign: 'center',
    paddingRight: 2,
  },
  errorContainer: {
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 51, 85, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 51, 85, 0.3)',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: '#ff3355',
    fontSize: 14,
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#ccc',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  card: {
    backgroundColor: '#16171f',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  image: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  cardContent: {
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
    fontSize: 16,
    fontWeight: '900',
    color: '#d4ff3a',
    marginTop: 8,
  },
  details: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#222',
  },
  detailText: {
    fontSize: 12,
    color: '#ccc',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#d4ff3a',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0a0a0f',
    textAlign: 'center',
    paddingRight: 2,
  },
  deleteBtn: {
    backgroundColor: 'rgba(255, 51, 85, 0.2)',
    borderWidth: 1,
    borderColor: '#ff3355',
  },
  deleteText: {
    color: '#ff3355',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    paddingRight: 2,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#16171f',
    borderRadius: 20,
    padding: 24,
    width: '85%',
    borderWidth: 1,
    borderColor: '#222',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#d4ff3a',
    marginBottom: 16,
  },
  modalText: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ccc',
  },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#ff3355',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteConfirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#d4ff3a',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0f',
  },
  priceInput: {
    backgroundColor: '#0a0a0f',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    marginBottom: 20,
    fontSize: 16,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  // Create modal styles
  createModalContainer: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  createModalHeader: {
    backgroundColor: '#1D3D47',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 24,
  },
  createModalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 12,
  },
  // Progress indicator
  progressContainer: {
    marginBottom: 16,
  },
  stepsIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0a0a0f',
    borderWidth: 2,
    borderColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepActive: {
    backgroundColor: '#d4ff3a',
    borderColor: '#d4ff3a',
  },
  stepNumber: {
    fontSize: 16,
    fontWeight: '900',
    color: '#888',
  },
  stepNumberActive: {
    color: '#0a0a0f',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#222',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#d4ff3a',
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#888',
    textAlign: 'center',
  },
  createModalContent: {
    flex: 1,
    padding: 16,
  },
  createModalScrollContent: {
    paddingBottom: 120,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  sectionIcon: {
    width: 28,
    height: 28,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  sectionDescription: {
    fontSize: 13,
    color: '#888',
    marginBottom: 16,
    fontWeight: '500',
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#d4ff3a',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#16171f',
    borderWidth: 2,
    borderColor: '#222',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  textarea: {
    height: 120,
    textAlignVertical: 'top',
    paddingVertical: 14,
  },
  charCount: {
    fontSize: 12,
    color: '#666',
    marginTop: 6,
    fontWeight: '600',
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
  },
  formRowItem: {
    flex: 1,
  },
  selectContainer: {
    marginBottom: 16,
  },
  selectLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#d4ff3a',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  selectOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  selectOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#16171f',
    borderWidth: 2,
    borderColor: '#222',
    borderRadius: 8,
  },
  selectOptionActive: {
    backgroundColor: '#d4ff3a',
    borderColor: '#d4ff3a',
  },
  selectOptionText: {
    fontSize: 11,
    color: '#888',
    fontWeight: '700',
  },
  selectOptionTextActive: {
    color: '#0a0a0f',
  },
  uploadBtn: {
    backgroundColor: '#16171f',
    borderWidth: 2,
    borderColor: '#d4ff3a',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  uploadIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  uploadBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#d4ff3a',
    marginTop: 8,
  },
  uploadBtnSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    fontWeight: '500',
  },
  previewContainer: {
    marginBottom: 20,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#888',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  preview: {
    width: '48%',
    height: 120,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#222',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  featureLabelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureLabelText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureIcon: {
    width: 18,
    height: 18,
  },
  featureCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#d4ff3a',
    backgroundColor: 'rgba(212, 255, 58, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  featureBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#16171f',
    borderWidth: 2,
    borderColor: '#222',
    borderRadius: 10,
    width: '48%',
  },
  featureBadgeActive: {
    backgroundColor: '#d4ff3a',
    borderColor: '#d4ff3a',
  },
  featureBadgeText: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    fontWeight: '700',
  },
  featureBadgeTextActive: {
    color: '#0a0a0f',
  },
  summaryCard: {
    backgroundColor: '#1D3D47',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2d5a6a',
    marginTop: 16,
  },
  summaryCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#d4ff3a',
    marginBottom: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 255, 58, 0.1)',
  },
  summaryItemLabel: {
    fontSize: 13,
    color: '#888',
    fontWeight: '600',
  },
  summaryItemValue: {
    fontSize: 13,
    color: '#d4ff3a',
    fontWeight: '700',
  },
  createModalFooter: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  navBtn: {
    flex: 1,
    paddingVertical: 13,
    backgroundColor: '#16171f',
    borderWidth: 2,
    borderColor: '#d4ff3a',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBtnDisabled: {
    flex: 1,
    paddingVertical: 13,
    backgroundColor: '#16171f',
    borderWidth: 2,
    borderColor: '#333',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.5,
  },
  navBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#d4ff3a',
  },
  navBtnTextDisabled: {
    color: '#666',
  },
  submitBtn: {
    flex: 1,
    paddingVertical: 13,
    backgroundColor: '#d4ff3a',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0a0a0f',
  },
  spinner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#0a0a0f',
    borderTopColor: 'transparent',
  },
  priceInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16171f',
    borderWidth: 2,
    borderColor: '#222',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  pricePrefix: {
    fontSize: 13,
    fontWeight: '700',
    color: '#d4ff3a',
    marginRight: 4,
  },
  priceInputField: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  priceSuffix: {
    fontSize: 12,
    fontWeight: '700',
    color: '#888',
    marginLeft: 4,
  },
  priceDisplay: {
    backgroundColor: 'rgba(212, 255, 58, 0.1)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 255, 58, 0.2)',
  },
  priceDisplayText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#d4ff3a',
    textAlign: 'center',
  },
});
