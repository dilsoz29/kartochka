import { useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { archiveDeckApi, deleteDeckApi, listDecksApi } from '../api/endpoints';
import { EmptyView, ErrorView, LoadingView } from '../components/States';
import { extractApiError } from '../lib/errors';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme';
import { DECK_CATEGORIES, type DeckWithStats } from '../types/api';

export function DecksScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const decksQuery = useQuery({
    queryKey: ['decks', { q: search.trim(), category, archived: showArchived }],
    queryFn: () =>
      listDecksApi({
        q: search.trim() || undefined,
        category: category || undefined,
        archived: showArchived,
        limit: 100,
      }),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['decks'] });
    void qc.invalidateQueries({ queryKey: ['stats'] });
  };

  const archiveMutation = useMutation({
    mutationFn: ({ id, isArchived }: { id: number; isArchived: boolean }) =>
      archiveDeckApi(id, isArchived),
    onSuccess: invalidate,
    onError: (err) => Alert.alert('Xatolik', extractApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDeckApi(id),
    onSuccess: invalidate,
    onError: (err) => Alert.alert('Xatolik', extractApiError(err)),
  });

  const confirmDelete = (deck: DeckWithStats) => {
    Alert.alert(
      "To'plamni o'chirish",
      `"${deck.title}" to'plamini va barcha so'zlarni o'chirmoqchimisiz?`,
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: "O'chirish",
          style: 'destructive',
          onPress: () => deleteMutation.mutate(deck.id),
        },
      ],
    );
  };

  const decks = decksQuery.data?.data ?? [];

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <View style={styles.searchRow}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="To'plam qidirish..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          <Pressable
            style={styles.createBtn}
            onPress={() => navigation.navigate('DeckForm', {})}
          >
            <Ionicons name="add" size={20} color="#ffffff" />
          </Pressable>
        </View>

        <View style={styles.segment}>
          <Pressable
            style={[styles.segmentBtn, !showArchived && styles.segmentActive]}
            onPress={() => setShowArchived(false)}
          >
            <Text style={[styles.segmentText, !showArchived && styles.segmentTextActive]}>
              Faol
            </Text>
          </Pressable>
          <Pressable
            style={[styles.segmentBtn, showArchived && styles.segmentActive]}
            onPress={() => setShowArchived(true)}
          >
            <Text style={[styles.segmentText, showArchived && styles.segmentTextActive]}>
              Arxivlangan
            </Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable
            style={[styles.chip, category === '' && styles.chipActive]}
            onPress={() => setCategory('')}
          >
            <Text style={[styles.chipText, category === '' && styles.chipTextActive]}>Barchasi</Text>
          </Pressable>
          {DECK_CATEGORIES.map((cat) => (
            <Pressable
              key={cat}
              style={[styles.chip, category === cat && styles.chipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {decksQuery.isLoading ? (
        <LoadingView />
      ) : decksQuery.isError ? (
        <ErrorView message={extractApiError(decksQuery.error)} onRetry={() => void decksQuery.refetch()} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={decksQuery.isRefetching}
              onRefresh={() => void decksQuery.refetch()}
            />
          }
        >
          {decks.length === 0 ? (
            <EmptyView
              title={showArchived ? "Arxivlangan to'plamlar yo'q" : "To'plam topilmadi"}
              description="Filtrni o'zgartiring yoki yangi to'plam qo'shing."
              actionLabel={!showArchived ? "Yangi to'plam" : undefined}
              onAction={!showArchived ? () => navigation.navigate('DeckForm', {}) : undefined}
            />
          ) : (
            decks.map((deck) => (
              <View key={deck.id} style={styles.card}>
                <View style={[styles.colorBar, { backgroundColor: deck.color }]} />
                <View style={styles.cardBody}>
                  <Pressable
                    onPress={() =>
                      navigation.navigate('DeckDetail', { deckId: deck.id, title: deck.title })
                    }
                  >
                    <Text style={styles.cat}>{deck.category}</Text>
                    <Text style={styles.title}>{deck.title}</Text>
                    <Text style={styles.statsLine}>
                      {deck.wordCount} ta so&apos;z · {deck.dueCount} navbatda · {deck.accuracy}%
                    </Text>
                  </Pressable>

                  <View style={styles.actions}>
                    <Pressable
                      style={styles.iconBtn}
                      onPress={() => navigation.navigate('DeckForm', { deckId: deck.id })}
                    >
                      <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable
                      style={styles.iconBtn}
                      onPress={() =>
                        archiveMutation.mutate({ id: deck.id, isArchived: !deck.isArchived })
                      }
                    >
                      <Ionicons
                        name={deck.isArchived ? 'arrow-undo-outline' : 'archive-outline'}
                        size={18}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                    <Pressable style={styles.iconBtn} onPress={() => confirmDelete(deck)}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                    <View style={{ flex: 1 }} />
                    <Pressable
                      style={styles.studyBtn}
                      onPress={() =>
                        navigation.navigate('Study', { deckId: deck.id, title: deck.title })
                      }
                    >
                      <Text style={styles.studyText}>Takrorlash</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  toolbar: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: 14,
    gap: 10,
  },
  searchRow: { flexDirection: 'row', gap: 10 },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.text,
  },
  createBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
  },
  segmentBtn: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.card },
  segmentText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  segmentTextActive: { color: colors.text },
  chips: { gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  colorBar: { height: 4, width: '100%' },
  cardBody: { padding: 14, gap: 10 },
  cat: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  statsLine: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  studyBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  studyText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
});
