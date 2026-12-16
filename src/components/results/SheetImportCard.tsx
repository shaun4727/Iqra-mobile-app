import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export interface PickedSheetFile {
  uri: string;
  name: string;
  mimeType?: string;
}

interface SheetImportCardProps {
  pickedFile: PickedSheetFile | null;
  onPickFile: () => void;
  onImport: (payload: {
    file: PickedSheetFile | null;
    googleSheetUrl: string;
    sheetName: string;
  }) => void;
  isImporting?: boolean;
}

export function SheetImportCard({
  pickedFile,
  onPickFile,
  onImport,
  isImporting = false,
}: SheetImportCardProps) {
  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [sheetName, setSheetName] = useState('');

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Excel (.xlsx) বা Google Sheet থেকে নম্বর ইমপোর্ট</Text>

      <TouchableOpacity style={styles.pickBtn} onPress={onPickFile} disabled={isImporting}>
        <Text style={styles.pickBtnText}>
          {pickedFile ? `ফাইল নির্বাচিত: ${pickedFile.name}` : '.xlsx / .csv ফাইল নির্বাচন করুন'}
        </Text>
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        placeholder="Public Google Sheet লিংক (ঐচ্ছিক, ফাইল না দিলে)"
        value={googleSheetUrl}
        onChangeText={setGoogleSheetUrl}
        autoCapitalize="none"
      />

      <TextInput
        style={styles.input}
        placeholder="Sheet ট্যাবের নাম (যেমন: class 6, class 1 EV)"
        value={sheetName}
        onChangeText={setSheetName}
      />

      <TouchableOpacity
        style={[styles.primaryBtn, isImporting && styles.disabledBtn]}
        disabled={isImporting}
        onPress={() =>
          onImport({
            file: pickedFile,
            googleSheetUrl: googleSheetUrl.trim(),
            sheetName: sheetName.trim(),
          })
        }
      >
        {isImporting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryBtnText}>ইমপোর্ট ও ফলাফল হিসাব করুন</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  title: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  pickBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#0F766E',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
  },
  pickBtnText: { fontSize: 13, fontWeight: '600', color: '#0F766E' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  primaryBtn: {
    backgroundColor: '#0F766E',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  disabledBtn: { opacity: 0.6 },
});