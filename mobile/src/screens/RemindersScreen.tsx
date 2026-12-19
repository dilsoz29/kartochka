import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { listRemindersApi, markReminderReadApi } from '../api/endpoints';
import { EmptyView, ErrorView, LoadingView } from '../components/States';
import { extractApiError } from '../lib/errors';
import type { AppStackParamList } from '../navigation/types';
import { colors } from '../theme';

export function RemindersScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const qc = useQueryClient();

  const remindersQuery = useQuery({
    queryKey: ['reminders'],
    queryFn: listRemindersApi,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => markReminderReadApi(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['reminders'] }),
    onError: (err) => Alert.alert('Xatolik', extractApiError(err)),
  });

  if (remindersQuery.isLoading) return <LoadingView />;
  if (remindersQuery.isError) {
    return (
      <ErrorView
        message={extractApiError(remindersQuery.error)}
        onRetry={() => void remindersQuery.refetch()}
      />
    );
  }

  const reminders = remindersQuery.data?.data ?? [];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={remindersQuery.isRefetching}
          onRefresh={() => void remindersQuery.refetch()}
        />
      }
    >
      {reminders.length === 0 ? (
        <EmptyView
          icon="notifications-outline"
          title="Eslatmalar yo'q"
          description="Takrorlash navbati paydo bo'lganda bildirishnomalar shu yerda ko'rinadi."
        />
      ) : (
        reminders.map((item) => (
          <View key={item.id} style={[styles.card, !item.isRead && styles.cardUnread]}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.msg}>{item.message}</Text>
            <Text style={styles.date}>Sana: {item.dueDate}</Text>

            <View style={styles.actions}>
              {item.deckId ? (
                <Pressable
                  style={styles.outlineBtn}
                  onPress={() => navigation.navigate('Study', { deckId: item.deckId! })}
                >
                  <Text style={styles.outlineText}>Takrorlash</Text>
                </Pressable>
              ) : null}

              {item.isRead ? (
                <View style={styles.readTag}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={styles.readText}>O&apos;qilgan</Text>
                </View>
              ) : (
                <Pressable
                  style={styles.primaryBtn}
                  disabled={markReadMutation.isPending}
                  onPress={() => markReadMutation.mutate(item.id)}
                >
                  <Text style={styles.primaryText}>O&apos;qilgan</Text>
                </Pressable>
              )}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  cardUnread: { backgroundColor: colors.primarySoft, borderColor: '#bfdbfe' },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  msg: { fontSize: 14, color: colors.textSecondary },
  date: { fontSize: 12, color: colors.textMuted },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  outlineText: { fontSize: 13, fontWeight: '600', color: colors.text },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  primaryText: { fontSize: 13, fontWeight: '600', color: '#ffffff' },
  readTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  readText: { fontSize: 13, fontWeight: '600', color: colors.success },
});
