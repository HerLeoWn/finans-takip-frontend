import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2 } from 'lucide-react-native';
import { SPACING, RADIUS, TYPOGRAPHY } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { addTransaction } from '../services/api';

const EXPENSE_CATS = ['Yemek', 'Market', 'Ulaşım', 'Fatura', 'Sigara', 'Ivır Zıvır', 'Diğer'];
const INCOME_CATS = ['Maaş', 'Ek Gelir', 'Yatırım Getirisi', 'Diğer'];
const ACCOUNTS = ['Banka', 'Nakit', 'Kredi Kartı'];
const QUICK_AMOUNTS = [50, 100, 250, 500, 1000];

export default function TransactionsScreen({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState('expense');
  const [accountType, setAccountType] = useState('Banka');
  const [category, setCategory] = useState('Yemek');
  const [amount, setAmount] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const categories = type === 'expense' ? EXPENSE_CATS : INCOME_CATS;

  const handleQuickAdd = (addVal) => {
    Haptics.selectionAsync();
    const cur = parseFloat(String(amount).replace(',', '.')) || 0;
    setAmount(String(cur + addVal));
  };

  const handleSave = async () => {
    const val = parseFloat(String(amount).replace(',', '.'));
    if (!val || val <= 0) {
      Alert.alert('Hatalı Tutar', 'Lütfen geçerli bir tutar girin.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSubmitting(true);
    try {
      const res = await addTransaction({
        type,
        account_type: accountType,
        category,
        amount: val,
        quantity: parseInt(quantity, 10) || 1,
        note: note.trim(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAmount('');
      setQuantity('1');
      setNote('');

      if (res.habitAlert) {
        Alert.alert('Alışkanlık Limiti Uyarısı', res.habitAlert);
      } else {
        navigation.navigate('Özet');
      }
    } catch (err) {
      Alert.alert('Hata', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 16, 52), paddingBottom: 120 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>HIZLI KAYIT</Text>
        <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary, marginBottom: SPACING.lg }]}>
          Gelir / Gider Ekle
        </Text>

        <View style={[styles.typeRow, { backgroundColor: colors.surfaceAlt }]}>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'expense' && { backgroundColor: colors.warning }]}
            onPress={() => {
              setType('expense');
              setCategory('Yemek');
            }}
          >
            <ArrowUpRight size={16} color={type === 'expense' ? '#FFF' : colors.textSecondary} />
            <Text style={[styles.typeText, { color: type === 'expense' ? '#FFF' : colors.textSecondary }]}>
              Harcama (Gider)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'income' && { backgroundColor: colors.accent }]}
            onPress={() => {
              setType('income');
              setCategory('Maaş');
            }}
          >
            <ArrowDownLeft size={16} color={type === 'income' ? '#FFF' : colors.textSecondary} />
            <Text style={[styles.typeText, { color: type === 'income' ? '#FFF' : colors.textSecondary }]}>
              Para Girişi (Gelir)
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Hesap / Cüzdan</Text>
          <View style={styles.chipRow}>
            {ACCOUNTS.map((acc) => (
              <TouchableOpacity
                key={acc}
                style={[styles.chip, { flex: 1, alignItems: 'center', backgroundColor: accountType === acc ? colors.primary : colors.surfaceAlt }]}
                onPress={() => setAccountType(acc)}
              >
                <Text style={{ color: accountType === acc ? '#FFF' : colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                  {acc}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Kategori</Text>
          <View style={styles.chipRow}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, { backgroundColor: category === cat ? colors.primary : colors.surfaceAlt }]}
                onPress={() => setCategory(cat)}
              >
                <Text style={{ color: category === cat ? '#FFF' : colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 2 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tutar (₺)</Text>
              <TextInput
                style={[styles.input, { fontSize: 22, fontWeight: '800', backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="0,00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>
            {type === 'expense' && category === 'Sigara' && (
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Paket Adedi</Text>
                <TextInput
                  style={[styles.input, { fontSize: 18, fontWeight: '700', backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  keyboardType="numeric"
                  value={quantity}
                  onChangeText={setQuantity}
                />
              </View>
            )}
          </View>

          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((q) => (
              <TouchableOpacity
                key={q}
                style={[styles.quickChip, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => handleQuickAdd(q)}
              >
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>+{q} ₺</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Kısa Not (İsteğe Bağlı)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
            placeholder="İşlem açıklaması ekleyebilirsiniz"
            placeholderTextColor={colors.textMuted}
            value={note}
            onChangeText={setNote}
          />

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: type === 'expense' ? colors.primary : colors.accent }]}
            onPress={handleSave}
            disabled={submitting}
          >
            <CheckCircle2 size={18} color="#FFF" />
            <Text style={styles.saveText}>{submitting ? 'Kaydediliyor...' : 'İşlemi Kaydet'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.lg },
  typeRow: { flexDirection: 'row', borderRadius: RADIUS.md, padding: 4, marginBottom: SPACING.md },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: { fontSize: 13, fontWeight: '700' },
  card: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, gap: 10 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: RADIUS.full },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 13, fontSize: 15 },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  quickChip: { flex: 1, paddingVertical: 7, borderRadius: RADIUS.full, borderWidth: 1, alignItems: 'center' },
  saveBtn: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  saveText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
