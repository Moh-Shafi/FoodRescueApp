// Milestone 4: responsive map/list layout with lightweight Reanimated feedback.
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MOCK_LISTINGS } from '../data/listings';
import { FoodMarker } from '../components/FoodMarker';
import { AnimatedListingCard } from '../components/Animated/AnimatedCard';
import { ListingSkeleton } from '../components/Skeleton';
import { NetworkStatusBar } from '../components/NetworkStatusBar';
import { useLocationTracking } from '../hooks/useLocationTracking';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { realtimeSync } from '../services/realtimeSync';
import { useAppStore } from '../store/useAppStore';
import { formatDistanceKm } from '../utils/geo';
import type { LatLng } from '../types';

const JAKARTA: LatLng = { latitude: -6.2088, longitude: 106.8456 };

export default function MapScreen() {
  const { location, status, error, start } = useLocationTracking();
  const { width, isLandscape, isTablet, horizontalPadding } = useResponsiveLayout();
  const [isInitializing, setIsInitializing] = useState(true);
  const userLocation = useAppStore((s) => s.userLocation);
  const listings = useAppStore((s) => s.listings);
  const selectedId = useAppStore((s) => s.selectedId);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const selectListing = useAppStore((s) => s.selectListing);

  useEffect(() => {
    let mounted = true;
    realtimeSync.initialize(MOCK_LISTINGS)
      .catch((err) => console.warn('Food inventory initialization failed:', err))
      .finally(() => { if (mounted) setIsInitializing(false); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (location) setUserLocation({ latitude: location.coords.latitude, longitude: location.coords.longitude });
  }, [location, setUserLocation]);

  const nearest = useMemo(() => [...listings]
    .filter((listing) => listing.status === 'available')
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    .slice(0, 8), [listings]);

  const region = useMemo(() => {
    const center = userLocation ?? JAKARTA;
    return { latitude: center.latitude, longitude: center.longitude, latitudeDelta: 0.04, longitudeDelta: 0.04 };
  }, [userLocation]);

  const tracking = status === 'tracking';
  const panelWidth = isTablet ? Math.min(390, width * 0.36) : 320;

  const mapContent = (
    <View style={styles.mapColumn}>
      {Platform.OS !== 'web' ? (
        <MapView style={styles.map} initialRegion={region} region={region}>
          {userLocation && <Marker coordinate={userLocation} title="You" pinColor="#1565C0" />}
          {listings.map((listing) => (
            <Marker
              key={listing.id}
              coordinate={listing.location}
              title={listing.title}
              description={`${formatDistanceKm(listing.distanceKm)} away`}
              onPress={() => selectListing(listing.id)}
            >
              <FoodMarker label={listing.title[0]} selected={selectedId === listing.id} claimed={listing.status === 'claimed'} />
            </Marker>
          ))}
        </MapView>
      ) : (
        <View style={styles.webFallback}>
          <Text style={styles.webTitle}>Explore surplus food nearby</Text>
          <Text style={styles.webText}>Open FoodRescue on an Android or iOS device to use the interactive map.</Text>
        </View>
      )}
      <View style={styles.statusBar}>
        {status === 'requesting' && <ActivityIndicator color="#FFFFFF" size="small" />}
        <Text style={styles.statusText} numberOfLines={2}>
          {tracking ? 'Location tracking active · adaptive updates' : status === 'denied' ? 'Location permission denied' : status === 'services-off' ? 'Turn on device location services' : error ?? 'Location not started'}
        </Text>
        {!tracking && <Pressable accessibilityRole="button" style={styles.trackButton} onPress={start}><Text style={styles.trackButtonText}>Enable GPS</Text></Pressable>}
      </View>
    </View>
  );

  const listingPanel = (
    <View style={[styles.listPanel, isLandscape && styles.landscapePanel, { paddingHorizontal: isLandscape ? 12 : horizontalPadding }]}>
      <View style={styles.listHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>FOOD RESCUE</Text>
          <Text style={styles.listTitle}>Surplus near you</Text>
          <Text style={styles.listSubtitle}>{nearest.length} available {nearest.length === 1 ? 'listing' : 'listings'}</Text>
        </View>
        <Pressable accessibilityRole="button" style={styles.searchButton} onPress={() => router.push('/search')}>
          <Text style={styles.searchLink}>Search all  ›</Text>
        </Pressable>
      </View>
      {isInitializing ? (
        <ListingSkeleton horizontal={!isLandscape} count={isLandscape ? 3 : 2} />
      ) : nearest.length > 0 ? (
        <FlatList
          key={isLandscape ? 'vertical-list' : 'horizontal-list'}
          horizontal={!isLandscape}
          data={nearest}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <View style={isLandscape ? styles.verticalCard : styles.horizontalCard}><AnimatedListingCard listing={item} selected={selectedId === item.id} /></View>}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={isLandscape ? styles.verticalListContent : styles.horizontalListContent}
        />
      ) : (
        <View style={styles.emptyState}><Text style={styles.emptyTitle}>No available listings yet</Text><Text style={styles.emptyText}>New food donations will appear here when they are shared.</Text></View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <StatusBar style="dark" />
      <NetworkStatusBar />
      <View style={[styles.workspace, isLandscape && styles.workspaceLandscape]}>
        {isLandscape ? <>{mapContent}<View style={[styles.landscapeSidePanel, { width: panelWidth }]}>{listingPanel}</View></> : <>{mapContent}{listingPanel}</>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7F3' },
  workspace: { flex: 1 },
  workspaceLandscape: { flexDirection: 'row' },
  mapColumn: { flex: 1, minHeight: 180, overflow: 'hidden' },
  map: { flex: 1 },
  webFallback: { flex: 1, backgroundColor: '#E8F2E8', alignItems: 'center', justifyContent: 'center', padding: 28 },
  webTitle: { color: '#1B5E20', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  webText: { color: '#526454', fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 19 },
  statusBar: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#174D20', paddingHorizontal: 14, paddingVertical: 10 },
  statusText: { color: '#FFFFFF', fontSize: 11, flex: 1, fontWeight: '600' },
  trackButton: { backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  trackButtonText: { color: '#1B5E20', fontWeight: '800', fontSize: 11 },
  listPanel: { backgroundColor: '#F4F7F3', paddingTop: 12, paddingBottom: 8, maxHeight: 270 },
  landscapePanel: { flex: 1, maxHeight: undefined, paddingTop: 16, paddingBottom: 12 },
  landscapeSidePanel: { backgroundColor: '#F4F7F3', borderLeftWidth: 1, borderLeftColor: '#E1E9E1' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 8, gap: 8 },
  eyebrow: { color: '#388348', fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  listTitle: { color: '#183D1C', fontSize: 19, fontWeight: '900', marginTop: 2 },
  listSubtitle: { color: '#718072', fontSize: 11, marginTop: 2 },
  searchButton: { backgroundColor: '#E5F0E5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  searchLink: { color: '#1B5E20', fontWeight: '800', fontSize: 12 },
  horizontalCard: { width: 260 },
  verticalCard: { width: '100%' },
  horizontalListContent: { paddingHorizontal: 0, paddingBottom: 4 },
  verticalListContent: { paddingBottom: 16 },
  emptyState: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, marginTop: 4 },
  emptyTitle: { color: '#244B29', fontWeight: '800', fontSize: 14 },
  emptyText: { color: '#728073', fontSize: 12, marginTop: 5, lineHeight: 17 },
});
