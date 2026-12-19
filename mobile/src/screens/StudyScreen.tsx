import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { listWordsApi, reviewWordApi } from '../api/endpoints';
import { ErrorView, LoadingView } from '../components/States';
import { extractApiError } from '../lib/errors';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme';
import type { WordItem } from '../types/api';

type Props = NativeStackScreenProps<AppStackParamList, 'Study'>;

export function StudyScreen({ route, navigation }: Props) {
  const { deckId } = route.params;
  const qc = useQueryClient();

  const [queue, setQueue] = useState<WordItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [knownCount, setKnownCount] = useState(0);
  const [unknownWords, setUnknownWords] = useState<WordItem[]>([]);

  const flipAnim = useRef(new Animated.Value(0)).current;
  const lockRef = useRef(false);
  const initializedRef = useRef<number | null>(null);

  const dueQuery = useQuery({
    queryKey: ['study-due-words', deckId],
    queryFn: () => listWordsApi(deckId, { due: true, limit: 100 }),
    staleTime: 0,
  });

  useEffect(() => {
    if (dueQuery.data && initializedRef.current !== deckId) {
      initializedRef.current = deckId;
      setQueue(dueQuery.data.data);
      setIndex(0);
      setIsFlipped(false);
      flipAnim.setValue(0);
      setKnownCount(0);
      setUnknownWords([]);
      setSubmitError(null);
    }
  }, [dueQuery.data, deckId, flipAnim]);

  const toggleFlip = useCallback(() => {
    if (isSubmitting) return;
    const nextFlipped = !isFlipped;
    setIsFlipped(nextFlipped);
    Animated.timing(flipAnim, {
      toValue: nextFlipped ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [flipAnim, isFlipped, isSubmitting]);

  const currentCard = queue && index < queue.length ? queue[index] : undefined;

  const submitReview = useCallback(
    async (result: 'known' | 'unknown') => {
      if (!currentCard || lockRef.current) return;
      lockRef.current = true;
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        await reviewWordApi(currentCard.id, result);
        if (result === 'known') {
          setKnownCount((c) => c + 1);
        } else {
          setUnknownWords((prev) => [...prev, currentCard]);
        }
        setIsFlipped(false);
        flipAnim.setValue(0);
        setIndex((i) => i + 1);

        void qc.invalidateQueries({ queryKey: ['deck', deckId] });
        void qc.invalidateQueries({ queryKey: ['decks'] });
        void qc.invalidateQueries({ queryKey: ['stats'] });
        void qc.invalidateQueries({ queryKey: ['words', deckId] });
      } catch (err) {
        setSubmitError(extractApiError(err, "Natijani saqlashda xatolik yuz berdi"));
      } finally {
        lockRef.current = false;
        setIsSubmitting(false);
      }
    },
    [currentCard, deckId, flipAnim, qc],
  );

  const retryUnknown = () => {
    if (unknownWords.length === 0) return;
    setQueue([...unknownWords]);
    setIndex(0);
    setIsFlipped(false);
    flipAnim.setValue(0);
    setKnownCount(0);
    setUnknownWords([]);
    setSubmitError(null);
  };

  if (dueQuery.isLoading || queue === null) {
    return <LoadingView label="Kartochkalar tayyorlanmoqda..." />;
  }

  if (dueQuery.isError) {
    return (
      <ErrorView message={extractApiError(dueQuery.error)} onRetry={() => void dueQuery.refetch()} />
    );
  }

  if (queue.length === 0) {
    return (
      <View style={styles.centerWrap}>
        <View style={styles.summaryCard}>
          <Ionicons name="checkmark-circle" size={52} color={colors.success} />
          <Text style={styles.summaryTitle}>Bugunga takrorlash tugadi</Text>
          <Text style={styles.summarySub}>
            Bu to&apos;plamda bugun takrorlanadigan so&apos;z qolmadi.
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.primaryBtnText}>Orqaga qaytish</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (index >= queue.length) {
    const total = knownCount + unknownWords.length;
    const accuracy = total === 0 ? 0 : Math.round((knownCount / total) * 100);
    return (
      <View style={styles.centerWrap}>
        <View style={styles.summaryCard}>
          <Ionicons name="trophy" size={48} color={colors.success} />
          <Text style={styles.summaryTitle}>Sessiya yakunlandi!</Text>

          <View style={styles.resultRow}>
            <View style={[styles.resultBox, { backgroundColor: colors.successSoft }]}>
              <Text style={[styles.resultNum, { color: colors.success }]}>{knownCount}</Text>
              <Text style={styles.resultLabel}>Bildim</Text>
            </View>
            <View style={[styles.resultBox, { backgroundColor: colors.dangerSoft }]}>
              <Text style={[styles.resultNum, { color: colors.danger }]}>
                {unknownWords.length}
              </Text>
              <Text style={styles.resultLabel}>Bilmadim</Text>
            </View>
            <View style={[styles.resultBox, { backgroundColor: '#f1f5f9' }]}>
              <Text style={styles.resultNum}>{accuracy}%</Text>
              <Text style={styles.resultLabel}>Aniqlik</Text>
            </View>
          </View>

          {unknownWords.length > 0 && (
            <Pressable style={styles.retryBtn} onPress={retryUnknown}>
              <Text style={styles.primaryBtnText}>
                Bilmaganlarni qayta takrorlash ({unknownWords.length})
              </Text>
            </Pressable>
          )}
          <Pressable style={styles.primaryBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.primaryBtnText}>To&apos;plamga qaytish</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const progress = Math.round((index / queue.length) * 100);
  const scaleX = flipAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.94, 1],
  });

  return (
    <View style={styles.root}>
      <View style={styles.progressSection}>
        <View style={styles.progressRow}>
          <Text style={styles.counter}>
            {index + 1} / {queue.length}
          </Text>
          <Text style={styles.scores}>
            Bildim: {knownCount} · Bilmadim: {unknownWords.length}
          </Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress}%` }]} />
        </View>
      </View>

      <Animated.View style={[styles.cardWrap, { transform: [{ scale: scaleX }] }]}>
        <Pressable
          style={[styles.flashcard, isFlipped && styles.flashcardBack]}
          onPress={toggleFlip}
        >
          <View style={styles.cardTop}>
            <Text style={styles.faceLabel}>
              {isFlipped ? 'ORQA TOMON · TARJIMA' : "OLD TOMON · SO'Z"}
            </Text>
            <Text style={styles.levelLabel}>Daraja {currentCard?.level}</Text>
          </View>

          <View style={styles.cardCenter}>
            <Text style={styles.cardText}>
              {isFlipped ? currentCard?.translation : currentCard?.term}
            </Text>
            {isFlipped && currentCard?.example ? (
              <Text style={styles.exampleText}>&ldquo;{currentCard.example}&rdquo;</Text>
            ) : null}
          </View>

          <Text style={styles.hint}>
            {isFlipped ? 'Natijani tanlang' : "Tarjimani ko'rish uchun bosing"}
          </Text>
        </Pressable>
      </Animated.View>

      {submitError && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{submitError}</Text>
        </View>
      )}

      <View style={styles.controls}>
        <Pressable
          style={[styles.ctrlBtn, styles.unknownBtn, isSubmitting && styles.disabled]}
          disabled={isSubmitting}
          onPress={() => void submitReview('unknown')}
        >
          <Ionicons name="thumbs-down" size={18} color={colors.danger} />
          <Text style={[styles.ctrlText, { color: colors.danger }]}>Bilmadim</Text>
        </Pressable>

        <Pressable
          style={[styles.ctrlBtn, styles.flipBtn, isSubmitting && styles.disabled]}
          disabled={isSubmitting}
          onPress={toggleFlip}
        >
          <Ionicons name="sync" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          style={[styles.ctrlBtn, styles.knownBtn, isSubmitting && styles.disabled]}
          disabled={isSubmitting}
          onPress={() => void submitReview('known')}
        >
          <Ionicons name="thumbs-up" size={18} color="#ffffff" />
          <Text style={[styles.ctrlText, { color: '#ffffff' }]}>Bildim</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: 16, justifyContent: 'space-between' },
  progressSection: { gap: 8 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between' },
  counter: { fontSize: 14, fontWeight: '700', color: colors.text },
  scores: { fontSize: 13, color: colors.textMuted },
  track: { height: 8, borderRadius: 99, backgroundColor: '#e2e8f0', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: 99 },
  cardWrap: { flex: 1, justifyContent: 'center', marginVertical: 20 },
  flashcard: {
    minHeight: 310,
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    justifyContent: 'space-between',
    elevation: 2,
  },
  flashcardBack: { backgroundColor: colors.primarySoft, borderColor: '#bfdbfe' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  faceLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
  levelLabel: { fontSize: 12, fontWeight: '700', color: colors.primary },
  cardCenter: { alignItems: 'center', gap: 12, paddingVertical: 16 },
  cardText: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center' },
  exampleText: {
    fontSize: 14,
    fontStyle: 'italic',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  hint: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  errorText: { color: colors.danger, fontSize: 13, textAlign: 'center' },
  controls: { flexDirection: 'row', gap: 10, paddingBottom: 12 },
  ctrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 15,
    borderRadius: 14,
  },
  unknownBtn: {
    flex: 1,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  flipBtn: {
    width: 56,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  knownBtn: { flex: 1, backgroundColor: colors.success },
  ctrlText: { fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  centerWrap: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 20 },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  summaryTitle: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
  summarySub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  resultRow: { flexDirection: 'row', gap: 10, width: '100%' },
  resultBox: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  resultNum: { fontSize: 22, fontWeight: '800', color: colors.text },
  resultLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  retryBtn: {
    width: '100%',
    backgroundColor: colors.warning,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
});
