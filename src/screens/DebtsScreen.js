import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  Plus,
  Calendar,
  Pencil,
  Trash2,
  CheckCircle2,
  X,
  Layers,
  CreditCard,
} from 'lucide-react-native';
import { SPACING, RADIUS, TYPOGRAPHY } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import VexaCalendarPicker from '../components/VexaCalendarPicker';
import { getDebts, addDebt, updateDebt, payDebt, deleteDebt, getCachedData } from '../services/api';

const formatMoney = (val) =>
  Number(val || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const toLocalIsoDate = (dateInput) => {
  if (!dateInput) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  const str = String(dateInput);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (isNaN(d.getTime())) return toLocalIsoDate(null);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatDisplayDate = (isoStr) => {
  const clean = toLocalIsoDate(isoStr);
  const [y, m, d] = clean.split('-');
  return `${d}.${m}.${y}`;
};

export default function DebtsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [debts, setDebts] = useState([]);

  // Yeni Borç Ekleme Modalı
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMode, setNewMode] = useState('fixed'); // 'fixed' | 'flexible'
  const [newAmount, setNewAmount] = useState('');
  const [newTotalInst, setNewTotalInst] = useState('1');
  const [newSchedule, setNewSchedule] = useState(['', '', '', '']);
  const [newDueDate, setNewDueDate] = useState(toLocalIsoDate(null));
  const [addCalOpen, setAddCalOpen] = useState(false);

  // Borç / Ekstre Düzenleme Modalı
  const [editDebt, setEditDebt] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMode, setEditMode] = useState('fixed'); // 'fixed' | 'flexible'
  const [editAmount, setEditAmount] = useState('');
  const [editDueDate, setEditDueDate] = useState(toLocalIsoDate(null));
  const [editCalOpen, setEditCalOpen] = useState(false);
  const [editCurInst, setEditCurInst] = useState('1');
  const [editTotInst, setEditTotInst] = useState('1');
  const [editSchedule, setEditSchedule] = useState(['', '', '', '']);

  const loadDebts = async () => {
    const cached = await getCachedData('debts');
    if (cached) setDebts(cached);
    try {
      const list = await getDebts();
      if (Array.isArray(list)) setDebts(list);
    } catch (e) {}
  };

  useFocusEffect(
    useCallback(() => {
      loadDebts();
    }, [])
  );

  // Esnek plan satır ekle/çıkar/güncelle yardımcı fonksiyonları
  const updateScheduleItem = (list, setList, idx, val) => {
    const copy = [...list];
    copy[idx] = val;
    setList(copy);
  };

  const addScheduleMonth = (list, setList) => {
    const lastVal = list[list.length - 1] || '';
    setList([...list, lastVal]);
  };

  const removeScheduleMonth = (list, setList, idx) => {
    if (list.length <= 1) return;
    setList(list.filter((_, i) => i !== idx));
  };

  // Yeni Borç Kaydet
  const handleCreateDebt = async () => {
    if (!newTitle.trim()) {
      Alert.alert('Eksik Bilgi', 'Borç veya kart adını girin.');
      return;
    }

    if (newMode === 'flexible') {
      const parsedPlan = newSchedule
        .map((s) => parseFloat(String(s).replace(',', '.')))
        .filter((n) => !isNaN(n) && n > 0);

      if (parsedPlan.length === 0) {
        Alert.alert('Eksik Plan', 'Esnek planda en az 1 ay için tutar girmelisiniz.');
        return;
      }

      try {
        await addDebt({
          title: newTitle.trim(),
          amount: parsedPlan[0],
          due_date: newDueDate,
          total_installments: parsedPlan.length,
          is_variable: true,
          monthly_schedule: parsedPlan,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setAddOpen(false);
        setNewTitle('');
        setNewSchedule(['', '', '', '']);
        loadDebts();
      } catch (err) {
        Alert.alert('Hata', err.message);
      }
      return;
    }

    const amt = parseFloat(String(newAmount).replace(',', '.'));
    if (!amt || amt <= 0) {
      Alert.alert('Eksik Bilgi', 'Geçerli bir tutar girin.');
      return;
    }

    try {
      await addDebt({
        title: newTitle.trim(),
        amount: amt,
        due_date: newDueDate,
        total_installments: Math.max(1, parseInt(newTotalInst, 10) || 1),
        is_variable: false,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAddOpen(false);
      setNewTitle('');
      setNewAmount('');
      setNewTotalInst('1');
      loadDebts();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  // Düzenleme Modalını Aç (Tarih ve varsa esnek planı koruyarak yükle)
  const openEditModal = (item) => {
    setEditDebt(item);
    setEditTitle(item.title || '');
    setEditDueDate(toLocalIsoDate(item.due_date));
    setEditCalOpen(false);
    setEditCurInst(String(item.current_installment || 1));
    setEditTotInst(String(item.total_installments || 1));

    const existingPlan = Array.isArray(item.monthly_schedule) ? item.monthly_schedule : [];
    if (existingPlan.length > 0) {
      setEditMode('flexible');
      setEditSchedule(existingPlan.map((v) => String(v)));
      setEditAmount(String(existingPlan[(item.current_installment || 1) - 1] || item.amount || ''));
    } else {
      setEditMode('fixed');
      setEditAmount(String(item.amount || ''));
      const count = Math.min(12, Math.max(2, Number(item.total_installments) || 4));
      const base = String(item.amount || '');
      setEditSchedule(Array.from({ length: count }, () => base));
    }
  };

  // Düzenlemeyi Kaydet
  const handleSaveEdit = async () => {
    if (!editTitle.trim()) {
      Alert.alert('Eksik Bilgi', 'Borç / Kart adı boş olamaz.');
      return;
    }

    const curInst = Math.max(1, parseInt(editCurInst, 10) || 1);

    if (editMode === 'flexible') {
      const parsedPlan = editSchedule
        .map((s) => parseFloat(String(s).replace(',', '.')))
        .filter((n) => !isNaN(n) && n > 0);

      if (parsedPlan.length === 0) {
        Alert.alert('Eksik Plan', 'En az 1 ay için tutar girin.');
        return;
      }

      const activeMonthAmount = parsedPlan[Math.min(curInst - 1, parsedPlan.length - 1)];

      try {
        await updateDebt(editDebt.id, {
          title: editTitle.trim(),
          amount: activeMonthAmount,
          due_date: editDueDate,
          current_installment: Math.min(curInst, parsedPlan.length),
          total_installments: parsedPlan.length,
          is_variable: true,
          monthly_schedule: parsedPlan,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setEditDebt(null);
        loadDebts();
      } catch (err) {
        Alert.alert('Hata', err.message);
      }
      return;
    }

    const amt = parseFloat(String(editAmount).replace(',', '.'));
    if (!amt || amt <= 0) {
      Alert.alert('Eksik Bilgi', 'Geçerli bir tutar girin.');
      return;
    }

    try {
      await updateDebt(editDebt.id, {
        title: editTitle.trim(),
        amount: amt,
        due_date: editDueDate,
        current_installment: curInst,
        total_installments: Math.max(curInst, parseInt(editTotInst, 10) || 1),
        is_variable: false,
        monthly_schedule: [],
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditDebt(null);
      loadDebts();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handlePay = async (item) => {
    try {
      await payDebt(item.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      loadDebts();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleDelete = (item) => {
    Alert.alert('Borcu Sil', `${item.title} kaydını silmek istiyor musun?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await deleteDebt(item.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          loadDebts();
        },
      },
    ]);
  };

  const activeDebts = debts.filter((d) => !d.is_paid);
  const totalMonthlyDebt = activeDebts.reduce((acc, d) => acc + Number(d.amount || 0), 0);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: Math.max(insets.top + 14, 48), paddingBottom: 135 },
      ]}
    >
      {/* Başlık ve Yeni Borç Butonu */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>ÖDEME VE TAKSİT TAKVİMİ</Text>
          <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Yaklaşan Borçlar</Text>
        </View>
        <TouchableOpacity
          style={[styles.addCircleBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            setNewDueDate(toLocalIsoDate(null));
            setAddCalOpen(false);
            setAddOpen(true);
          }}
        >
          <Plus size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Toplam Bu Ayki Borç Özeti */}
      <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
          Bu Dönem Ödenecek Toplam Borç
        </Text>
        <Text style={{ color: colors.textPrimary, fontSize: 28, fontWeight: '900', marginTop: 4 }}>
          {formatMoney(totalMonthlyDebt)} ₺
        </Text>
      </View>

      {/* Borç Kartları */}
      {activeDebts.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            Aktif borç veya taksit kaydın bulunmuyor. Sağ üstteki + butonundan sabit veya aydan aya değişen (4K-3K-2K-1K) esnek ödeme planı ekleyebilirsin.
          </Text>
        </View>
      ) : (
        activeDebts.map((item) => {
          const plan = Array.isArray(item.monthly_schedule) ? item.monthly_schedule : [];
          return (
            <View
              key={item.id}
              style={[styles.debtCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '900' }}>
                      {item.title}
                    </Text>
                    {plan.length > 0 && (
                      <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
                        <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '800' }}>
                          Esnek Plan ({item.current_installment}/{plan.length})
                        </Text>
                      </View>
                    )}
                  </View>

                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                    Son Ödeme: {formatDisplayDate(item.due_date)} • Taksit: {item.current_installment}/{item.total_installments}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
                    onPress={() => openEditModal(item)}
                  >
                    <Pencil size={15} color={colors.textPrimary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.iconBtn, { backgroundColor: colors.warningSoft }]}
                    onPress={() => handleDelete(item)}
                  >
                    <Trash2 size={15} color={colors.warning} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Esnek Aylık Plan Önizleme Şeridi (4K -> 3K -> 2K -> 1K) */}
              {plan.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 10 }}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {plan.map((amt, idx) => {
                    const stepNo = idx + 1;
                    const isCurrent = stepNo === Number(item.current_installment);
                    const isDone = stepNo < Number(item.current_installment);
                    return (
                      <View
                        key={idx}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: RADIUS.sm,
                          borderWidth: 1,
                          borderColor: isCurrent ? colors.primary : colors.border,
                          backgroundColor: isCurrent
                            ? colors.primarySoft
                            : isDone
                            ? colors.accentSoft
                            : colors.background,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '700',
                            color: isCurrent ? colors.primary : isDone ? colors.accent : colors.textMuted,
                          }}
                        >
                          {stepNo}. Ay {isDone ? '✓' : ''}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '800',
                            color: isCurrent ? colors.primary : colors.textPrimary,
                          }}
                        >
                          {formatMoney(amt)} ₺
                        </Text>
                      </View>
                    );
                  })}
                </ScrollView>
              )}

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: '600' }}>Bu Ay Ödenecek</Text>
                  <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '900' }}>
                    {formatMoney(item.amount)} ₺
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.payBtn, { backgroundColor: colors.accent }]}
                  onPress={() => handlePay(item)}
                >
                  <CheckCircle2 size={16} color="#FFF" />
                  <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '800' }}>Ödendi İşaretle</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      {/* YENİ BORÇ EKLEME MODALI */}
      <Modal visible={addOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Yeni Borç / Plan Ekle</Text>
                <TouchableOpacity onPress={() => setAddOpen(false)}>
                  <X size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.label, { color: colors.textSecondary }]}>Borç / Kart Adı</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Örn: Kuveyt Türk / Garanti"
                placeholderTextColor={colors.textMuted}
                value={newTitle}
                onChangeText={setNewTitle}
              />

              {/* Sabit vs Esnek Aylık Plan Seçici */}
              <View style={[styles.modeSwitch, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={[styles.modeBtn, newMode === 'fixed' && { backgroundColor: colors.primary }]}
                  onPress={() => setNewMode('fixed')}
                >
                  <CreditCard size={14} color={newMode === 'fixed' ? '#FFF' : colors.textSecondary} />
                  <Text style={{ color: newMode === 'fixed' ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '800' }}>
                    Sabit Tutar / Taksit
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeBtn, newMode === 'flexible' && { backgroundColor: colors.primary }]}
                  onPress={() => setNewMode('flexible')}
                >
                  <Layers size={14} color={newMode === 'flexible' ? '#FFF' : colors.textSecondary} />
                  <Text style={{ color: newMode === 'flexible' ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '800' }}>
                    Esnek Plan (4K-3K-2K)
                  </Text>
                </TouchableOpacity>
              </View>

              {newMode === 'fixed' ? (
                <View style={styles.row}>
                  <View style={{ flex: 1.3 }}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Aylık Tutar (₺)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      placeholder="Örn: 4000"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                      value={newAmount}
                      onChangeText={setNewAmount}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>Taksit Sayısı</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                      keyboardType="number-pad"
                      value={newTotalInst}
                      onChangeText={setNewTotalInst}
                    />
                  </View>
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>
                    Aylara Göre Borç Tutarları (Örn: 1. Ay 4000, 2. Ay 3000...)
                  </Text>
                  {newSchedule.map((val, idx) => (
                    <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[styles.monthTag, { backgroundColor: colors.primarySoft }]}>
                        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>{idx + 1}. Ay</Text>
                      </View>
                      <TextInput
                        style={[
                          styles.input,
                          { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary },
                        ]}
                        placeholder="Tutar (₺)"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                        value={val}
                        onChangeText={(txt) => updateScheduleItem(newSchedule, setNewSchedule, idx, txt)}
                      />
                      {newSchedule.length > 1 && (
                        <TouchableOpacity onPress={() => removeScheduleMonth(newSchedule, setNewSchedule, idx)}>
                          <X size={18} color={colors.warning} />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                  <TouchableOpacity
                    style={[styles.addMonthBtn, { borderColor: colors.primary }]}
                    onPress={() => addScheduleMonth(newSchedule, setNewSchedule)}
                  >
                    <Plus size={14} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>+ Yeni Ay Ekle</Text>
                  </TouchableOpacity>
                </View>
              )}

              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 6 }]}>İlk Son Ödeme Tarihi</Text>
              <TouchableOpacity
                style={[styles.dateBtn, { backgroundColor: colors.background, borderColor: colors.primary }]}
                onPress={() => setAddCalOpen(!addCalOpen)}
              >
                <Calendar size={16} color={colors.primary} />
                <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '800' }}>
                  {formatDisplayDate(newDueDate)}
                </Text>
              </TouchableOpacity>

              {addCalOpen && (
                <View style={{ marginTop: 8 }}>
                  <VexaCalendarPicker
                    selectedDateIso={newDueDate}
                    onSelectDate={(iso) => {
                      setNewDueDate(iso);
                      setAddCalOpen(false);
                    }}
                  />
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 16 }]}
                onPress={handleCreateDebt}
              >
                <Text style={styles.primaryBtnText}>Borç Planını Kaydet</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* BORÇ / EKSTRE DÜZENLEME MODALI (TARİH RESETLENMEZ + ESNEK PLAN DESTEKLİ) */}
      <Modal visible={!!editDebt} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Borç / Ekstre Düzenle</Text>
                <TouchableOpacity onPress={() => setEditDebt(null)}>
                  <X size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.label, { color: colors.textSecondary }]}>Borç / Kart Adı</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                value={editTitle}
                onChangeText={setEditTitle}
              />

              {/* Tarih Seçici (Inline Takvim — Asla Reset Atmaz) */}
              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 6 }]}>Son Ödeme Tarihi</Text>
              <TouchableOpacity
                style={[styles.dateBtn, { backgroundColor: colors.background, borderColor: colors.primary }]}
                onPress={() => setEditCalOpen(!editCalOpen)}
              >
                <Calendar size={16} color={colors.primary} />
                <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '800' }}>
                  {formatDisplayDate(editDueDate)}
                </Text>
              </TouchableOpacity>

              {editCalOpen && (
                <View style={{ marginTop: 8 }}>
                  <VexaCalendarPicker
                    selectedDateIso={editDueDate}
                    onSelectDate={(iso) => {
                      setEditDueDate(iso);
                      setEditCalOpen(false);
                    }}
                  />
                </View>
              )}

              {/* Sabit vs Esnek Aylık Plan Seçici */}
              <View style={[styles.modeSwitch, { backgroundColor: colors.background, borderColor: colors.border, marginTop: 10 }]}>
                <TouchableOpacity
                  style={[styles.modeBtn, editMode === 'fixed' && { backgroundColor: colors.primary }]}
                  onPress={() => setEditMode('fixed')}
                >
                  <Text style={{ color: editMode === 'fixed' ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '800' }}>
                    Sabit Tutar
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeBtn, editMode === 'flexible' && { backgroundColor: colors.primary }]}
                  onPress={() => setEditMode('flexible')}
                >
                  <Text style={{ color: editMode === 'flexible' ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '800' }}>
                    Esnek Aylık Plan (4K-3K-2K)
                  </Text>
                </TouchableOpacity>
              </View>

              {editMode === 'fixed' ? (
                <>
                  <Text style={[styles.label, { color: colors.textSecondary, marginTop: 6 }]}>Güncel Tutar (₺)</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                    keyboardType="decimal-pad"
                    value={editAmount}
                    onChangeText={setEditAmount}
                  />

                  <View style={[styles.row, { marginTop: 6 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { color: colors.textSecondary }]}>Mevcut Taksit</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                        keyboardType="number-pad"
                        value={editCurInst}
                        onChangeText={setEditCurInst}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { color: colors.textSecondary }]}>Toplam Taksit</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                        keyboardType="number-pad"
                        value={editTotInst}
                        onChangeText={setEditTotInst}
                      />
                    </View>
                  </View>
                </>
              ) : (
                <View style={{ gap: 8, marginTop: 6 }}>
                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { color: colors.textSecondary }]}>Aktif Ay (Kaçıncı Ay Ödeniyor)</Text>
                      <TextInput
                        style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                        keyboardType="number-pad"
                        value={editCurInst}
                        onChangeText={setEditCurInst}
                      />
                    </View>
                  </View>

                  <Text style={[styles.label, { color: colors.textSecondary }]}>
                    Her Ayın Borç Tutarı (Örn: 4000, 3000, 2000, 1000)
                  </Text>
                  {editSchedule.map((val, idx) => (
                    <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[styles.monthTag, { backgroundColor: colors.primarySoft }]}>
                        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>{idx + 1}. Ay</Text>
                      </View>
                      <TextInput
                        style={[
                          styles.input,
                          { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary },
                        ]}
                        placeholder="Tutar (₺)"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                        value={val}
                        onChangeText={(txt) => updateScheduleItem(editSchedule, setEditSchedule, idx, txt)}
                      />
                      {editSchedule.length > 1 && (
                        <TouchableOpacity onPress={() => removeScheduleMonth(editSchedule, setEditSchedule, idx)}>
                          <X size={18} color={colors.warning} />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                  <TouchableOpacity
                    style={[styles.addMonthBtn, { borderColor: colors.primary }]}
                    onPress={() => addScheduleMonth(editSchedule, setEditSchedule)}
                  >
                    <Plus size={14} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>+ Yeni Ay Ekle</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 16 }]}
                onPress={handleSaveEdit}
              >
                <Text style={styles.primaryBtnText}>Değişiklikleri Kaydet</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.lg },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  addCircleBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  summaryCard: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 14 },
  card: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 12 },
  debtCard: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 12 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, marginVertical: 12 },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalBox: {
    maxHeight: '88%',
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    paddingBottom: 34,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 5 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 12, fontSize: 14 },
  row: { flexDirection: 'row', gap: 10 },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: RADIUS.sm,
    padding: 3,
    borderWidth: 1,
    marginVertical: 8,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.sm - 2,
  },
  monthTag: {
    width: 60,
    paddingVertical: 12,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMonthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: 12,
  },
  primaryBtn: { paddingVertical: 15, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
});
