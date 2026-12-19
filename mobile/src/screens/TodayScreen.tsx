import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { getStatsApi, listDecksApi } from '../api/endpoints';
import { EmptyView, ErrorView, LoadingView } from '../components/States';
import { extractApiError } from '../lib/errors';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme';

export function TodayScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const statsQuery = useQuery({
    queryKey: ['stats'],
    queryFn: getStatsApi,
  });

  const decksQuery = useQuery({
    queryKey: ['decks', { archived: false }],
    queryFn: () => listDecksApi({ archived: false, limit: 100 }),
  });

  if (statsQuery.isLoading || decksQuery.isLoading) {
    return <LoadingView />;
  }

  if (statsQuery.isError || decksQuery.isError) {
    return (
      <ErrorView
        message={extractApiError(statsQuery.error ?? decksQuery.error)}
        onRetry={() => {
          void statsQuery.refetch();
          void decksQuery.refetch();
        }}
      />
    );
  }

  const stats = statsQuery.data;
  const decks = decksQuery.data?.data ?? [];
  const todayReviewed = stats?.todayReviewed ?? 0;
  const todayGoal = stats?.todayGoal ?? 15;
  const streak = stats?.streak ?? 0;
  const totalDue = stats?.totalDue ?? 0;
  const progressPercent = Math.min(100, Math.round((todayReviewed / Math.max(todayGoal, 1)) * 100));

  const isRefreshing = statsQuery.isRefetching || decksQuery.isRefetching;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => {
            void statsQuery.refetch();
            void decksQuery.refetch();
          }}
        />
      }
    >
      <View style={styles.banner}>
        <View style={styles.bannerTop}>
          <View style={styles.bannerLeft}>
            <Text style={styles.bannerTitle}>Bugungi reja</Text>
            <Text style={styles.bannerSub}>Navbatda {totalDue} ta so&apos;z kutmoqda</Text>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={16} color={colors.warning} />
            <Text style={styles.streakText}>{streak} kun</Text>
          </View>
        </View>

        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Bugungi natija</Text>
          <Text style={styles.progressValue}>
            {todayReviewed} / {todayGoal} ({progressPercent}%)
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Faol to&apos;plamlar ({decks.length})</Text>
        <Pressable
          style={styles.addBtn}
          onPress={() => navigation.navigate('DeckForm', {})}
        >
          <Ionicons name="add" size={16} color="#ffffff" />
          <Text style={styles.addBtnText}>Yangi</Text>
        </Pressable>
      </View>

      {decks.length === 0 ? (
        <EmptyView
          title="Faol to'plamlar yo'q"
          description="Birinchi lug'at to'plamingizni yarating va takrorlashni boshlang."
          actionLabel="To'plam yaratish"
          onAction={() => navigation.navigate('DeckForm', {})}
        />
      ) : (
        decks.map((deck) => (
          <View key={deck.id} style={styles.deckCard}>
            <View style={[styles.colorBar, { backgroundColor: deck.color }]} />
            <View style={styles.deckBody}>
              <View style={styles.deckMeta}>
                <Text style={styles.category}>{deck.category}</Text>
                <Text style={styles.goal}>Aniqlik: {deck.accuracy}%</Text>
              </View>
              <Text style={styles.deckTitle}>{deck.title}</Text>
              {deck.description ? (
                <Text style={styles.deckDesc} numberOfLines={2}>
                  {deck.description}
                </Text>
              ) : null}
              <View style={styles.deckFooter}>
                <Pressable
                  style={styles.outlineBtn}
                  onPress={() =>
                    navigation.navigate('DeckDetail', { deckId: deck.id, title: deck.title })
                  }
                >
                  <Text style={styles.outlineBtnText}>So&apos;zlar ({deck.wordCount})</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.studyBtn,
                    deck.dueCount === 0 && styles.studyBtnMuted,
                  ]}
                  onPress={() =>
                    navigation.navigate('Study', { deckId: deck.id, title: deck.title })
                  }
                >
                  <Ionicons
                    name="play"
                    size={14}
                    color={deck.dueCount > 0 ? '#ffffff' : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.studyBtnText,
                      deck.dueCount === 0 && styles.studyBtnTextMuted,
                    ]}
                  >
                    Boshlash ({deck.dueCount})
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  banner: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  bannerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bannerLeft: { flex: 1, paddingRight: 12 },
  bannerTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  bannerSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.warningSoft,
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  streakText: { fontSize: 13, fontWeight: '700', color: '#92400e' },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 8,
  },
  progressLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  progressValue: { fontSize: 13, fontWeight: '700', color: colors.text },
  progressTrack: { height: 8, borderRadius: 99, backgroundColor: '#f1f5f9', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 99 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  deckCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  colorBar: { height: 5, width: '100%' },
  deckBody: { padding: 15, gap: 6 },
  deckMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  category: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  goal: { fontSize: 12, color: colors.textMuted },
  deckTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  deckDesc: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  deckFooter: { flexDirection: 'row', gap: 10, marginTop: 10 },
  outlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  outlineBtnText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  studyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 9,
  },
  studyBtnMuted: { backgroundColor: '#f1f5f9' },
  studyBtnText: { fontSize: 13, fontWeight: '600', color: '#ffffff' },
  studyBtnTextMuted: { color: colors.textSecondary },
});
