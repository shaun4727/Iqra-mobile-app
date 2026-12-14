import { isAxiosError } from 'axios';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { apiClient } from '../../api/client';
import { colors, radius, spacing } from '../../theme/tokens';

interface ForgotPasswordModalProps {
  visible: boolean;
  initialIdentifier?: string;
  onClose: () => void;
  onResetSuccess?: (identifier: string) => void;
}

export function ForgotPasswordModal({
  visible,
  initialIdentifier = '',
  onClose,
  onResetSuccess,
}: ForgotPasswordModalProps) {
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setIdentifier(initialIdentifier);
      setPhone('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [visible, initialIdentifier]);

  const handleReset = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanId = identifier.trim();
    const cleanPhone = phone.trim();

    if (!cleanId || !cleanPhone || !newPassword) {
      setErrorMsg('User ID / Student Code, ফোন নম্বর এবং নতুন পাসওয়ার্ড দিন।');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মেলেনি।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/auth/forgot-password', {
        identifier: cleanId,
        phone: cleanPhone,
        newPassword,
      });

      const msg =
        (res.data as { message?: string } | undefined)?.message ??
        'পাসওয়ার্ড সফলভাবে রিসেট হয়েছে। এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।';
      setSuccessMsg(msg);
      onResetSuccess?.(cleanId);
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const serverMsg = (err.response?.data as { message?: string } | undefined)
          ?.message;
        if (status === 403) {
          setErrorMsg(
            'ADMIN অ্যাকাউন্টের জন্য Self-Service Forgot Password অনুমোদিত নয়।',
          );
        } else {
          setErrorMsg(
            serverMsg ?? 'তথ্য যাচাই করা যায়নি। সঠিক ID ও ফোন নম্বর দিন।',
          );
        }
      } else {
        setErrorMsg('সার্ভারের সাথে সংযোগ করা যাচ্ছে না। নেটওয়ার্ক যাচাই করুন।');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
          }}
          onPress={onClose}
        />

        <View style={styles.card}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>পাসওয়ার্ড রিসেট</Text>
              <Text style={styles.subtitle}>
                শিক্ষক ও শিক্ষার্থীদের জন্য (ADMIN ব্যতীত) • কোনো OTP লাগবে না
              </Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>User ID / Student Code</Text>
          <TextInput
            style={styles.input}
            placeholder="যেমন: STD-2026-0001 বা TCH-001"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            value={identifier}
            onChangeText={setIdentifier}
          />

          <Text style={styles.label}>ফোন নম্বর (শিক্ষার্থী বা অভিভাবকের)</Text>
          <TextInput
            style={styles.input}
            placeholder="যেমন: 01812345678"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            autoCapitalize="none"
            autoCorrect={false}
            value={phone}
            onChangeText={setPhone}
          />

          <Text style={styles.label}>নতুন পাসওয়ার্ড</Text>
          <TextInput
            style={styles.input}
            placeholder="অন্তত ৬ অক্ষর"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            value={newPassword}
            onChangeText={setNewPassword}
          />

          <Text style={styles.label}>নতুন পাসওয়ার্ড নিশ্চিত করুন</Text>
          <TextInput
            style={styles.input}
            placeholder="আবার নতুন পাসওয়ার্ড লিখুন"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            onSubmitEditing={() => void handleReset()}
          />

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {successMsg ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              style={styles.cancelBtn}
              onPress={onClose}
              disabled={submitting}
            >
              <Text style={styles.cancelText}>বন্ধ করুন</Text>
            </Pressable>

            <Pressable
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={() => void handleReset()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={colors.textInverse} />
              ) : (
                <Text style={styles.submitText}>পাসওয়ার্ড বদলান</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: spacing.sm + 4,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  successBox: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  successText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: spacing.xs,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  submitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    minWidth: 120,
    alignItems: 'center',
  },
  submitText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textInverse,
  },
});