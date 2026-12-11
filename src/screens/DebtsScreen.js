import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { CheckCircle2, Plus, X, Coins, Calendar, Pencil, Trash2 } from 'lucide-react-native';
import { SPACING, RADIUS, TYPOGRAPHY } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import VexaCalendarPicker from '../components/VexaCalendarPicker';
import { getDebts, addDebt, updateDebt, deleteDebt, markDebtPaid, partialPayDebt, getCachedData } from '../services/api';

const formatDisplayDate = (isoStr) => {
  if (!isoStr) return 'Tarih Seç';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export default function DebtsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [debts, setDebts] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);

  const todayIso = new Date().toISOString().split('T')[0];
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDateIso, setDueDateIso] = useState(todayIso);
  const [installments, setInstallments] = useState('1');
  const [currentInst, setCurrentInst] = useState('1');
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [editDebt, setEditDebt] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDueDateIso, setEditDueDateIso] = useState(todayIso);
  const [editTotalInst, setEditTotalInst] = useState('1');
  const [editCurInst, setEditCurInst] = useState('1');
  const [editCalendarOpen, setEditCalendarOpen] = useState(false);

  const [partialModalDebt, setPartialModalDebt] = useState(null);
  const [partialAmount, setPartialAmount] = useState('');

  const loadDebts = async () => {
    const cached = await getCachedData('debts');
    if (cached) setDebts(cached);
    try {
      const res = await getDebts();
      setDebts(res || []);
    } catch (e) {}
  };

  useFocusEffect(
    useCallback(() => {
      loadDebts();
    }, [])
  );

  const handleAdd = async () => {
    const cleanAmt = parseFloat(String(amount).replace(',', '.'));
    if (!title.trim() || !cleanAmt || isNaN(cleanAmt)) {
      Alert.alert('Eksik Bilgi', 'Borç başlığı ve tutarını girin.');
      return;
    }
    try {
      await addDebt({
        title: title.trim(),
        amount: cleanAmt,
        due_date: dueDateIso,
        total_installments: parseInt(installments, 10) || 1,
        current_installment: parseInt(currentInst, 10) || 1,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTitle('');
      setAmount('');
      setCalendarOpen(false);
      setShowAddForm(false);
      loadDebts();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const openEditModal = (d) => {
    Haptics.selectionAsync();
    setEditDebt(d);
    setEditTitle(d.title);
    setEditAmount(String(d.amount));
    setEditDueDateIso(d.due_date_iso || todayIso);
    setEditTotalInst(String(d.total_installments || 1));
    setEditCurInst(String(d.current_installment || 1));
    setEditCalendarOpen(false);
  };

  const handleSaveEdit = async () => {
    const cleanAmt = parseFloat(String(editAmount).replace(',', '.'));
    if (!editTitle.trim() || !cleanAmt || isNaN(cleanAmt)) {
      Alert.alert('Eksik Bilgi', 'Başlık ve geçerli bir tutar girin.');
      return;
    }
    try {
      await updateDebt(editDebt.id, {
        title: editTitle.trim(),
        amount: cleanAmt,
        due_date: editDueDateIso,
        total_installments: parseInt(editTotalInst, 10) || 1,
        current_installment: parseInt(editCurInst, 10) || 1,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditDebt(null);
      loadDebts();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleDeleteDebt = (d) => {
    Alert.alert('Borcu Sil', `${d.title} kaydını silmek istediğine emin misin?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await deleteDebt(d.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          loadDebts();
        },
      },
    ]);
  };

  const handlePartialPay = async () => {
    const val = parseFloat(String(partialAmount).replace(',', '.'));
    if (!val || val <= 0) return;
    try {
      await partialPayDebt(partialModalDebt.id, val);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPartialModalDebt(null);
      setPartialAmount('');
      loadDebts();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 14, 48) }]}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>ÖDEME VE TAKSİT TAKVİMİ</Text>
          <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Yaklaşan Borçlar</Text>
        </View>
        <TouchableOpacity
          style={[styles.plusCircle, { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.selectionAsync();
            setShowAddForm(!showAddForm);
          }}
        >
          <Plus size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {showAddForm && (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>Yeni Ödeme veya Taksitli Borç</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
            placeholder="Örn: Halkbank Kredi Kartı"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Aylık Tutar (₺)"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
            <TouchableOpacity
              style={[styles.datePickerBtn, { flex: 1.1, backgroundColor: colors.background, borderColor: colors.primary }]}
              onPress={() => {
                Haptics.selectionAsync();
                setCalendarOpen(!calendarOpen);
              }}
            >
              <Calendar size={15} color={colors.primary} />
              <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
                {formatDisplayDate(dueDateIso)}
              </Text>
            </TouchableOpacity>
          </View>

          {calendarOpen && (
            <VexaCalendarPicker
              selectedDateIso={dueDateIso}
              onSelectDate={(iso) => {
                setDueDateIso(iso);
                setCalendarOpen(false);
              }}
            />
          )}

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Kaçıncı Taksit</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                keyboardType="numeric"
                value={currentInst}
                onChangeText={setCurrentInst}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Toplam Taksit</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                keyboardType="numeric"
                value={installments}
                onChangeText={setInstallments}
              />
            </View>
          </View>
          <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleAdd}>
            <Text style={styles.primaryBtnText}>Takvime Ekle</Text>
          </TouchableOpacity>
        </View>
      )}

      {debts.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
            Aktif borç veya taksit kaydın bulunmuyor. Sağ üstteki + butonuna basarak ekleyebilirsin.
          </Text>
        </View>
      ) : (
        debts.map((d) => {
          const remaining = Math.max(0, parseFloat(d.amount) - parseFloat(d.paid_amount || 0));
          return (
            <View key={d.id} style={[styles.debtCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.debtTop}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>{d.title}</Text>
                    {d.total_installments > 1 && (
                      <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
                        <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '800' }}>
                          {d.current_installment}/{d.total_installments} Taksit
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
                    <Calendar size={13} color={colors.primary} />
                    <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                      {d.formattedDate} ({d.daysLeft} gün kaldı)
                    </Text>
                  </View>
                </View>

                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '800' }}>
                    {remaining.toLocaleString('tr-TR')} ₺
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity onPress={() => openEditModal(d)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Pencil size={15} color={colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteDebt(d)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Trash2 size={15} color={colors.warning} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.bottomRow}>
                <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600', flex: 1 }}>
                  Haftalık ayrılacak:{' '}
                  <Text style={{ color: colors.primary, fontWeight: '800' }}>
                    {Number(d.weeklyAllocation || d.weeklySaveNeeded || 0).toLocaleString('tr-TR')} ₺
                  </Text>
                </Text>

                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    style={[styles.miniPillBtn, { backgroundColor: colors.surfaceAlt }]}
                    onPress={() => {
                      setPartialModalDebt(d);
                      setPartialAmount('');
                    }}
                  >
                    <Coins size={13} color={colors.textPrimary} />
                    <Text style={{ color: colors.textPrimary, fontSize: 11, fontWeight: '700' }}>Parça Öde</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.miniPillBtn, { backgroundColor: colors.accentSoft }]}
                    onPress={async () => {
                      await markDebtPaid(d.id);
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      loadDebts();
                    }}
                  >
                    <CheckCircle2 size={13} color={colors.accent} />
                    <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '700' }}>Tamamla</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })
      )}

      {/* Borç Düzenleme Modalı (Takvim doğrudan içinde açılır, arkada kalmaz) */}
      <Modal visible={!!editDebt} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView style={[styles.modalBox, { backgroundColor: colors.surface, maxHeight: '90%' }]} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Borç / Ekstre Düzenle</Text>
              <TouchableOpacity onPress={() => setEditDebt(null)}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Borç / Kart Adı</Text>
            <TextInput
              style={[styles.input, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              value={editTitle}
              onChangeText={setEditTitle}
            />

            <View style={[styles.row, { marginBottom: 8 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Güncel Tutar (₺)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  keyboardType="numeric"
                  value={editAmount}
                  onChangeText={setEditAmount}
                />
              </View>
              <View style={{ flex: 1.1 }}>
                <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Son Ödeme Tarihi</Text>
                <TouchableOpacity
                  style={[styles.datePickerBtn, { backgroundColor: colors.background, borderColor: colors.primary }]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setEditCalendarOpen(!editCalendarOpen);
                  }}
                >
                  <Calendar size={15} color={colors.primary} />
                  <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
                    {formatDisplayDate(editDueDateIso)}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {editCalendarOpen && (
              <VexaCalendarPicker
                selectedDateIso={editDueDateIso}
                onSelectDate={(iso) => {
                  setEditDueDateIso(iso);
                  setEditCalendarOpen(false);
                }}
              />
            )}

            <View style={[styles.row, { marginBottom: 14 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Mevcut Taksit</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  keyboardType="numeric"
                  value={editCurInst}
                  onChangeText={setEditCurInst}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Toplam Taksit</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  keyboardType="numeric"
                  value={editTotalInst}
                  onChangeText={setEditTotalInst}
                />
              </View>
            </View>

            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary, marginBottom: 24 }]} onPress={handleSaveEdit}>
              <Text style={styles.primaryBtnText}>Değişiklikleri Kaydet</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Parça Öde Modalı */}
      <Modal visible={!!partialModalDebt} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>{partialModalDebt?.title}</Text>
              <TouchableOpacity onPress={() => setPartialModalDebt(null)}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>Ne kadarlık kısmını ödediniz?</Text>
            <TextInput
              style={[styles.input, { marginTop: 12, fontSize: 18, fontWeight: '800', backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Tutar (₺)"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={partialAmount}
              onChangeText={setPartialAmount}
            />
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 16, marginBottom: 14 }]}
              onPress={handlePartialPay}
            >
              <Text style={styles.primaryBtnText}>Ödemeyi İşle</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.lg, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  plusCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  card: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: SPACING.lg, gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  miniLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 12, fontSize: 14 },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: RADIUS.sm,
    padding: 12,
  },
  primaryBtn: { paddingVertical: 14, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  debtCard: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 12 },
  debtTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  miniPillBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 99 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  modalBox: { borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, padding: SPACING.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
});
