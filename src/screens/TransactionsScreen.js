import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Landmark,
  Banknote,
  CreditCard,
  CheckCircle2,
  Scale,
} from 'lucide-react-native';
import { SPACING, RADIUS, TYPOGRAPHY } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { addTransaction, getFunds, getCachedData } from '../services/api';

const EXPENSE_CATEGORIES = ['Yemek', 'Market', 'Ulaşım', 'Fatura', 'Sigara', 'İvır Zıvır', 'Giyim', 'Diğer'];
const INCOME_CATEGORIES = ['Maaş', 'Ek Gelir', 'Prim', 'Yatırım Getirisi', 'İade', 'Diğer'];

const ACCOUNTS = [
  { key: 'Banka', label: 'Vadesiz Hesap', Icon: Landmark },
  { key: 'Nakit', label: 'Nakit', Icon: Banknote },
  { key: 'Kredi Kartı', label: 'Kredi Kartı', Icon: CreditCard },
];

export default function TransactionsScreen({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState('expense');
  const [accountType, setAccountType] = useState('Banka');
  const [category, setCategory] = useState('Yemek');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  // Alım Gücü Dönüştürücüsü için canlı referans verileri
  const [referenceAssets, setReferenceAssets] = useState([]);
  const [monthlyIncome, setMonthlyIncome] = useState(40000);

  useEffect(() => {
    AsyncStorage.getItem('@vexa_monthly_income').then((v) => {
      const n = parseFloat(String(v || '').replace(',', '.'));
      if (n > 0) setMonthlyIncome(n);
    }).catch(() => {});

    (async () => {
      const cached = await getCachedData('funds');
      if (cached?.portfolio) setReferenceAssets(cached.portfolio);
      try {
        const res = await getFunds();
        if (res?.portfolio) setReferenceAssets(res.portfolio);
      } catch (e) {}
    })();
  }, []);

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handleQuickAdd = (val) => {
    Haptics.selectionAsync();
    const current = parseFloat(String(amount).replace(',', '.')) || 0;
    setAmount(String(current + val));
  };

  const handleSave = async () => {
    const parsed = parseFloat(String(amount).replace(',', '.'));
    if (!parsed || parsed <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir tutar girin.');
      return;
    }

    setLoading(true);
    try {
      await addTransaction({
        type,
        account_type: accountType,
        category,
        amount: parsed,
        note: note.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAmount('');
      setNote('');
      navigation.navigate('Özet');
    } catch (err) {
      Alert.alert('Hata', err.message);
    } finally {
      setLoading(false);
    }
  };

  const numericAmount = parseFloat(String(amount).replace(',', '.')) || 0;
  const incomeSharePct = monthlyIncome > 0 ? ((numericAmount / monthlyIncome) * 100).toFixed(1) : '0.0';
  const workHoursEq = monthlyIncome > 0 ? ((numericAmount / (monthlyIncome / 176))).toFixed(1) : '0.0';

  const validPricedAssets = (referenceAssets || []).filter(
    (a) => Number(a.current_price || a.avg_price || 0) > 0
  );
  const sampleAsset = validPricedAssets[0];
  const sampleUnits = sampleAsset
    ? (numericAmount / Number(sampleAsset.current_price || sampleAsset.avg_price)).toFixed(1)
    : null;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: Math.max(insets.top + 14, 48), paddingBottom: 135 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>HIZLI KAYIT</Text>
      <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary, marginBottom: 16 }]}>
        Gelir / Gider Kaydı
      </Text>

      {/* Üst Tür Seçici */}
      <View style={[styles.typeSegment, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.typeBtn, type === 'expense' && { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.selectionAsync();
            setType('expense');
            setCategory('Yemek');
          }}
        >
          <ArrowUpRight size={17} color={type === 'expense' ? '#FFF' : colors.textSecondary} />
          <Text style={{ color: type === 'expense' ? '#FFF' : colors.textSecondary, fontWeight: '800', fontSize: 13 }}>
            Harcama (Gider)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.typeBtn, type === 'income' && { backgroundColor: colors.accent }]}
          onPress={() => {
            Haptics.selectionAsync();
            setType('income');
            setCategory('Maaş');
          }}
        >
          <ArrowDownLeft size={17} color={type === 'income' ? '#FFF' : colors.textSecondary} />
          <Text style={{ color: type === 'income' ? '#FFF' : colors.textSecondary, fontWeight: '800', fontSize: 13 }}>
            Gelir Girişi
          </Text>
        </TouchableOpacity>
      </View>

      {/* Ana Form Kartı */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Kayıt Kanalı</Text>
        <View style={styles.accountRow}>
          {ACCOUNTS.map(({ key, label, Icon }) => {
            const active = accountType === key;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.accountCard,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.background,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setAccountType(key);
                }}
              >
                <Icon size={16} color={active ? colors.primary : colors.textSecondary} />
                <Text
                  style={{
                    color: active ? colors.primary : colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '800',
                    marginTop: 4,
                  }}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 6 }]}>Kategori</Text>
        <View style={styles.catGrid}>
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? colors.primary : colors.background,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setCategory(cat);
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{
                    color: active ? '#FFF' : colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 6 }]}>Tutar (₺)</Text>
        <View style={[styles.amountBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <TextInput
            style={[styles.amountInput, { color: colors.textPrimary }]}
            placeholder="0,00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <Text style={{ color: colors.textMuted, fontSize: 22, fontWeight: '800' }}>₺</Text>
        </View>

        {/* Alım Gücü Farkındalık Dönüştürücüsü */}
        {type === 'expense' && numericAmount > 0 && (
          <View
            style={{
              backgroundColor: colors.background,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Scale size={16} color={colors.accent} />
            <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '700', flex: 1, lineHeight: 16 }}>
              Alım Gücü Karşılığı: Yaklaşık <Text style={{ color: colors.textPrimary, fontWeight: '900' }}>{workHoursEq} saatlik</Text> emeğine (aylık gelirin <Text style={{ color: '#F59E0B', fontWeight: '900' }}>%{incomeSharePct}</Text>'i)
              {sampleAsset
                ? ` veya ≈ ${sampleUnits} adet ${String(sampleAsset.fund_code || sampleAsset.code).toUpperCase()} payına denk.`
                : ' denk.'}
            </Text>
          </View>
        )}

        <View style={styles.quickRow}>
          {[50, 100, 250, 500, 1000].map((val) => (
            <TouchableOpacity
              key={val}
              style={[styles.quickChip, { backgroundColor: colors.primarySoft }]}
              onPress={() => handleQuickAdd(val)}
            >
              <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>+{val} ₺</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 6 }]}>
          Kısa Not (İsteğe Bağlı)
        </Text>
        <TextInput
          style={[
            styles.noteInput,
            { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary },
          ]}
          placeholder="İşlem açıklaması ekleyebilirsiniz"
          placeholderTextColor={colors.textMuted}
          value={note}
          onChangeText={setNote}
        />

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: type === 'expense' ? colors.primary : colors.accent }]}
          onPress={handleSave}
          disabled={loading}
        >
          <CheckCircle2 size={18} color="#FFF" />
          <Text style={styles.saveBtnText}>{loading ? 'Kaydediliyor...' : 'Kaydı Tamamla'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.lg },
  typeSegment: {
    flexDirection: 'row',
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1,
    marginBottom: 16,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  card: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 10,
  },
  sectionLabel: { fontSize: 12, fontWeight: '700' },
  accountRow: { flexDirection: 'row', gap: 8 },
  accountCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    width: '23%',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 30,
    fontWeight: '900',
    paddingVertical: 6,
  },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  quickChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: 13,
    fontSize: 14,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADIUS.sm,
    marginTop: 6,
  },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
});
