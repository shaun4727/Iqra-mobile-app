import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type ExportKind = 'excel' | 'tabulation' | 'marksheet';

interface ExportActionsBarProps {
  onExport: (kind: ExportKind) => void;
  disabled?: boolean;
}

export function ExportActionsBar({ onExport, disabled = false }: ExportActionsBarProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>ফলাফল এক্সপোর্ট (Excel ও PDF টেমপ্লেট)</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.btn, styles.excelBtn, disabled && styles.disabled]}
          disabled={disabled}
          onPress={() => onExport('excel')}
        >
          <Text style={styles.btnText}>Excel (.xlsx)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.pdfBtn, disabled && styles.disabled]}
          disabled={disabled}
          onPress={() => onExport('tabulation')}
        >
          <Text style={styles.btnText}>Tabulation PDF</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.marksheetBtn, disabled && styles.disabled]}
          disabled={disabled}
          onPress={() => onExport('marksheet')}
        >
          <Text style={styles.btnText}>Marksheet PDF</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  title: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  row: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  excelBtn: { backgroundColor: '#15803D' },
  pdfBtn: { backgroundColor: '#1D4ED8' },
  marksheetBtn: { backgroundColor: '#7C3AED' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  disabled: { opacity: 0.5 },
});