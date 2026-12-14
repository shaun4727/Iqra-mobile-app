import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../../theme/tokens';

interface SelectFieldProps {
  label: string;
  value: string;
  meta?: string;
  onPress: () => void;
}

export function SelectField({ label, value, meta, onPress }: SelectFieldProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.box, pressed && styles.boxPressed]}
      onPress={onPress}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      <Text style={styles.chevron}>▾</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  boxPressed: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  label: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  value: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
  meta: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  chevron: { fontSize: 16, fontWeight: '700', color: colors.primary },
});