import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../lib/errors';
import type { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail || password.length < 6) {
      setError("Ism, email va kamida 6 belgili parol kiriting");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await register({ name: trimmedName, email: trimmedEmail, password });
    } catch (err) {
      setError(extractApiError(err, "Ro'yxatdan o'tishda xatolik yuz berdi"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.heading}>Ro&apos;yxatdan o&apos;tish</Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Text style={styles.label}>Ismingiz</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Masalan: Aziz"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Elektron pochta</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="aziz@example.uz"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />

          <Text style={styles.label}>Parol (kamida 6 belgi)</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            style={styles.input}
          />

          <Pressable
            style={[styles.primaryBtn, loading && styles.disabled]}
            disabled={loading}
            onPress={() => void handleSubmit()}
          >
            <Text style={styles.primaryBtnText}>
              {loading ? 'Yaratilmoqda...' : 'Hisob yaratish'}
            </Text>
          </Pressable>

          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.link}>Allaqachon hisobingiz bormi? Kirish</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 16 },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderColor: '#fecdd3',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: colors.danger, fontSize: 13 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.text,
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.6 },
  backBtn: { marginTop: 18, alignItems: 'center' },
  link: { color: colors.primary, fontSize: 13, fontWeight: '600' },
});
