import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Modal,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';

const PAKISTAN_CITIES = [
  'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Multan', 'Faisalabad',
  'Hyderabad', 'Peshawar', 'Quetta', 'Mirpur', 'Sargodha', 'Sialkot',
  'Gujranwala', 'Sukkur', 'Larkana', 'Dera Ismail Khan', 'Mingora', 'Mardan',
  'Jhang', 'Bahawalpur', 'Okara', 'Sahiwal', 'Kasur', 'Wazirabad', 'Sheikhupura',
  'Attock', 'Mianwali', 'Khushab', 'Bhakkar', 'Chakwal', 'Jhelum', 'Azad Kashmir',
];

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

export default function BrowseCars() {
  const router = useRouter();
  const [ads, setAds] = useState<Ad[]>([]);
  const [search, setSearch] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Applied filters
  const [appliedMakeFilter, setAppliedMakeFilter] = useState('');
  const [appliedModelFilter, setAppliedModelFilter] = useState('');
  const [appliedLocationFilter, setAppliedLocationFilter] = useState('');
  const [appliedFuelFilter, setAppliedFuelFilter] = useState('');
  const [appliedTransmissionFilter, setAppliedTransmissionFilter] = useState('');
  const [appliedBodyTypeFilter, setAppliedBodyTypeFilter] = useState('');
  const [appliedYearMin, setAppliedYearMin] = useState<number | ''>('');
  const [appliedYearMax, setAppliedYearMax] = useState<number | ''>('');
  const [appliedPriceMin, setAppliedPriceMin] = useState<number | ''>('');
  const [appliedPriceMax, setAppliedPriceMax] = useState<number | ''>('');

  // Temporary filters for modal
  const [tempMakeFilter, setTempMakeFilter] = useState('');
  const [tempModelFilter, setTempModelFilter] = useState('');
  const [tempLocationFilter, setTempLocationFilter] = useState('');
  const [tempFuelFilter, setTempFuelFilter] = useState('');
  const [tempTransmissionFilter, setTempTransmissionFilter] = useState('');
  const [tempBodyTypeFilter, setTempBodyTypeFilter] = useState('');
  const [tempYearMin, setTempYearMin] = useState<number | ''>('');
  const [tempYearMax, setTempYearMax] = useState<number | ''>('');
  const [tempPriceMin, setTempPriceMin] = useState<number | ''>('');
  const [tempPriceMax, setTempPriceMax] = useState<number | ''>('');

  const BACKEND_URL = 'https://drive-deals-backend.vercel.app';

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/ads/get/ads`);
      setAds(response.data);
    } catch (err) {
      console.error('Error fetching ads:', err);
    } finally {
      setLoading(false);
    }
  };

  // Build filter options
  const {
    makes,
    modelsByMake,
    fuels,
    transmissions,
    bodyTypes,
    years,
    priceRange,
  } = useMemo(() => {
    const makesSet = new Set<string>();
    const modelsMap = new Map<string, Set<string>>();
    const fuelsSet = new Set<string>();
    const transSet = new Set<string>();
    const bodySet = new Set<string>();
    const yearsSet = new Set<number>();
    let minPrice = Infinity;
    let maxPrice = -Infinity;

    ads.forEach((ad) => {
      if (ad.make) {
        const normalizedMake = ad.make.trim();
        makesSet.add(normalizedMake);
        if (!modelsMap.has(normalizedMake)) modelsMap.set(normalizedMake, new Set());
        if (ad.model) {
          modelsMap.get(normalizedMake)!.add(ad.model.trim());
        }
      }
      if (ad.fuel_type) fuelsSet.add(ad.fuel_type.trim());
      if (ad.transmission) transSet.add(ad.transmission.trim());
      if (ad.body_type) bodySet.add(ad.body_type.trim());
      if (ad.model_year) yearsSet.add(ad.model_year);
      if (typeof ad.price === 'number') {
        minPrice = Math.min(minPrice, ad.price);
        maxPrice = Math.max(maxPrice, ad.price);
      }
    });

    const modelsByMakeObj: Record<string, string[]> = {};
    modelsMap.forEach((set, mk) => {
      modelsByMakeObj[mk] = Array.from(set).sort();
    });

    return {
      makes: Array.from(makesSet).sort(),
      modelsByMake: modelsByMakeObj,
      fuels: Array.from(fuelsSet).sort(),
      transmissions: Array.from(transSet).sort(),
      bodyTypes: Array.from(bodySet).sort(),
      years: Array.from(yearsSet).sort((a, b) => b - a),
      priceRange: minPrice === Infinity ? { min: 0, max: 0 } : { min: minPrice, max: maxPrice },
    };
  }, [ads]);

  // Filtering logic
  const filteredAds = ads.filter((ad) => {
    const car = `${ad.make} ${ad.model} ${ad.variant}`.toLowerCase();
    const searchTerm = search.trim().toLowerCase();
    if (searchTerm && !car.includes(searchTerm)) {
      return false;
    }

    if (appliedMakeFilter && ad.make.trim() !== appliedMakeFilter) return false;
    if (appliedModelFilter && ad.model.trim() !== appliedModelFilter) return false;
    if (appliedLocationFilter && !ad.location.trim().toLowerCase().includes(appliedLocationFilter.toLowerCase())) return false;
    if (appliedFuelFilter && ad.fuel_type.trim() !== appliedFuelFilter) return false;
    if (appliedTransmissionFilter && ad.transmission.trim() !== appliedTransmissionFilter) return false;
    if (appliedBodyTypeFilter && ad.body_type.trim() !== appliedBodyTypeFilter) return false;
    if (appliedYearMin !== '' && ad.model_year < Number(appliedYearMin)) return false;
    if (appliedYearMax !== '' && ad.model_year > Number(appliedYearMax)) return false;
    if (appliedPriceMin !== '' && ad.price < Number(appliedPriceMin)) return false;
    if (appliedPriceMax !== '' && ad.price > Number(appliedPriceMax)) return false;

    return true;
  });

  const resetFilters = () => {
    setAppliedMakeFilter('');
    setAppliedModelFilter('');
    setAppliedLocationFilter('');
    setAppliedFuelFilter('');
    setAppliedTransmissionFilter('');
    setAppliedBodyTypeFilter('');
    setAppliedYearMin('');
    setAppliedYearMax('');
    setAppliedPriceMin('');
    setAppliedPriceMax('');
    setTempMakeFilter('');
    setTempModelFilter('');
    setTempLocationFilter('');
    setTempFuelFilter('');
    setTempTransmissionFilter('');
    setTempBodyTypeFilter('');
    setTempYearMin('');
    setTempYearMax('');
    setTempPriceMin('');
    setTempPriceMax('');
    setSearch('');
  };

  const openFilterModal = () => {
    setTempMakeFilter(appliedMakeFilter);
    setTempModelFilter(appliedModelFilter);
    setTempLocationFilter(appliedLocationFilter);
    setTempFuelFilter(appliedFuelFilter);
    setTempTransmissionFilter(appliedTransmissionFilter);
    setTempBodyTypeFilter(appliedBodyTypeFilter);
    setTempYearMin(appliedYearMin);
    setTempYearMax(appliedYearMax);
    setTempPriceMin(appliedPriceMin);
    setTempPriceMax(appliedPriceMax);
    setShowFilterModal(true);
  };

  const applyFilters = () => {
    setAppliedMakeFilter(tempMakeFilter);
    setAppliedModelFilter(tempModelFilter);
    setAppliedLocationFilter(tempLocationFilter);
    setAppliedFuelFilter(tempFuelFilter);
    setAppliedTransmissionFilter(tempTransmissionFilter);
    setAppliedBodyTypeFilter(tempBodyTypeFilter);
    setAppliedYearMin(tempYearMin);
    setAppliedYearMax(tempYearMax);
    setAppliedPriceMin(tempPriceMin);
    setAppliedPriceMax(tempPriceMax);
    setShowFilterModal(false);
  };

  const formatPrice = (price: number) =>
    price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const renderAdCard = ({ item }: { item: Ad }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/ad/${item.id}` as any)}
      activeOpacity={0.9}
    >
      <Image
        source={{ uri: item.images?.[0] || 'https://via.placeholder.com/300' }}
        style={styles.cardImage}
      />
      <View style={styles.cardInfo}>
        <Text style={styles.carTitle}>
          {item.make} {item.model}
        </Text>
        <Text style={styles.carVariant}>{item.variant}</Text>
        <Text style={styles.details}>
          {item.model_year} • {item.mileage} km
        </Text>
        <Text style={styles.location}>📍 {item.location}</Text>
        <Text style={styles.price}>PKR {formatPrice(item.price)}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#d4ff3a" />
        <Text style={styles.loadingText}>Loading cars...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Browse Cars</Text>
        <TextInput
          placeholder="Search cars or location..."
          placeholderTextColor="#888"
          value={search}
          onChangeText={setSearch}
          style={styles.searchBar}
        />
      </View>

      {/* Filter Button */}
      <TouchableOpacity style={styles.filterButton} onPress={openFilterModal}>
        <Ionicons name="filter" size={18} color="#0a0a0f" />
        <Text style={styles.filterButtonText}>Filters</Text>
      </TouchableOpacity>

      {/* Ads List */}
      {filteredAds.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>No cars found</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAds}
          renderItem={renderAdCard}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          scrollEnabled
        />
      )}

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        animationType="slide"
        transparent={false}
        statusBarTranslucent
      >
        <SafeAreaView style={styles.modalContainer}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Cars</Text>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Modal Content */}
          <ScrollView style={styles.modalContent}>
            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>Make</Text>
              <Picker
                selectedValue={tempMakeFilter}
                onValueChange={(value) => {
                  setTempMakeFilter(value);
                  setTempModelFilter('');
                }}
                style={styles.picker}
                itemStyle={styles.pickerItem}
              >
                <Picker.Item label="All" value="" />
                {makes.map((m) => (
                  <Picker.Item key={m} label={m} value={m} />
                ))}
              </Picker>
            </View>

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>Model</Text>
              <Picker
                selectedValue={tempModelFilter}
                onValueChange={setTempModelFilter}
                enabled={!!tempMakeFilter}
                style={styles.picker}
                itemStyle={styles.pickerItem}
              >
                <Picker.Item label="All" value="" />
                {tempMakeFilter &&
                  (modelsByMake[tempMakeFilter] || []).map((m) => (
                    <Picker.Item key={m} label={m} value={m} />
                  ))}
              </Picker>
            </View>

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>Location</Text>
              <Picker
                selectedValue={tempLocationFilter}
                onValueChange={setTempLocationFilter}
                style={styles.picker}
                itemStyle={styles.pickerItem}
              >
                <Picker.Item label="All" value="" />
                {PAKISTAN_CITIES.map((l) => (
                  <Picker.Item key={l} label={l} value={l} />
                ))}
              </Picker>
            </View>

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>Fuel Type</Text>
              <Picker
                selectedValue={tempFuelFilter}
                onValueChange={setTempFuelFilter}
                style={styles.picker}
                itemStyle={styles.pickerItem}
              >
                <Picker.Item label="All" value="" />
                {fuels.map((f) => (
                  <Picker.Item key={f} label={f} value={f} />
                ))}
              </Picker>
            </View>

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>Transmission</Text>
              <Picker
                selectedValue={tempTransmissionFilter}
                onValueChange={setTempTransmissionFilter}
                style={styles.picker}
                itemStyle={styles.pickerItem}
              >
                <Picker.Item label="All" value="" />
                {transmissions.map((t) => (
                  <Picker.Item key={t} label={t} value={t} />
                ))}
              </Picker>
            </View>

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>Body Type</Text>
              <Picker
                selectedValue={tempBodyTypeFilter}
                onValueChange={setTempBodyTypeFilter}
                style={styles.picker}
                itemStyle={styles.pickerItem}
              >
                <Picker.Item label="All" value="" />
                {bodyTypes.map((b) => (
                  <Picker.Item key={b} label={b} value={b} />
                ))}
              </Picker>
            </View>

            <View style={styles.filterRow}>
              <View style={[styles.filterGroup, { flex: 1 }]}>
                <Text style={styles.filterLabel}>Year Min</Text>
                <TextInput
                  placeholder={`${years[years.length - 1] ?? ''}`}
                  placeholderTextColor="#666"
                  value={tempYearMin.toString()}
                  onChangeText={(v) => setTempYearMin(v === '' ? '' : Number(v))}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
              <View style={[styles.filterGroup, { flex: 1 }]}>
                <Text style={styles.filterLabel}>Year Max</Text>
                <TextInput
                  placeholder={`${years[0] ?? ''}`}
                  placeholderTextColor="#666"
                  value={tempYearMax.toString()}
                  onChangeText={(v) => setTempYearMax(v === '' ? '' : Number(v))}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.filterRow}>
              <View style={[styles.filterGroup, { flex: 1 }]}>
                <Text style={styles.filterLabel}>Price Min</Text>
                <TextInput
                  placeholder={`${priceRange.min ?? ''}`}
                  placeholderTextColor="#666"
                  value={tempPriceMin.toString()}
                  onChangeText={(v) => setTempPriceMin(v === '' ? '' : Number(v))}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
              <View style={[styles.filterGroup, { flex: 1 }]}>
                <Text style={styles.filterLabel}>Price Max</Text>
                <TextInput
                  placeholder={`${priceRange.max ?? ''}`}
                  placeholderTextColor="#666"
                  value={tempPriceMax.toString()}
                  onChangeText={(v) => setTempPriceMax(v === '' ? '' : Number(v))}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
            </View>
          </ScrollView>

          {/* Modal Footer */}
          <View style={styles.modalFooter}>
            <TouchableOpacity style={styles.resetButton} onPress={resetFilters}>
              <Text style={styles.resetButtonText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyButton} onPress={applyFilters}>
              <Text style={styles.applyButtonText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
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
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#16171f',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 12,
  },
  searchBar: {
    backgroundColor: '#1e1f2a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d4ff3a',
    marginHorizontal: 20,
    marginVertical: 12,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  filterButtonText: {
    color: '#0a0a0f',
    fontWeight: '800',
    fontSize: 16,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  card: {
    backgroundColor: '#16171f',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#222',
    overflow: 'hidden',
    marginBottom: 8,
  },
  cardImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#1e1f2a',
  },
  cardInfo: {
    padding: 16,
  },
  carTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  carVariant: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  details: {
    fontSize: 13,
    color: '#aaa',
    marginBottom: 8,
    fontWeight: '600',
  },
  location: {
    fontSize: 12,
    color: '#888',
    marginBottom: 10,
  },
  price: {
    fontSize: 20,
    fontWeight: '900',
    color: '#d4ff3a',
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    fontWeight: '600',
  },
  loadingText: {
    color: '#d4ff3a',
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#1a2d4f',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  filterGroup: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  picker: {
    backgroundColor: '#16171f',
    color: '#fff',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
  },
  pickerItem: {
    color: '#fff',
    backgroundColor: '#16171f',
  },
  input: {
    backgroundColor: '#16171f',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#222',
    backgroundColor: '#16171f',
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#d4ff3a',
    borderRadius: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#0a0a0f',
    fontWeight: '800',
  },
});
