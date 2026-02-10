import { checkInToSpot } from '@/src/services/location/checkin';
import { getCurrentLocation } from '@/src/services/location/permissions';
import { haversineDistance } from '@/src/services/location/validation';
import { useLocationStore } from '@/src/stores/locationStore';
import { useStudySpotStore } from '@/src/stores/studySpotStore';
import type { StudySpot } from '@/src/types';
import { GEOFENCE_RADIUS } from '@/src/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import MapView, { Circle, Marker, PROVIDER_DEFAULT, type Region } from 'react-native-maps';
import {
  Button,
  Chip,
  FAB,
  Icon,
  IconButton,
  Surface,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';

const CATEGORIES: { value: StudySpot['category']; label: string; icon: string }[] = [
  { value: 'cafe', label: '카페', icon: 'coffee' },
  { value: 'library', label: '도서관', icon: 'book-open-variant' },
  { value: 'coworking', label: '코워킹', icon: 'desktop-classic' },
  { value: 'other', label: '기타', icon: 'map-marker' },
];

const MARKER_COLORS: Record<StudySpot['category'], string> = {
  cafe: '#D2691E',
  library: '#4169E1',
  coworking: '#2E8B57',
  other: '#8B008B',
};

export default function MapScreen() {
  const theme = useTheme();
  const mapRef = useRef<MapView>(null);
  const { mySpots, addSpot, removeSpot } = useStudySpotStore();
  const { checkedInSpot, currentLocation } = useLocationStore();

  // Map state
  const [region, setRegion] = useState<Region | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Registration modal state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [newSpotCoord, setNewSpotCoord] = useState<{ latitude: number; longitude: number } | null>(null);
  const [newSpotName, setNewSpotName] = useState('');
  const [newSpotCategory, setNewSpotCategory] = useState<StudySpot['category']>('cafe');
  const [newSpotAddress, setNewSpotAddress] = useState('');

  // Selected spot for detail view
  const [selectedSpot, setSelectedSpot] = useState<StudySpot | null>(null);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [distanceToSelected, setDistanceToSelected] = useState<number | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  }[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Center map on current location on mount
  useEffect(() => {
    goToCurrentLocation();
  }, []);

  // Search location using Nominatim (OpenStreetMap) — excellent Korean support
  const handleSearch = useCallback(async (query: string) => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setIsSearching(true);
    setShowSearchResults(true);

    try {
      const params = new URLSearchParams({
        q: trimmed,
        format: 'json',
        addressdetails: '1',
        limit: '5',
        countrycodes: 'kr',
        'accept-language': 'ko',
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params}`,
        { headers: { 'User-Agent': 'StudyProof/1.0' } }
      );

      if (!response.ok) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }

      const data: {
        display_name: string;
        lat: string;
        lon: string;
        name?: string;
        address?: {
          city?: string;
          county?: string;
          district?: string;
          road?: string;
          suburb?: string;
          neighbourhood?: string;
          state?: string;
        };
      }[] = await response.json();

      const results = data.map((item) => {
        const addr = item.address;
        const addressParts = [
          addr?.state,
          addr?.city || addr?.county,
          addr?.district || addr?.suburb,
          addr?.road || addr?.neighbourhood,
        ].filter(Boolean);

        return {
          name: item.name || trimmed,
          address: addressParts.join(' ') || item.display_name.split(',').slice(0, 3).join(', '),
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon),
        };
      });

      setSearchResults(results);
    } catch (err) {
      console.error('[Map] Search error:', err);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search on text change
  const handleSearchQueryChange = useCallback((text: string) => {
    setSearchQuery(text);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => handleSearch(text), 500);
  }, [handleSearch]);

  // Select a search result → navigate map + open register modal
  const handleSelectSearchResult = useCallback((result: typeof searchResults[0]) => {
    Keyboard.dismiss();
    setShowSearchResults(false);

    const targetRegion: Region = {
      latitude: result.latitude,
      longitude: result.longitude,
      latitudeDelta: 0.005,
      longitudeDelta: 0.005,
    };
    setRegion(targetRegion);
    mapRef.current?.animateToRegion(targetRegion, 800);

    // Pre-fill registration modal
    setNewSpotCoord({ latitude: result.latitude, longitude: result.longitude });
    setNewSpotName(result.name);
    setNewSpotAddress(result.address);

    // Auto-detect category from name
    const lower = result.name.toLowerCase();
    if (lower.includes('도서관') || lower.includes('library')) {
      setNewSpotCategory('library');
    } else if (lower.includes('카페') || lower.includes('cafe') || lower.includes('스타벅스') || lower.includes('투썸')) {
      setNewSpotCategory('cafe');
    } else if (lower.includes('코워킹') || lower.includes('위워크') || lower.includes('wework')) {
      setNewSpotCategory('coworking');
    } else {
      setNewSpotCategory('other');
    }

    // Open register modal after a short delay for map animation
    setTimeout(() => setShowRegisterModal(true), 900);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults([]);
    setShowSearchResults(false);
    Keyboard.dismiss();
  }, []);

  const goToCurrentLocation = useCallback(async () => {
    setIsLocating(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        const newRegion: Region = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        };
        setRegion(newRegion);
        mapRef.current?.animateToRegion(newRegion, 500);
      }
    } catch (err) {
      console.error('[Map] goToCurrentLocation error:', err);
    } finally {
      setIsLocating(false);
    }
  }, []);

  // Long press to register a new spot
  const handleMapLongPress = useCallback((e: any) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setNewSpotCoord({ latitude, longitude });
    setNewSpotName('');
    setNewSpotCategory('cafe');
    setNewSpotAddress('');
    setSelectedSpot(null);
    setShowRegisterModal(true);
  }, []);

  // Save new spot
  const handleSaveSpot = useCallback(() => {
    if (!newSpotCoord) return;
    if (!newSpotName.trim()) {
      Alert.alert('입력 오류', '장소 이름을 입력해주세요.');
      return;
    }

    const spot: StudySpot = {
      id: `spot_${Date.now()}`,
      name: newSpotName.trim(),
      category: newSpotCategory,
      latitude: newSpotCoord.latitude,
      longitude: newSpotCoord.longitude,
      radius: GEOFENCE_RADIUS,
      address: newSpotAddress.trim() || '주소 미입력',
      isActive: true,
    };

    addSpot(spot);
    setShowRegisterModal(false);
    Alert.alert('등록 완료', `"${spot.name}"이(가) 학습 장소로 등록되었습니다.`);
  }, [newSpotCoord, newSpotName, newSpotCategory, newSpotAddress, addSpot]);

  // Marker press → show spot detail
  const handleMarkerPress = useCallback(async (spot: StudySpot) => {
    setSelectedSpot(spot);

    // Calculate distance from current location
    try {
      const location = await getCurrentLocation();
      if (location) {
        const dist = haversineDistance(
          location.coords.latitude,
          location.coords.longitude,
          spot.latitude,
          spot.longitude
        );
        setDistanceToSelected(Math.round(dist));
      }
    } catch {
      setDistanceToSelected(null);
    }
  }, []);

  // Check in to selected spot
  const handleCheckIn = useCallback(async () => {
    if (!selectedSpot) return;
    setIsCheckingIn(true);
    try {
      const result = await checkInToSpot(selectedSpot);
      if (result.success) {
        Alert.alert('체크인 완료', `${selectedSpot.name}에 체크인했습니다!\n타이머 탭에서 학습을 시작하세요.`);
        setSelectedSpot(null);
      } else {
        Alert.alert('체크인 실패', result.error ?? '알 수 없는 오류');
      }
    } catch (err) {
      Alert.alert('오류', '체크인 중 문제가 발생했습니다.');
    } finally {
      setIsCheckingIn(false);
    }
  }, [selectedSpot]);

  // Delete spot
  const handleDeleteSpot = useCallback((spot: StudySpot) => {
    Alert.alert(
      '장소 삭제',
      `"${spot.name}"을(를) 삭제하시겠습니까?`,
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            removeSpot(spot.id);
            setSelectedSpot(null);
          },
        },
      ]
    );
  }, [removeSpot]);

  const isCheckedInToSpot = (spotId: string) => checkedInSpot?.id === spotId;
  const canCheckIn = distanceToSelected !== null && distanceToSelected <= (selectedSpot?.radius ?? GEOFENCE_RADIUS) + 50;

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={region ?? {
          latitude: 37.5665,
          longitude: 126.978,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        onLongPress={handleMapLongPress}
        onPress={() => setSelectedSpot(null)}
      >
        {mySpots.filter((s) => s.isActive).map((spot) => (
          <Marker
            key={spot.id}
            coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
            title={spot.name}
            pinColor={MARKER_COLORS[spot.category]}
            onPress={() => handleMarkerPress(spot)}
          >
            <View style={styles.markerContainer}>
              <View style={[styles.markerBubble, {
                backgroundColor: isCheckedInToSpot(spot.id) ? theme.colors.primary : MARKER_COLORS[spot.category],
              }]}>
                <Icon
                  source={CATEGORIES.find((c) => c.value === spot.category)?.icon ?? 'map-marker'}
                  size={16}
                  color="#fff"
                />
              </View>
              <View style={[styles.markerArrow, {
                borderTopColor: isCheckedInToSpot(spot.id) ? theme.colors.primary : MARKER_COLORS[spot.category],
              }]} />
            </View>
          </Marker>
        ))}

        {/* Geofence circles */}
        {mySpots.filter((s) => s.isActive).map((spot) => (
          <Circle
            key={`circle_${spot.id}`}
            center={{ latitude: spot.latitude, longitude: spot.longitude }}
            radius={spot.radius}
            strokeColor={isCheckedInToSpot(spot.id) ? theme.colors.primary : MARKER_COLORS[spot.category]}
            fillColor={isCheckedInToSpot(spot.id) ? `${theme.colors.primary}20` : `${MARKER_COLORS[spot.category]}15`}
            strokeWidth={1.5}
          />
        ))}

        {/* Registration preview marker */}
        {newSpotCoord && showRegisterModal && (
          <Marker
            coordinate={newSpotCoord}
            pinColor="#FF6347"
          />
        )}
      </MapView>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { top: Platform.OS === 'ios' ? 56 : 16 }]}>
        <Surface style={[styles.searchBar, { backgroundColor: theme.colors.surface }]} elevation={3}>
          <Icon source="magnify" size={20} color={theme.colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="장소 검색 (예: 송파도서관)"
            placeholderTextColor={theme.colors.onSurfaceVariant}
            value={searchQuery}
            onChangeText={handleSearchQueryChange}
            onSubmitEditing={() => handleSearch(searchQuery)}
            returnKeyType="search"
            autoCorrect={false}
          />
          {isSearching && <ActivityIndicator size="small" color={theme.colors.primary} />}
          {searchQuery.length > 0 && !isSearching && (
            <IconButton icon="close" size={18} onPress={clearSearch} style={{ margin: 0 }} />
          )}
        </Surface>

        {/* Search Results Dropdown */}
        {showSearchResults && searchResults.length > 0 && (
          <Surface style={[styles.searchResults, { backgroundColor: theme.colors.surface }]} elevation={4}>
            {searchResults.map((result, index) => (
              <Pressable
                key={`${result.latitude}_${result.longitude}_${index}`}
                style={({ pressed }) => [
                  styles.searchResultItem,
                  pressed && { backgroundColor: theme.colors.surfaceVariant },
                  index < searchResults.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outlineVariant },
                ]}
                onPress={() => handleSelectSearchResult(result)}
              >
                <Icon source="map-marker" size={20} color={theme.colors.primary} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text variant="bodyMedium" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                    {result.name}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 1 }}>
                    {result.address}
                  </Text>
                </View>
                <Icon source="chevron-right" size={18} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            ))}
          </Surface>
        )}

        {showSearchResults && searchResults.length === 0 && !isSearching && searchQuery.length >= 2 && (
          <Surface style={[styles.searchResults, { backgroundColor: theme.colors.surface }]} elevation={4}>
            <View style={styles.noResults}>
              <Icon source="map-search" size={24} color={theme.colors.onSurfaceVariant} />
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                검색 결과가 없습니다
              </Text>
            </View>
          </Surface>
        )}
      </View>

      {/* My Location FAB */}
      <FAB
        icon="crosshairs-gps"
        size="small"
        style={[styles.locationFab, { backgroundColor: theme.colors.surface }]}
        color={theme.colors.primary}
        onPress={goToCurrentLocation}
        loading={isLocating}
      />

      {/* Spot count indicator */}
      <Surface style={[styles.spotCount, { backgroundColor: theme.colors.surface }]} elevation={2}>
        <Icon source="map-marker-multiple" size={16} color={theme.colors.primary} />
        <Text variant="labelSmall" style={{ color: theme.colors.onSurface, marginLeft: 4 }}>
          {mySpots.filter((s) => s.isActive).length}개 장소
        </Text>
      </Surface>

      {/* Long press hint */}
      {mySpots.length === 0 && !showSearchResults && (
        <Surface style={[styles.hintBanner, { backgroundColor: theme.colors.primaryContainer }]} elevation={1}>
          <Icon source="gesture-tap-hold" size={20} color={theme.colors.onPrimaryContainer} />
          <Text variant="bodySmall" style={{ color: theme.colors.onPrimaryContainer, marginLeft: 8, flex: 1 }}>
            장소를 검색하거나 지도를 길게 눌러 등록하세요
          </Text>
        </Surface>
      )}

      {/* Selected Spot Detail Bottom Sheet */}
      {selectedSpot && (
        <Surface style={[styles.spotDetail, { backgroundColor: theme.colors.surface }]} elevation={4}>
          <View style={styles.spotDetailHeader}>
            <View style={{ flex: 1 }}>
              <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
                {selectedSpot.name}
              </Text>
              <View style={styles.spotMetaRow}>
                <Chip compact icon={CATEGORIES.find((c) => c.value === selectedSpot.category)?.icon} style={{ marginRight: 8 }}>
                  {CATEGORIES.find((c) => c.value === selectedSpot.category)?.label}
                </Chip>
                {distanceToSelected !== null && (
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {distanceToSelected < 1000 ? `${distanceToSelected}m` : `${(distanceToSelected / 1000).toFixed(1)}km`}
                  </Text>
                )}
              </View>
              {selectedSpot.address !== '주소 미입력' && (
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                  {selectedSpot.address}
                </Text>
              )}
            </View>
            <IconButton
              icon="delete-outline"
              size={20}
              onPress={() => handleDeleteSpot(selectedSpot)}
              iconColor={theme.colors.error}
            />
          </View>

          {isCheckedInToSpot(selectedSpot.id) ? (
            <View style={[styles.checkedInBadge, { backgroundColor: theme.colors.primaryContainer }]}>
              <Icon source="check-circle" size={18} color={theme.colors.primary} />
              <Text variant="labelMedium" style={{ color: theme.colors.primary, marginLeft: 6 }}>
                체크인됨
              </Text>
            </View>
          ) : (
            <View style={styles.spotDetailActions}>
              {canCheckIn ? (
                <Button
                  mode="contained"
                  icon="login"
                  onPress={handleCheckIn}
                  loading={isCheckingIn}
                  disabled={isCheckingIn}
                  style={{ flex: 1 }}
                >
                  체크인
                </Button>
              ) : (
                <View style={[styles.outOfRangeBadge, { backgroundColor: theme.colors.errorContainer }]}>
                  <Icon source="map-marker-off" size={16} color={theme.colors.onErrorContainer} />
                  <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer, marginLeft: 6, flex: 1 }}>
                    장소 반경 밖입니다. 더 가까이 이동하세요.
                  </Text>
                </View>
              )}
            </View>
          )}
        </Surface>
      )}

      {/* Register Spot Modal */}
      <Modal
        visible={showRegisterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRegisterModal(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.modalKeyboard}
            >
              <Surface style={[styles.modalContent, { backgroundColor: theme.colors.surface }]} elevation={5}>
                <View style={styles.modalHandle} />
                <Text variant="titleLarge" style={{ fontWeight: '700', color: theme.colors.onSurface, marginBottom: 16 }}>
                  학습 장소 등록
                </Text>

                <TextInput
                  label="장소 이름"
                  value={newSpotName}
                  onChangeText={setNewSpotName}
                  mode="outlined"
                  placeholder="예: 스타벅스 강남역점"
                  style={{ marginBottom: 12 }}
                  autoFocus
                />

                <TextInput
                  label="주소 (선택)"
                  value={newSpotAddress}
                  onChangeText={setNewSpotAddress}
                  mode="outlined"
                  placeholder="예: 서울특별시 강남구..."
                  style={{ marginBottom: 16 }}
                />

                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
                  카테고리
                </Text>
                <View style={styles.categoryRow}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat.value}
                      onPress={() => setNewSpotCategory(cat.value)}
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: newSpotCategory === cat.value ? theme.colors.primaryContainer : theme.colors.surfaceVariant,
                          borderColor: newSpotCategory === cat.value ? theme.colors.primary : 'transparent',
                          borderWidth: newSpotCategory === cat.value ? 1.5 : 0,
                        },
                      ]}
                    >
                      <Icon
                        source={cat.icon}
                        size={18}
                        color={newSpotCategory === cat.value ? theme.colors.primary : theme.colors.onSurfaceVariant}
                      />
                      <Text
                        variant="labelSmall"
                        style={{
                          color: newSpotCategory === cat.value ? theme.colors.primary : theme.colors.onSurfaceVariant,
                          marginLeft: 4,
                          fontWeight: newSpotCategory === cat.value ? '700' : '400',
                        }}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {newSpotCoord && (
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12 }}>
                    위치: {newSpotCoord.latitude.toFixed(6)}, {newSpotCoord.longitude.toFixed(6)}
                  </Text>
                )}

                <View style={styles.modalActions}>
                  <Button mode="outlined" onPress={() => setShowRegisterModal(false)} style={{ flex: 1, marginRight: 8 }}>
                    취소
                  </Button>
                  <Button mode="contained" onPress={handleSaveSpot} style={{ flex: 1 }}>
                    등록하기
                  </Button>
                </View>
              </Surface>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  searchContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 28,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    marginLeft: 8,
    marginRight: 4,
    paddingVertical: 0,
  },
  searchResults: {
    marginTop: 6,
    borderRadius: 16,
    overflow: 'hidden',
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  noResults: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  locationFab: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    borderRadius: 28,
  },
  spotCount: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 112 : 72,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  hintBanner: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  markerContainer: {
    alignItems: 'center',
  },
  markerBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  markerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -2,
  },
  spotDetail: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 32,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  spotDetailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  spotMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  spotDetailActions: {
    marginTop: 12,
  },
  checkedInBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 12,
  },
  outOfRangeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalKeyboard: {
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#ccc',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: 24,
  },
});
