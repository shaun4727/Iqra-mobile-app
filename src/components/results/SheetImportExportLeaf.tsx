import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing } from '../../theme/tokens';

export interface PickedCsvFile {
  uri: string;
  name: string;
  mimeType?: string;
}

interface SheetImportExportLeafProps {
  importing: boolean;
  pickedCsv: PickedCsvFile | null;
  onPickCsv: () => void;
  onClearCsv: () => void;
  onImportSheet: (googleSheetUrl: string, sheetName: string) => void;
  onImportCsv: (file: PickedCsvFile) => void;
  onExport: (kind: 'excel' | 'tabulation' | 'marksheet') => void;
  disabled: boolean;
}

export function SheetImportExportLeaf({
  importing,
  pickedCsv,
  onPickCsv,
  onClearCsv,
  onImportSheet,
  onImportCsv,
  onExport,
  disabled,
}: SheetImportExportLeafProps) {
  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [sheetName, setSheetName] = useState('');

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>CSV / Google Sheet ইমপোর্ট ও রিপোর্ট এক্সপোর্ট</Text>

      <View style={styles.row}>
        <Pressable
          style={[styles.btn, styles.secondaryBtn, { flex: 1 }, importing && styles.disabled]}
          disabled={importing}
          onPress={onPickCsv}
        >
          <Text style={styles.secondaryBtnText} numberOfLines={1}>
            {pickedCsv ? `CSV: ${pickedCsv.name}` : '.csv ফাইল নির্বাচন'}
          </Text>
        </Pressable>

        {pickedCsv ? (
          <Pressable
            style={[styles.btn, styles.clearBtn, { paddingHorizontal: spacing.sm }]}
            disabled={importing}
            onPress={onClearCsv}
          >
            <Text style={styles.clearBtnText}>মুছুন</Text>
          </Pressable>
        ) : null}
      </View>

      {pickedCsv ? (
        <Pressable
          style={[styles.btn, styles.primaryBtn, (importing || disabled) && styles.disabled]}
          disabled={importing || disabled}
          onPress={() => onImportCsv(pickedCsv)}
        >
          {importing ? (
            <ActivityIndicator color={colors.textInverse} />
          ) : (
            <Text style={styles.primaryBtnText}>নির্বাচিত CSV ইমপোর্ট করুন</Text>
          )}
        </Pressable>
      ) : null}

      <TextInput
        style={styles.input}
        placeholder="Public Google Sheet URL"
        placeholderTextColor={colors.textMuted}
        value={googleSheetUrl}
        onChangeText={setGoogleSheetUrl}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Sheet Tab Name (যেমন: class 6, class 1 EV)"
        placeholderTextColor={colors.textMuted}
        value={sheetName}
        onChangeText={setSheetName}
      />

      <Pressable
        style={[styles.btn, styles.primaryBtn, (importing || disabled) && styles.disabled]}
        disabled={importing || disabled}
        onPress={() => onImportSheet(googleSheetUrl.trim(), sheetName.trim())}
      >
        {importing ? (
          <ActivityIndicator color={colors.textInverse} />
        ) : (
          <Text style={styles.primaryBtnText}>Google Sheet থেকে নম্বর ইমপোর্ট</Text>
        )}
      </Pressable>

      <View style={styles.row}>
        <Pressable
          style={[styles.btn, styles.secondaryBtn, { flex: 1 }, disabled && styles.disabled]}
          disabled={disabled}
          onPress={() => onExport('excel')}
        >
          <Text style={styles.secondaryBtnText}>Excel (.xlsx)</Text>
        </Pressable>
        <Pressable
          style={[styles.btn, styles.clearBtn, { flex: 1 }, disabled && styles.disabled]}
          disabled={disabled}
          onPress={() => onExport('tabulation')}
        >
          <Text style={styles.clearBtnText}>Tabulation PDF</Text>
        </Pressable>
        <Pressable
          style={[styles.btn, styles.secondaryBtn, { flex: 1 }, disabled && styles.disabled]}
          disabled={disabled}
          onPress={() => onExport('marksheet')}
        >
          <Text style={styles.secondaryBtnText}>Marksheet PDF</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.textPrimary,
  },
  btn: { borderRadius: radius.sm, paddingVertical: 11, alignItems: 'center' },
  primaryBtn: { backgroundColor: colors.primary },
  primaryBtnText: { color: colors.textInverse, fontSize: 13, fontWeight: '700' },
  secondaryBtn: { backgroundColor: colors.successSoft },
  secondaryBtnText: { color: colors.success, fontSize: 12, fontWeight: '700' },
  clearBtn: { backgroundColor: colors.warningSoft },
  clearBtnText: { color: colors.warning, fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm },
  disabled: { opacity: 0.6 },
});