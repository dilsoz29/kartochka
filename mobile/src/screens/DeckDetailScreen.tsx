import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import {
  createWordApi,
  deleteWordApi,
  getDeckApi,
  listWordsApi,
  updateWordApi,
} from '../api/endpoints';
import { EmptyView, ErrorView, LoadingView } from '../components/States';
import { isDueTodayOrPast } from '../lib/date';
import { extractApiError } from '../lib/errors';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme';
import type { WordItem } from '../types/api';

type Props = NativeStackScreenProps<AppStackParamList, 'DeckDetail'>;

export function DeckDetailScreen({ route, navigation }: Props) {
  const { deckId } = route.params;
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [dueOnly, setDueOnly] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingWord, setEditingWord] = useState<WordItem | null>(null);
  const [term, setTerm] = useState('');
  const [translation, setTranslation] = useState('');
  const [example, setExample] = useState('');

  const deckQuery = useQuery({
    queryKey: ['deck', deckId],
    queryFn: () => getDeckApi(deckId),
  });

  const wordsQuery = useQuery({
    queryKey: ['words', deckId, { q: search.trim(), due: dueOnly }],
    queryFn: () =>
      listWordsApi(deckId, {
        q: search.trim() || undefined,
        due: dueOnly ? true : undefined,
        limit: 100,
      }),
  });

  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: ['deck', deckId] });
    void qc.invalidateQueries({ queryKey: ['words', deckId] });
    void qc.invalidateQueries({ queryKey: ['decks'] });
    void qc.invalidateQueries({ queryKey: ['stats'] });
  };

  const saveWordMutation = useMutation({
    mutationFn: () => {
      const payload = {
        term: term.trim(),
        translation: translation.trim(),
        example: example.trim(),
      };
      return editingWord
        ? updateWordApi(editingWord.id, payload)
        : createWordApi(deckId, payload);
    },
    onSuccess: () => {
      setModalVisible(false);
      setEditingWord(null);
      invalidateAll();
    },
    onError: (err) => Alert.alert('Xatolik', extractApiError(err)),
  });

  const deleteWordMutation = useMutation({
    mutationFn: (wordId: number) => deleteWordApi(wordId),
    onSuccess: invalidateAll,
    onError: (err) => Alert.alert('Xatolik', extractApiError(err)),
  });

  const openWordModal = (word: WordItem | null) => {
    setEditingWord(word);
    setTerm(word?.term ?? '');
    setTranslation(word?.translation ?? '');
    setExample(word?.example ?? '');
    setModalVisible(true);
  };

  const confirmDeleteWord = (word: WordItem) => {
    Alert.alert("So'zni o'chirish", `"${word.term}" so'zini o'chirmoqchimisiz?`, [
      { text: 'Bekor qilish', style: 'cancel' },
      {
        text: "O'chirish",
        style: 'destructive',
        onPress: () => deleteWordMutation.mutate(word.id),
      },
    ]);
  };

  if (deckQuery.isLoading) return <LoadingView />;
  if (deckQuery.isError || !deckQuery.data) {
    return (
      <ErrorView
        message={extractApiError(deckQuery.error)}
        onRetry={() => void deckQuery.refetch()}
      />
    );
  }

  const deck = deckQuery.data;
  const words = wordsQuery.data?.data ?? [];

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={deckQuery.isRefetching || wordsQuery.isRefetching}
            onRefresh={() => {
              void deckQuery.refetch();
              void wordsQuery.refetch();
            }}
          />
        }
      >
        <View style={styles.summaryCard}>
          <View style={[styles.colorBar, { backgroundColor: deck.color }]} />
          <View style={styles.summaryBody}>
            <Text style={styles.category}>
              {deck.category} · Maqsad {deck.dailyGoal}/kun
            </Text>
            <Text style={styles.title}>{deck.title}</Text>
            {deck.description ? <Text style={styles.desc}>{deck.description}</Text> : null}

            <View style={styles.kpiRow}>
              <View style={styles.kpiBox}>
                <Text style={styles.kpiLabel}>Jami</Text>
                <Text style={styles.kpiValue}>{deck.wordCount}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.kpiLabel}>Navbatda</Text>
                <Text style={[styles.kpiValue, { color: colors.primary }]}>{deck.dueCount}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.kpiLabel}>Aniqlik</Text>
                <Text style={[styles.kpiValue, { color: colors.success }]}>{deck.accuracy}%</Text>
              </View>
            </View>

            <View style={styles.btnRow}>
              <Pressable style={styles.outlineBtn} onPress={() => openWordModal(null)}>
                <Ionicons name="add" size={16} color={colors.text} />
                <Text style={styles.outlineBtnText}>So&apos;z qo&apos;shish</Text>
              </Pressable>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => navigation.navigate('Study', { deckId: deck.id, title: deck.title })}
              >
                <Ionicons name="play" size={14} color="#ffffff" />
                <Text style={styles.primaryBtnText}>Takrorlash ({deck.dueCount})</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.filterBar}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="So'z yoki tarjima qidirish..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          <Pressable
            style={[styles.dueChip, dueOnly && styles.dueChipActive]}
            onPress={() => setDueOnly((prev) => !prev)}
          >
            <Text style={[styles.dueChipText, dueOnly && styles.dueChipTextActive]}>Bugun</Text>
          </Pressable>
        </View>

        {wordsQuery.isLoading ? (
          <LoadingView />
        ) : words.length === 0 ? (
          <EmptyView
            title="So'zlar topilmadi"
            description="Bu to'plamga yangi so'z qo'shing yoki filtrni o'zgartiring."
            actionLabel="So'z qo'shish"
            onAction={() => openWordModal(null)}
          />
        ) : (
          words.map((word) => {
            const due = isDueTodayOrPast(word.nextReviewDate);
            return (
              <View key={word.id} style={styles.wordCard}>
                <View style={styles.wordMain}>
                  <View style={styles.wordHeader}>
                    <Text style={styles.term}>{word.term}</Text>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelText}>L{word.level}</Text>
                    </View>
                  </View>
                  <Text style={styles.translation}>{word.translation}</Text>
                  {word.example ? <Text style={styles.example}>{word.example}</Text> : null}
                  <Text style={[styles.nextDate, due && { color: colors.primary }]}>
                    {due ? 'Bugun takrorlash' : `Keyingi: ${word.nextReviewDate}`}
                  </Text>
                </View>

                <View style={styles.wordActions}>
                  <Pressable style={styles.iconBtn} onPress={() => openWordModal(word)}>
                    <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable style={styles.iconBtn} onPress={() => confirmDeleteWord(word)}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingWord ? "So'zni tahrirlash" : "Yangi so'z qo'shish"}
            </Text>

            <Text style={styles.label}>So&apos;z</Text>
            <TextInput
              value={term}
              onChangeText={setTerm}
              placeholder="Masalan: resilient"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Tarjima</Text>
            <TextInput
              value={translation}
              onChangeText={setTranslation}
              placeholder="Masalan: chidamli"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Misol gap (ixtiyoriy)</Text>
            <TextInput
              value={example}
              onChangeText={setExample}
              placeholder="She remained resilient..."
              placeholderTextColor={colors.textMuted}
              multiline
              style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
            />

            <View style={styles.btnRow}>
              <Pressable
                style={styles.outlineBtn}
                onPress={() => setModalVisible(false)}
                disabled={saveWordMutation.isPending}
              >
                <Text style={styles.outlineBtnText}>Bekor qilish</Text>
              </Pressable>
              <Pressable
                style={styles.primaryBtn}
                disabled={saveWordMutation.isPending}
                onPress={() => {
                  if (!term.trim() || !translation.trim()) {
                    Alert.alert('Diqqat', "So'z va tarjimani kiriting");
                    return;
                  }
                  saveWordMutation.mutate();
                }}
              >
                <Text style={styles.primaryBtnText}>
                  {saveWordMutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  colorBar: { height: 5, width: '100%' },
  summaryBody: { padding: 16, gap: 8 },
  category: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  desc: { fontSize: 14, color: colors.textSecondary },
  kpiRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  kpiBox: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  kpiLabel: { fontSize: 11, color: colors.textMuted },
  kpiValue: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 11,
    backgroundColor: colors.card,
  },
  outlineBtnText: { fontSize: 14, fontWeight: '600', color: colors.text },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 11,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#ffffff' },
  filterBar: { flexDirection: 'row', gap: 10 },
  searchInput: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.text,
  },
  dueChip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  dueChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  dueChipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  dueChipTextActive: { color: colors.primary },
  wordCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  wordMain: { flex: 1, gap: 4 },
  wordHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  term: { fontSize: 16, fontWeight: '700', color: colors.text },
  levelBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  levelText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  translation: { fontSize: 14, color: colors.textSecondary },
  example: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
  nextDate: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  wordActions: { justifyContent: 'center', gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    marginBottom: 12,
  },
});
