import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getApiBaseUrl, updateApiBaseUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../lib/errors';
import { colors } from '../theme';

export function ProfileScreen() {
  const { user, updateProfile, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [reminderTime, setReminderTime] = useState(user?.reminderTime ?? '20:00');
  const [remindersEnabled, setRemindersEnabled] = useState(user?.remindersEnabled ?? true);
  const [saving, setSaving] = useState(false);
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());

  const handleSaveApiUrl = async () => {
    const updated = await updateApiBaseUrl(apiUrl);
    setApiUrl(updated);
    Alert.alert('Tayyor', `Server manzili yangilandi:\n${updated}`);
  };

  useEffect(() => {
    if (user) {
      setName(user.name);
      setReminderTime(user.reminderTime);
      setRemindersEnabled(user.remindersEnabled);
    }
  }, [user]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Diqqat', "Ism bo'sh bo'lmasligi kerak");
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime.trim())) {
      Alert.alert('Diqqat', "Eslatma vaqti HH:MM formatida bo'lishi kerak (masalan, 20:00)");
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        reminderTime: reminderTime.trim(),
        remindersEnabled,
      });
      Alert.alert('Tayyor', 'Profil sozlamalari saqlandi');
    } catch (err) {
      Alert.alert('Xatolik', extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.metaLabel}>Elektron pochta</Text>
        <Text style={styles.email}>{user?.email}</Text>

        <Text style={styles.label}>Ism</Text>
        <TextInput value={name} onChangeText={setName} style={styles.input} />

        <Text style={styles.label}>Kunlik eslatma vaqti (HH:MM)</Text>
        <TextInput
          value={reminderTime}
          onChangeText={setReminderTime}
          placeholder="20:00"
          style={styles.input}
        />

        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>Kunlik eslatmalar</Text>
            <Text style={styles.switchSub}>Navbatda so&apos;zlar bo&apos;lsa bildirishnoma yaratiladi</Text>
          </View>
          <Switch value={remindersEnabled} onValueChange={setRemindersEnabled} />
        </View>

        <Pressable
          style={[styles.primaryBtn, saving && styles.disabled]}
          disabled={saving}
          onPress={() => void handleSave()}
        >
          <Text style={styles.primaryText}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</Text>
        </Pressable>

        <Pressable style={styles.logoutBtn} onPress={() => void logout()}>
          <Text style={styles.logoutText}>Hisobdan chiqish</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Server API manzili (Cloudflare Tunnel)</Text>
        <TextInput
          value={apiUrl}
          onChangeText={setApiUrl}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="https://xxxx.trycloudflare.com/api"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        <Pressable style={styles.outlineBtn} onPress={() => void handleSaveApiUrl()}>
          <Text style={styles.outlineText}>Server manzilini yangilash</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  metaLabel: { fontSize: 12, color: colors.textMuted },
  email: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2, marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    marginBottom: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  switchText: { flex: 1 },
  switchTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  switchSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  logoutBtn: {
    marginTop: 12,
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.6 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  outlineText: { color: colors.text, fontWeight: '600', fontSize: 14 },
});
