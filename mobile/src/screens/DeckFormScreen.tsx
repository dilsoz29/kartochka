import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createDeckApi, getDeckApi, updateDeckApi } from '../api/endpoints';
import { LoadingView } from '../components/States';
import { extractApiError } from '../lib/errors';
import type { AppStackParamList } from '../navigation/types';
import { colors, PRESET_DECK_COLORS } from '../theme';
import { DECK_CATEGORIES, type DeckCategory } from '../types/api';

type Props = NativeStackScreenProps<AppStackParamList, 'DeckForm'>;

export function DeckFormScreen({ route, navigation }: Props) {
  const deckId = route.params?.deckId;
  const isEdit = typeof deckId === 'number';
  const qc = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DeckCategory>('Ingliz tili');
  const [dailyGoal, setDailyGoal] = useState('15');
  const [reminderTime, setReminderTime] = useState('20:00');
  const [color, setColor] = useState<string>(PRESET_DECK_COLORS[0]);

  const deckQuery = useQuery({
    queryKey: ['deck', deckId],
    queryFn: () => getDeckApi(deckId!),
    enabled: isEdit,
  });

  useEffect(() => {
    if (deckQuery.data) {
      setTitle(deckQuery.data.title);
      setDescription(deckQuery.data.description);
      const validCat = DECK_CATEGORIES.includes(deckQuery.data.category as DeckCategory)
        ? (deckQuery.data.category as DeckCategory)
        : 'Boshqa';
      setCategory(validCat);
      setDailyGoal(String(deckQuery.data.dailyGoal));
      setReminderTime(deckQuery.data.reminderTime);
      setColor(deckQuery.data.color);
    }
  }, [deckQuery.data]);

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        dailyGoal: Math.min(200, Math.max(1, Number(dailyGoal) || 15)),
        reminderTime: /^\d{2}:\d{2}$/.test(reminderTime.trim()) ? reminderTime.trim() : '20:00',
        color,
      };
      return isEdit ? updateDeckApi(deckId!, payload) : createDeckApi(payload);
    },
    onSuccess: (saved) => {
      void qc.invalidateQueries({ queryKey: ['decks'] });
      void qc.invalidateQueries({ queryKey: ['deck', saved.id] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
      navigation.goBack();
    },
    onError: (err) => Alert.alert('Xatolik', extractApiError(err)),
  });

  if (isEdit && deckQuery.isLoading) {
    return <LoadingView />;
  }

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Diqqat', "To'plam nomini kiriting");
      return;
    }
    mutation.mutate();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.label}>To&apos;plam nomi</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Masalan: IELTS Essential"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.label}>Tavsif</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Qisqacha izoh..."
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={3}
          style={[styles.input, styles.textArea]}
        />

        <Text style={styles.label}>Kategoriya</Text>
        <View style={styles.chips}>
          {DECK_CATEGORIES.map((cat) => (
            <Pressable
              key={cat}
              style={[styles.chip, category === cat && styles.chipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Kunlik maqsad</Text>
            <TextInput
              value={dailyGoal}
              onChangeText={setDailyGoal}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Eslatma (HH:MM)</Text>
            <TextInput
              value={reminderTime}
              onChangeText={setReminderTime}
              placeholder="20:00"
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.label}>Rang</Text>
        <View style={styles.colorsRow}>
          {PRESET_DECK_COLORS.map((hex) => (
            <Pressable
              key={hex}
              onPress={() => setColor(hex)}
              style={[
                styles.swatch,
                { backgroundColor: hex },
                color.toLowerCase() === hex && styles.swatchActive,
              ]}
            />
          ))}
        </View>

        <Pressable
          style={[styles.saveBtn, mutation.isPending && styles.disabled]}
          disabled={mutation.isPending}
          onPress={handleSave}
        >
          <Text style={styles.saveText}>
            {mutation.isPending ? 'Saqlanmoqda...' : isEdit ? 'Saqlash' : "To'plam yaratish"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  textArea: { minHeight: 78, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  colorsRow: { flexDirection: 'row', gap: 12, marginTop: 4, marginBottom: 20 },
  swatch: { width: 34, height: 34, borderRadius: 10 },
  swatchActive: { borderWidth: 3, borderColor: colors.text },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.6 },
});
