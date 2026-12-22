// My Orders tab — the customer's reservations.
// Shows claimed listings (active pickups) and queued offline actions.
// Guests see a sign-in prompt instead of a hard redirect.

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { FoodCard } from '../../components/food/FoodCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, type as typography } from '../../theme/tokens';
import type { OfflineAction } from '../../types';

export default function OrdersScreen() {
  const user = useAuthStore((s) => s.user);
  const listings = useAppStore((s) => s.listings);
  const pendingActions = useAppStore((s) => s.pendingOfflineActions);

  const claimed = useMemo(
    () => listings.filter((l) => l.status === 'claimed'),
    [listings],
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.guestWrap}>
          <View style={styles.guestIcon}>
            <Ionicons name="receipt-outline" size={30} color={colors.accent} />
          </View>
          <Text style={styles.guestTitle}>Your orders live here</Text>
          <Text style={styles.guestText}>Sign in to see your reservations and pickup history.</Text>
          <Button
            label="Sign in"
            icon="log-in-outline"
            onPress={() => router.push('/login?next=/orders')}
            style={styles.guestButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  const total = claimed.length + pendingActions.length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>My Orders</Text>
        <Text style={styles.subtitle}>
          {total === 0 ? 'No reservations yet' : `${total} ${total === 1 ? 'reservation' : 'reservations'}`}
        </Text>

        {/* Queued offline actions */}
        {pendingActions.length > 0 && (
          <Card style={styles.queueCard}>
            <View style={styles.queueHeader}>
              <Text style={styles.queueTitle}>Waiting to sync</Text>
              <Badge label={`${pendingActions.length} QUEUED`} tone="orange" />
            </View>
            {pendingActions.map((action) => (
              <QueueRow key={action.id} action={action} />
            ))}
          </Card>
        )}

        {/* Active pickups */}
        {claimed.length === 0 && pendingActions.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="fast-food-outline" size={30} color={colors.labelTertiary} />
            </View>
            <Text style={styles.emptyTitle}>Nothing reserved yet</Text>
            <Text style={styles.emptyText}>Browse surplus food near you and tap Reserve pickup.</Text>
            <Button label="Browse food" variant="tinted" size="md" onPress={() => router.push('/')} style={styles.browseButton} />
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Active pickups</Text>
            <View style={styles.listWrap}>
              {claimed.map((listing) => (
                <FoodCard key={listing.id} listing={listing} layout="row" />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function QueueRow({ action }: { action: OfflineAction }) {
  return (
    <View style={styles.queueRow}>
      <Ionicons name="time-outline" size={15} color={colors.orange} />
      <View style={styles.queueBody}>
        <Text style={styles.queueRowTitle} numberOfLines={1}>
          {typeof action.data?.title === 'string' ? action.data.title : 'Reservation'}
        </Text>
        <Text style={styles.queueRowMeta}>
          Queued {new Date(action.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 20, paddingTop: 18 },
  title: { ...typography.title1 },
  subtitle: { ...typography.footnote, marginTop: 3, marginBottom: 18 },
  queueCard: { marginBottom: 18 },
  queueHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  queueTitle: { ...typography.title3 },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  queueBody: { flex: 1 },
  queueRowTitle: { fontSize: 13, fontWeight: '700', color: colors.label },
  queueRowMeta: { fontSize: 11.5, color: colors.labelSecondary, marginTop: 1 },
  section: {},
  sectionTitle: { ...typography.title3, marginBottom: 10 },
  listWrap: { gap: 10 },
  empty: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 30 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.fill, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { ...typography.title3 },
  emptyText: { ...typography.footnote, textAlign: 'center', marginTop: 6, lineHeight: 17 },
  browseButton: { marginTop: 18 },

  guestWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 },
  guestIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  guestTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: colors.label },
  guestText: { fontSize: 13.5, color: colors.labelSecondary, textAlign: 'center', marginTop: 8, lineHeight: 19 },
  guestButton: { marginTop: 22, alignSelf: 'stretch' },
});
