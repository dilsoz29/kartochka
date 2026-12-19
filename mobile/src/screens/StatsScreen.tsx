import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { getStatsApi } from '../api/endpoints';
import { EmptyView, ErrorView, LoadingView } from '../components/States';
import { extractApiError } from '../lib/errors';
import { colors } from '../theme';

export function StatsScreen() {
  const statsQuery = useQuery({
    queryKey: ['stats'],
    queryFn: getStatsApi,
  });

  if (statsQuery.isLoading) return <LoadingView />;
  if (statsQuery.isError || !statsQuery.data) {
    return (
      <ErrorView
        message={extractApiError(statsQuery.error)}
        onRetry={() => void statsQuery.refetch()}
      />
    );
  }

  const stats = statsQuery.data;
  const maxWeekly = Math.max(1, ...stats.weekly.map((w) => w.count));
  const maxLevel = Math.max(1, ...stats.levelDistribution.map((l) => l.count));

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={statsQuery.isRefetching}
          onRefresh={() => void statsQuery.refetch()}
        />
      }
    >
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Bugungi takror</Text>
          <Text style={styles.kpiVal}>
            {stats.todayReviewed} / {stats.todayGoal}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Seriya</Text>
          <Text style={styles.kpiVal}>{stats.streak} kun</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>O&apos;zlashtirilgan</Text>
          <Text style={styles.kpiVal}>
            {stats.totalMastered} / {stats.totalWords}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Aniqlik</Text>
          <Text style={styles.kpiVal}>{stats.averageAccuracy}%</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Haftalik faollik (7 kun)</Text>
        <View style={styles.chartRow}>
          {stats.weekly.map((day) => {
            const totalHeight = Math.round((day.count / maxWeekly) * 110);
            const knownHeight =
              day.count === 0 ? 0 : Math.round((day.known / day.count) * totalHeight);
            const unknownHeight = Math.max(0, totalHeight - knownHeight);
            return (
              <View key={day.date} style={styles.barCol}>
                <Text style={styles.barCount}>{day.count}</Text>
                <View style={styles.barTrack}>
                  {unknownHeight > 0 && (
                    <View
                      style={[styles.barSegment, { height: unknownHeight, backgroundColor: colors.danger }]}
                    />
                  )}
                  {knownHeight > 0 && (
                    <View
                      style={[styles.barSegment, { height: knownHeight, backgroundColor: colors.success }]}
                    />
                  )}
                </View>
                <Text style={styles.barLabel}>{day.label}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Leitner darajalari (0–5)</Text>
        {stats.levelDistribution.map((item) => {
          const pct = item.count === 0 ? 0 : Math.max(6, Math.round((item.count / maxLevel) * 100));
          const barColor =
            item.level >= 4 ? colors.success : item.level >= 2 ? colors.primary : colors.warning;
          return (
            <View key={item.level} style={styles.levelRow}>
              <View style={styles.levelMeta}>
                <Text style={styles.levelText}>Daraja {item.level}</Text>
                <Text style={styles.levelCount}>{item.count} ta</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct}%`, backgroundColor: barColor }]} />
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>To&apos;plamlar bo&apos;yicha natija</Text>
        {stats.decks.length === 0 ? (
          <EmptyView
            title="To'plamlar yo'q"
            description="Statistika ko'rish uchun kamida bitta faol to'plam yarating."
          />
        ) : (
          stats.decks.map((deck) => (
            <View key={deck.id} style={styles.levelRow}>
              <View style={styles.levelMeta}>
                <Text style={styles.levelText}>{deck.title}</Text>
                <Text style={styles.levelCount}>
                  {deck.masteryPercent}% · Aniqlik {deck.accuracy}%
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[styles.fill, { width: `${deck.masteryPercent}%`, backgroundColor: deck.color }]}
                />
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48.4%',
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  kpiLabel: { fontSize: 12, color: colors.textMuted },
  kpiVal: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 4 },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 155,
    paddingTop: 10,
  },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barCount: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  barTrack: {
    width: 22,
    height: 110,
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barSegment: { width: '100%' },
  barLabel: { fontSize: 11, color: colors.textSecondary },
  levelRow: { gap: 6 },
  levelMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  levelText: { fontSize: 13, fontWeight: '600', color: colors.text },
  levelCount: { fontSize: 12, color: colors.textSecondary },
  track: { height: 8, borderRadius: 99, backgroundColor: '#f1f5f9', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99 },
});
