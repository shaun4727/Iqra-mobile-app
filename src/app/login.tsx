import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ForgotPasswordModal } from '../components/auth/ForgotPasswordModal';
import { useAuthStore } from '../store/auth.store';
import { colors, radius, spacing } from '../theme/tokens';

type TextInputHandle = ComponentRef<typeof TextInput>;

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const passwordInputRef = useRef<TextInputHandle>(null);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleLogin = async () => {
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setErrorMsg('আইডি/ফোন নম্বর এবং পাসওয়ার্ড দিন।');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await login(cleanId, password);
      router.replace('/(app)');
    } catch (err) {
      if (isAxiosError(err)) {
        const serverMsg = (
          err.response?.data as { message?: string } | undefined
        )?.message;
        setErrorMsg(serverMsg ?? 'লগইন ব্যর্থ হয়েছে। তথ্য যাচাই করুন।');
      } else {
        setErrorMsg(
          'সার্ভারের সাথে সংযোগ করা যাচ্ছে না। নেটওয়ার্ক যাচাই করুন।',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              ইকরা মডেল একাডেমি • School Portal
            </Text>
          </View>

          <Text style={styles.title}>লগইন করুন</Text>
          <Text style={styles.subtitle}>
            Admin, Teacher অথবা Student আইডি/ফোন ও পাসওয়ার্ড দিয়ে প্রবেশ করুন
          </Text>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>User ID অথবা Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="যেমন: ADM-001, TCH-001, STD-2026-0001 বা 017..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            value={identifier}
            onChangeText={setIdentifier}
            onSubmitEditing={() => passwordInputRef.current?.focus()}
          />

          <View style={styles.passwordHeader}>
            <Text style={styles.label}>পাসওয়ার্ড / Password </Text>
            <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
              <Text style={styles.togglePwdText}>
                {showPassword ? 'লুকান' : 'দেখুন'}
              </Text>
            </Pressable>
          </View>

          <TextInput
            ref={passwordInputRef}
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => void handleLogin()}
          />

          <Pressable
            style={[styles.button, submitting && styles.buttonDisabled]}
            onPress={() => void handleLogin()}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color={colors.textInverse} />
            ) : (
              <Text style={styles.buttonText}>প্রবেশ করুন / Sign In </Text>
            )}
          </Pressable>

          <Pressable
            style={styles.forgotBtn}
            onPress={() => setForgotOpen(true)}
            hitSlop={8}
          >
            <Text style={styles.forgotText}>পাসওয়ার্ড ভুলে গেছেন? </Text>
          </Pressable>
        </View>
      </ScrollView>

      <ForgotPasswordModal
        visible={forgotOpen}
        initialIdentifier={identifier}
        onClose={() => setForgotOpen(false)}
        onResetSuccess={(resetId) => {
          setIdentifier(resetId);
          setPassword('');
          setErrorMsg(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    marginBottom: spacing.sm,
  },
  badgeText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.md,
    lineHeight: 19,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '500',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  togglePwdText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: colors.textInverse,
    fontSize: 15,
    fontWeight: '700',
  },
  forgotBtn: {
    marginTop: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    textAlign: 'center',
  },
});