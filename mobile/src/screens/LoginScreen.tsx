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
import { Ionicons } from '@expo/vector-icons';
import { getApiBaseUrl, updateApiBaseUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../lib/errors';
import type { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());
  const [serverSaved, setServerSaved] = useState(false);

  const handleSaveServer = async () => {
    const updated = await updateApiBaseUrl(serverUrl);
    setServerUrl(updated);
    setServerSaved(true);
    setError(null);
  };

  const handleSubmit = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError('Email va parolni kiriting');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await login({ email: trimmedEmail, password });
    } catch (err) {
      setError(extractApiError(err, "Tizimga kirishda xatolik yuz berdi"));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('talaba@flashcards.uz');
    setPassword('Talaba123!');
    setError(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <View style={styles.brandIcon}>
            <Ionicons name="book" size={28} color="#ffffff" />
          </View>
          <Text style={styles.brandTitle}>So&apos;zlar</Text>
          <Text style={styles.brandSub}>Leitner tizimida lug&apos;at takrorlash</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Tizimga kirish</Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Text style={styles.label}>Elektron pochta</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="talaba@flashcards.uz"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />

          <Text style={styles.label}>Parol</Text>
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
            <Text style={styles.primaryBtnText}>{loading ? 'Kirilmoqda...' : 'Kirish'}</Text>
          </Pressable>

          <View style={styles.footer}>
            <Pressable onPress={fillDemo}>
              <Text style={styles.link}>Namuna hisobni to&apos;ldirish</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Register')}>
              <Text style={styles.secondaryLink}>Ro&apos;yxatdan o&apos;tish</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.serverWrap}>
          <Pressable
            onPress={() => {
              setShowServerConfig((prev) => !prev);
              setServerSaved(false);
            }}
          >
            <Text style={styles.serverToggle}>
              {showServerConfig ? 'Server sozlamasini yopish' : 'Server manzilini sozlash'}
            </Text>
          </Pressable>

          {showServerConfig && (
            <View style={styles.serverCard}>
              <Text style={styles.label}>API manzili (Cloudflare Tunnel)</Text>
              <TextInput
                value={serverUrl}
                onChangeText={(v) => {
                  setServerUrl(v);
                  setServerSaved(false);
                }}
                placeholder="https://xxxx.trycloudflare.com/api"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
              <Pressable style={styles.secondaryBtn} onPress={() => void handleSaveServer()}>
                <Text style={styles.secondaryBtnText}>
                  {serverSaved ? 'Manzil saqlandi ✓' : 'Manzilni saqlash'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brand: { alignItems: 'center', marginBottom: 24 },
  brandIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandTitle: { fontSize: 26, fontWeight: '800', color: colors.text },
  brandSub: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 16 },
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
    backgroundColor: colors.card,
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  link: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  secondaryLink: { color: colors.text, fontSize: 13, fontWeight: '600' },
  serverWrap: { marginTop: 16, alignItems: 'center' },
  serverToggle: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  serverCard: {
    width: '100%',
    marginTop: 10,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.text, fontWeight: '600', fontSize: 13 },
});
