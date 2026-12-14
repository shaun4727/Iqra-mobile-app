import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radius, spacing } from '../../theme/tokens';

export interface PickerOption {
  id: string;
  title: string;
  subtitle?: string;
}

interface PickerModalProps {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selectedId: string;
  emptyText?: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function PickerModal({
  visible,
  title,
  options,
  selectedId,
  emptyText = 'কোনো তথ্য পাওয়া যায়নি।',
  onSelect,
  onClose,
}: PickerModalProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, anim]);

  const handleClose = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 130,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose}>
          <Animated.View style={[styles.backdrop, { opacity: anim }]} />
        </Pressable>

        <Animated.View
          style={[
            styles.card,
            {
              opacity: anim,
              transform: [
                {
                  scale: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1],
                  }),
                },
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [12, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable style={styles.closeBtn} onPress={handleClose}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.list} contentContainerStyle={{ gap: 8 }}>
            {options.map((opt) => {
              const active = opt.id === selectedId;
              return (
                <Pressable
                  key={opt.id}
                  style={[styles.option, active && styles.optionActive]}
                  onPress={() => {
                    onSelect(opt.id);
                    handleClose();
                  }}
                >
                  <Text style={[styles.optTitle, active && styles.optTitleActive]}>
                    {opt.title}
                  </Text>
                  {opt.subtitle ? (
                    <Text style={[styles.optSub, active && styles.optSubActive]}>
                      {opt.subtitle}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}

            {options.length === 0 ? (
              <Text style={styles.empty}>{emptyText}</Text>
            ) : null}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15, 23, 42, 0.38)' },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '72%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg + 4,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  list: { maxHeight: 340 },
  option: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
  },
  optionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  optTitleActive: { color: colors.textInverse },
  optSub: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  optSubActive: { color: colors.primaryBorder },
  empty: { textAlign: 'center', color: colors.textMuted, fontSize: 12, paddingVertical: 12 },
});