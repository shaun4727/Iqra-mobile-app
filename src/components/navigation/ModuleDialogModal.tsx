import type { Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
    Animated,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { colors, radius, spacing } from '../../theme/tokens';

export interface NavEntry {
  key: string;
  label: string;
  description: string;
  href: Href;
  matchPath: string;
}

interface ModuleDialogModalProps {
  visible: boolean;
  items: NavEntry[];
  isRouteActive: (matchPath: string) => boolean;
  onSelect: (href: Href) => void;
  onClose: () => void;
}

export function ModuleDialogModal({
  visible,
  items,
  isRouteActive,
  onSelect,
  onClose,
}: ModuleDialogModalProps) {
  const isClosingRef = useRef(false);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const panelTranslateY = useRef(new Animated.Value(16)).current;
  const panelScale = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    if (visible) {
      isClosingRef.current = false;
      backdropOpacity.setValue(0);
      panelTranslateY.setValue(16);
      panelScale.setValue(0.96);

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(panelTranslateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 22,
          stiffness: 250,
          mass: 0.8,
        }),
        Animated.spring(panelScale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 22,
          stiffness: 250,
          mass: 0.8,
        }),
      ]).start();
    }
  }, [visible, backdropOpacity, panelTranslateY, panelScale]);

  const animateClose = (afterClose?: () => void) => {
    if (!visible) {
      afterClose?.();
      return;
    }
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(panelTranslateY, {
        toValue: 10,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(panelScale, {
        toValue: 0.97,
        duration: 130,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosingRef.current = false;
      onClose();
      afterClose?.();
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => animateClose()}
    >
      <View style={styles.dialogOverlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => animateClose()}
        >
          <Animated.View style={[styles.scrim, { opacity: backdropOpacity }]} />
        </Pressable>

        <Animated.View
          style={[
            styles.dialogCard,
            {
              opacity: backdropOpacity,
              transform: [
                { translateY: panelTranslateY },
                { scale: panelScale },
              ],
            },
          ]}
        >
          <View style={styles.dialogHeader}>
            <View>
              <Text style={styles.dialogTitle}>মডিউলসমূহ</Text>
              <Text style={styles.dialogSubtitle}>
                যেকোনো মডিউল নির্বাচন করুন
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.closeIconBtn,
                pressed && styles.closeIconBtnPressed,
              ]}
              onPress={() => animateClose()}
              accessibilityRole="button"
              accessibilityLabel="ডায়ালগ বন্ধ করুন"
            >
              <Text style={styles.closeIconText}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.itemsGrid}>
            {items.map((item) => {
              const active = isRouteActive(item.matchPath);
              return (
                <Pressable
                  key={item.key}
                  style={({ pressed }) => [
                    styles.navCard,
                    active && styles.navCardActive,
                    pressed && styles.navCardPressed,
                  ]}
                  onPress={() => animateClose(() => onSelect(item.href))}
                >
                  <View style={styles.navCardHead}>
                    <Text
                      style={[
                        styles.navCardTitle,
                        active && styles.navCardTitleActive,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {active ? <View style={styles.activeDot} /> : null}
                  </View>
                  <Text
                    style={[
                      styles.navCardDesc,
                      active && styles.navCardDescActive,
                    ]}
                    numberOfLines={1}
                  >
                    {item.description}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dialogOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
    scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.38)',
  },
  dialogCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radius.lg + 6,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  dialogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dialogTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dialogSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeIconBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconBtnPressed: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
  closeIconText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    lineHeight: 16,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  navCard: {
    width: '48.4%',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md + 2,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    gap: 3,
  },
  navCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  navCardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  navCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  navCardTitleActive: {
    color: colors.textInverse,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.textInverse,
  },
  navCardDesc: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  navCardDescActive: {
    color: colors.primaryBorder,
  },
});