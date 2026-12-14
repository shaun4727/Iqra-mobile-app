import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing } from '../../theme/tokens';

export interface AdmissionSlipData {
  studentCode?: string;
  initialPassword?: string;
  studentName?: string;
  receiptNo?: string;
  invoiceNo?: string;
}

export function AdmissionSlipCard({ slip }: { slip: AdmissionSlipData }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [slip, anim]);

  return (
    <Animated.View
      style={[
        styles.box,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [8, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Text style={styles.title}>ভর্তি সফল হয়েছে — লগইন ও রিসিট তথ্য</Text>
      <Text style={styles.line}>শিক্ষার্থী: {slip.studentName}</Text>
      {slip.studentCode ? <Text style={styles.line}>Student ID: {slip.studentCode}</Text> : null}
      {slip.initialPassword ? (
        <Text style={styles.line}>Initial Password: {slip.initialPassword}</Text>
      ) : null}
      {slip.receiptNo ? <Text style={styles.line}>Receipt No: {slip.receiptNo}</Text> : null}
      {slip.invoiceNo ? <Text style={styles.line}>Invoice No: {slip.invoiceNo}</Text> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
    marginTop: 4,
  },
  title: { color: colors.success, fontSize: 13, fontWeight: '700', marginBottom: 2 },
  line: { color: colors.textPrimary, fontSize: 12, fontWeight: '600' },
});