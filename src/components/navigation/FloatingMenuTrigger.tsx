import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../../theme/tokens';

interface FloatingMenuTriggerProps {
  currentLabel: string;
  isOpen: boolean;
  onPress: () => void;
}

export function FloatingMenuTrigger({
  currentLabel,
  isOpen,
  onPress,
}: FloatingMenuTriggerProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bottomBar,
        { paddingBottom: Math.max(insets.bottom, spacing.sm) },
      ]}
    >
      <Pressable
        style={({ pressed }) => [
          styles.menuPill,
          isOpen && styles.menuPillOpen,
          pressed && styles.menuPillPressed,
        ]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="মেনু ডায়ালগ খুলুন"
      >
        <View style={styles.iconBars}>
          <View style={[styles.bar, styles.barShort]} />
          <View style={styles.bar} />
          <View style={[styles.bar, styles.barMedium]} />
        </View>
        <Text style={styles.menuPillLabel}>মেনু</Text>
        <View style={styles.currentTag}>
          <Text style={styles.currentTagText} numberOfLines={1}>
            {currentLabel}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomBar: {
    backgroundColor: colors.bg,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  menuPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  menuPillOpen: {
    borderColor: colors.primary,
  },
  menuPillPressed: {
    transform: [{ scale: 0.98 }],
  },
  iconBars: {
    width: 16,
    gap: 3.5,
    justifyContent: 'center',
  },
  bar: {
    height: 2,
    width: 16,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  barShort: {
    width: 10,
  },
  barMedium: {
    width: 13,
  },
  menuPillLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  currentTag: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: 110,
  },
  currentTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});