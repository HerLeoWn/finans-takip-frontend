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
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  const [activeSubTab, setActiveSubTab] = useState('calendar'); // 'calendar' | 'subscriptions'
  const [debtFilter, setDebtFilter] = useState('all'); // 'all' | 'card' | 'installment' | 'fixed'
  const [monthlyIncome, setMonthlyIncome] = useState('40000');
  const [editingIncome, setEditingIncome] = useState(false);

  // Gizli Abonelik Radari State'leri
  const [subscriptions, setSubscriptions] = useState([]);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subName, setSubName] = useState('');
  const [subPrice, setSubPrice] = useState('');
  const [subBillingDay, setSubBillingDay] = useState('15');
  const [subUsage, setSubUsage] = useState('high'); // 'high' | 'low' | 'cancel'

  React.useEffect(() => {
    AsyncStorage.getItem('@vexa_monthly_income').then((v) => {
      if (v) setMonthlyIncome(v);
    }).catch(() => {});
    AsyncStorage.getItem('@vexa_subscriptions').then((raw) => {
      if (raw) setSubscriptions(JSON.parse(raw));
    }).catch(() => {});
  }, []);

  const saveMonthlyIncome = (val) => {
    const clean = String(val || '').replace(/[^0-9.,]/g, '');
    setMonthlyIncome(clean);
    AsyncStorage.setItem('@vexa_monthly_income', clean).catch(() => {});
  };

  const persistSubscriptions = (nextList) => {
    setSubscriptions(nextList);
    AsyncStorage.setItem('@vexa_subscriptions', JSON.stringify(nextList)).catch(() => {});
  };

  const handleAddSubscription = () => {
    const priceNum = parseFloat(String(subPrice).replace(',', '.'));
    if (!subName.trim() || !priceNum || priceNum <= 0) {
      Alert.alert('Eksik Bilgi', 'Abonelik adı ve geçerli aylık tutar girin.');
      return;
    }
    const dayNum = Math.min(31, Math.max(1, parseInt(subBillingDay, 10) || 1));
    const nextItem = {
      id: String(Date.now()),
      name: subName.trim(),
      monthlyAmount: priceNum,
      billingDay: dayNum,
      usage: subUsage,
    };
    persistSubscriptions([nextItem, ...subscriptions]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setSubName('');
    setSubPrice('');
    setSubBillingDay('15');
    setSubUsage('high');
    setSubModalOpen(false);
  };

  const cycleSubscriptionUsage = (id) => {
    const order = ['high', 'low', 'cancel'];
    const updated = subscriptions.map((s) => {
      if (s.id !== id) return s;
      const nextIdx = (order.indexOf(s.usage || 'high') + 1) % order.length;
      return { ...s, usage: order[nextIdx] };
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    persistSubscriptions(updated);
  };

  const removeSubscription = (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    persistSubscriptions(subscriptions.filter((s) => s.id !== id));
  };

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

    const activeDebts = [...debts.filter((d) => !d.is_paid)].sort((a, b) =>
    toLocalIsoDate(a.due_date).localeCompare(toLocalIsoDate(b.due_date))
  );
  const paidDebts = debts.filter((d) => d.is_paid);

  const classifyDebtItem = (item) => {
    const t = String(item.title || '').toLocaleLowerCase('tr-TR');
    if (Number(item.total_installments || 1) > 1 || item.is_variable || t.includes('taksit')) return 'installment';
    if (t.includes('kart') || t.includes('bonus') || t.includes('maximum') || t.includes('world') || t.includes('axess') || t.includes('paraf') || t.includes('ekstre')) return 'card';
    return 'fixed';
  };

  const filteredActiveDebts = activeDebts.filter((item) => {
    if (debtFilter === 'all') return true;
    return classifyDebtItem(item) === debtFilter;
  });

  const getDueBadge = (dueIso) => {
    const todayStr = toLocalIsoDate(null);
    const t0 = new Date(todayStr + 'T00:00:00');
    const t1 = new Date(toLocalIsoDate(dueIso) + 'T00:00:00');
    const diffDays = Math.round((t1 - t0) / 86400000);
    if (diffDays < 0) return { label: Math.abs(diffDays) + ' gün gecikti', color: '#EF4444' };
    if (diffDays === 0) return { label: 'Bugün Son Gün', color: '#F59E0B' };
    if (diffDays <= 4) return { label: diffDays + ' gün kaldı', color: '#F59E0B' };
    return { label: diffDays + ' gün kaldı', color: '#10B981' };
  };

  const totalMonthlyDebt = activeDebts.reduce((acc, d) => acc + Number(d.amount || 0), 0);
  const totalMonthlySubs = subscriptions.reduce((acc, s) => acc + Number(s.monthlyAmount || 0), 0);
  const totalYearlySubs = totalMonthlySubs * 12;
  const lowUseYearlyWaste = subscriptions
    .filter((s) => s.usage === 'low' || s.usage === 'cancel')
    .reduce((acc, s) => acc + Number(s.monthlyAmount || 0) * 12, 0);

  const parsedIncome = parseFloat(String(monthlyIncome || '0').replace(',', '.')) || 0;
  const combinedObligations = totalMonthlyDebt + totalMonthlySubs;
  const netRemainingPower = Math.max(0, parsedIncome - combinedObligations);
  const obligationRatio = parsedIncome > 0 ? Math.min(100, Math.round((combinedObligations / parsedIncome) * 100)) : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: Math.max(insets.top + 14, 48), paddingBottom: 135 },
      ]}
    >
      {/* Başlık ve Ekle Butonu */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>TEK ÇATI ÖDEME & ABONELİK MERKEZİ</Text>
          <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>
            {activeSubTab === 'calendar' ? 'Borç & Ödeme Takvimi' : 'Gizli Abonelik Radarı'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addCircleBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            if (activeSubTab === 'calendar') {
              setNewDueDate(toLocalIsoDate(null));
              setAddCalOpen(false);
              setAddOpen(true);
            } else {
              setSubModalOpen(true);
            }
          }}
        >
          <Plus size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Üst Geçiş Çubuğu: Ödeme Takvimi vs Abonelik Radarı */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        <TouchableOpacity
          onPress={() => setActiveSubTab('calendar')}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: activeSubTab === 'calendar' ? colors.primary : colors.surface,
            borderWidth: 1,
            borderColor: activeSubTab === 'calendar' ? colors.primary : colors.border,
          }}
        >
          <Calendar size={15} color={activeSubTab === 'calendar' ? '#FFF' : colors.textSecondary} />
          <Text style={{ color: activeSubTab === 'calendar' ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '800' }}>
            Ödeme Takvimi ({activeDebts.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveSubTab('subscriptions')}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: activeSubTab === 'subscriptions' ? colors.primary : colors.surface,
            borderWidth: 1,
            borderColor: activeSubTab === 'subscriptions' ? colors.primary : colors.border,
          }}
        >
          <Repeat size={15} color={activeSubTab === 'subscriptions' ? '#FFF' : colors.textSecondary} />
          <Text style={{ color: activeSubTab === 'subscriptions' ? '#FFF' : colors.textSecondary, fontSize: 12, fontWeight: '800' }}>
            Abonelik Radarı ({subscriptions.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Maaş Sonrası Net Kalan Güç Kartı */}
      <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
            Bu Dönem Toplam Sabit Çıkış (Borç + Abonelik)
          </Text>
          <TouchableOpacity onPress={() => setEditingIncome(!editingIncome)}>
            <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '700' }}>
              {editingIncome ? 'Tamam' : 'Gelir: ' + formatMoney(parsedIncome) + ' ₺'}
            </Text>
          </TouchableOpacity>
        </View>

        {editingIncome && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <TextInput
              value={monthlyIncome}
              onChangeText={saveMonthlyIncome}
              keyboardType="numeric"
              placeholder="Aylık Net Gelir (₺)"
              placeholderTextColor={colors.textMuted}
              style={{
                flex: 1,
                backgroundColor: colors.background,
                color: colors.textPrimary,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                fontSize: 14,
                fontWeight: '700',
              }}
            />
          </View>
        )}

        <Text style={{ color: colors.textPrimary, fontSize: 26, fontWeight: '900', marginTop: 4 }}>
          {formatMoney(combinedObligations)} ₺
        </Text>

        {parsedIncome > 0 && (
          <View style={{ marginTop: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: '#10B981', fontSize: 11, fontWeight: '800' }}>
                💡 Maaş Sonrası Net Kalan Güç: {formatMoney(netRemainingPower)} ₺
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '700' }}>
                %{obligationRatio} sabit yük
              </Text>
            </View>
            <View style={{ height: 7, borderRadius: 4, backgroundColor: colors.background, overflow: 'hidden' }}>
              <View
                style={{
                  width: obligationRatio + '%',
                  height: '100%',
                  backgroundColor: obligationRatio > 70 ? '#EF4444' : obligationRatio > 45 ? '#F59E0B' : '#10B981',
                }}
              />
            </View>
          </View>
        )}
      </View>

      {activeSubTab === 'subscriptions' ? (
        <View style={{ marginTop: 4 }}>
          {/* Yıllık Abonelik Özeti */}
          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>
                  Aylık Abonelik Toplamı
                </Text>
                <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '900', marginTop: 2 }}>
                  {formatMoney(totalMonthlySubs)} ₺ / ay
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>
                  Yıllık Sessiz Maliyet
                </Text>
                <Text style={{ color: '#F59E0B', fontSize: 20, fontWeight: '900', marginTop: 2 }}>
                  {formatMoney(totalYearlySubs)} ₺ / yıl
                </Text>
              </View>
            </View>

            {lowUseYearlyWaste > 0 && (
              <View style={{ marginTop: 10, padding: 9, borderRadius: 10, backgroundColor: '#EF444418', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} color="#EF4444" />
                <Text style={{ color: '#FCA5A5', fontSize: 11, fontWeight: '700', flex: 1 }}>
                  Az kullanılan veya iptal adayı aboneliklerin yılda {formatMoney(lowUseYearlyWaste)} ₺ götürüyor!
                </Text>
              </View>
            )}
          </View>

          {subscriptions.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                Henüz kayıtlı aboneliğin yok. Sağ üstteki + butonundan Spotify, YouTube, iCloud, Netflix veya spor salonu gibi aylık ödemelerini ekleyerek yıllık maliyetini ve kullanım durumunu takip edebilirsin.
              </Text>
            </View>
          ) : (
            subscriptions.map((sub) => {
              const badgeMap = {
                high: { text: 'Sık Kullanıyorum', bg: '#10B98122', fg: '#10B981' },
                low: { text: 'Az Kullanıyorum', bg: '#F59E0B22', fg: '#F59E0B' },
                cancel: { text: 'İptal Adayı', bg: '#EF444422', fg: '#EF4444' },
              };
              const st = badgeMap[sub.usage || 'high'] || badgeMap.high;

              return (
                <View
                  key={sub.id}
                  style={[styles.debtCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '800' }}>{sub.name}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 2 }}>
                        Her ayın {sub.billingDay}. günü • Yıllık: {formatMoney(Number(sub.monthlyAmount) * 12)} ₺
                      </Text>
                    </View>
                    <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: '900' }}>
                      {formatMoney(sub.monthlyAmount)} ₺
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                    <TouchableOpacity
                      onPress={() => cycleSubscriptionUsage(sub.id)}
                      style={{ backgroundColor: st.bg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                    >
                      <Text style={{ color: st.fg, fontSize: 11, fontWeight: '800' }}>
                        {st.text} (Değiştir)
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => removeSubscription(sub.id)} style={{ padding: 6 }}>
                      <Trash2 size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      ) : (
        <>
          {/* Borç Kategori Filtreleri */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {[
              ['all', 'Tümü'],
              ['card', 'Kredi Kartı'],
              ['installment', 'Taksitli'],
              ['fixed', 'Sabit Ödeme'],
            ].map(([key, label]) => {
              const active = debtFilter === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => setDebtFilter(key)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 20,
                    marginRight: 8,
                    backgroundColor: active ? colors.accent : colors.surface,
                    borderWidth: 1,
                    borderColor: active ? colors.accent : colors.border,
                  }}
                >
                  <Text style={{ color: active ? '#0B0D11' : colors.textSecondary, fontSize: 11, fontWeight: '800' }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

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
