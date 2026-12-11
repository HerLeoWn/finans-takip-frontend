import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
const ReactNativeWidget = (Platform.OS === 'android' && (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Constants.appOwnership !== 'expo')) ? require('react-native-android-widget').default : null;
import {
  SlidersHorizontal,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  CalendarClock,
  PieChart,
  Plus,
  X,
  ShieldCheck,
  Pencil,
  Trash2,
  Sun,
  Moon,
  LogOut,
  TrendingUp,
  HelpCircle,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { SPACING, RADIUS, TYPOGRAPHY } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import VexaLogo from '../components/VexaLogo';
const FinanceWidget = (Platform.OS === 'android' && (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Constants.appOwnership !== 'expo')) ? require('../widget/FinanceWidget').FinanceWidget : null;
import BackendPulseLoader from '../components/BackendPulseLoader';
import {
  getDashboard,
  getDebts,
  getSettings,
  saveSettings,
  addIncomeSource,
  deleteIncomeSource,
  updateTransaction,
  deleteTransaction,
  getCachedData,
} from '../services/api';
import InteractiveDonut from '../components/InteractiveDonut';

const WEEK_DAYS = [
  { label: 'Pzt', val: 1 },
  { label: 'Sal', val: 2 },
  { label: 'Çar', val: 3 },
  { label: 'Per', val: 4 },
  { label: 'Cum', val: 5 },
  { label: 'Cmt', val: 6 },
  { label: 'Paz', val: 0 },
];

export default function HomeScreen({ navigation, currentUser, onLogout, onRestartTour }) {
  const { isDark, colors, toggleTheme } = useTheme();
  const [data, setData] = useState(null);
  const [showAllTxs, setShowAllTxs] = useState(false);
  const [expandedTxId, setExpandedTxId] = useState(null);
  const [hideBalances, setHideBalances] = useState(false);
  const [heroExpanded, setHeroExpanded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@vexa_hide_balances').then((val) => {
      if (val === 'true') setHideBalances(true);
    }).catch(() => {});
  }, []);

  const toggleHideBalances = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setHideBalances((prev) => {
      const next = !prev;
      AsyncStorage.setItem('@vexa_hide_balances', String(next)).catch(() => {});
      return next;
    });
  };
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('Tümü');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [incomeSources, setIncomeSources] = useState([]);
  const [newIncTitle, setNewIncTitle] = useState('');
  const [newIncFreq, setNewIncFreq] = useState('monthly');
  const [newIncAmount, setNewIncAmount] = useState('');
  const [newIncPayDay, setNewIncPayDay] = useState('15');
  const [newIncDaysPerWeek, setNewIncDaysPerWeek] = useState('5');

  const [cigLimitInput, setCigLimitInput] = useState('1');
  const [foodLimitInput, setFoodLimitInput] = useState('2500');

  const [editItem, setEditItem] = useState(null);
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);

  const loadData = async () => {
    const cached = await getCachedData('dashboard');
    if (cached) {
      setData(cached);
      setInitialLoading(false);
    }
    try {
      const res = await getDashboard();
      setData(res);
      try {
        if (Platform.OS === 'android' && (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Constants.appOwnership !== 'expo') && ReactNativeWidget?.requestWidgetUpdate && FinanceWidget) {
          const totalWorth = Number(res.currentBalance || 0) + Number(res.wallets?.portfolio || 0);
          ReactNativeWidget.requestWidgetUpdate({
            widgetName: 'FinanceWidget',
            renderWidget: () => (
              <FinanceWidget
                balance={totalWorth}
                bankAndCash={Number(res.currentBalance || 0)}
                portfolio={Number(res.wallets?.portfolio || 0)}
                weeklySave={res.smartPlan?.recommendedWeeklySave || 0}
                nextDebtLabel={res.smartPlan?.nextDebtTitle ? String(res.smartPlan.nextDebtTitle).split(' ')[0] : 'Güncel'}
                updatedAt="Az önce"
              />
            ),
          });
        }
      } catch (wErr) {}
    } catch (err) {
      console.log('Dashboard yükleme hatası:', err.message);
    } finally {
      setInitialLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const openSettings = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const s = await getSettings();
      setIncomeSources(s.incomeSources || []);
      const cig = s.limits?.find((l) => l.category.toLowerCase() === 'sigara');
      const food = s.limits?.find((l) => l.category.toLowerCase() === 'yemek');
      if (cig?.daily_max_quantity) setCigLimitInput(String(cig.daily_max_quantity));
      if (food?.weekly_max_amount) setFoodLimitInput(String(food.weekly_max_amount));
    } catch (e) {}
    setSettingsOpen(true);
  };

  const handleAddIncomeSource = async () => {
    if (!newIncAmount || isNaN(Number(newIncAmount)) || Number(newIncAmount) <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir gelir tutarı girin.');
      return;
    }
    try {
      await addIncomeSource({
        title:
          newIncTitle.trim() ||
          (newIncFreq === 'daily' ? 'Günlük Kazanç' : newIncFreq === 'weekly' ? 'Haftalık Maaş' : 'Aylık Maaş'),
        frequency: newIncFreq,
        amount: parseFloat(newIncAmount),
        pay_day: parseInt(newIncPayDay, 10) || 1,
        days_per_week: parseInt(newIncDaysPerWeek, 10) || 5,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setNewIncTitle('');
      setNewIncAmount('');
      const s = await getSettings();
      setIncomeSources(s.incomeSources || []);
      loadData();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleRemoveIncomeSource = async (id) => {
    try {
      await deleteIncomeSource(id);
      Haptics.selectionAsync();
      const s = await getSettings();
      setIncomeSources(s.incomeSources || []);
      loadData();
    } catch (err) {}
  };

  const handleSaveSettings = async () => {
    try {
      await saveSettings({
        limits: [
          { category: 'Sigara', daily_max_quantity: parseInt(cigLimitInput, 10) || 1 },
          { category: 'Yemek', weekly_max_amount: parseFloat(foodLimitInput) || 2500 },
        ],
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSettingsOpen(false);
      loadData();
    } catch (e) {
      Alert.alert('Hata', e.message);
    }
  };

  const openEditModal = (item) => {
    Haptics.selectionAsync();
    setEditItem(item);
    setEditCategory(item.category);
    setEditAmount(String(item.amount));
    setEditNote(item.note || '');
  };

  const handleUpdateTx = async () => {
    if (!editAmount || isNaN(Number(editAmount))) return;
    try {
      await updateTransaction(editItem.id, {
        category: editCategory.trim() || editItem.category,
        amount: parseFloat(editAmount),
        quantity: editItem.quantity || 1,
        note: editNote.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditItem(null);
      loadData();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const confirmDeleteTx = async () => {
    if (!deleteConfirmItem) return;
    try {
      await deleteTransaction(deleteConfirmItem.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDeleteConfirmItem(null);
      loadData();
    } catch (err) {}
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (initialLoading && !data) {
    return <BackendPulseLoader statusText="VEXA verileri ve ödeme planı senkronize ediliyor..." />;
  }

  const formatMoney = (val) =>
    Number(val || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';

  const plan = data?.smartPlan;
  const breakdown = data?.monthlyBreakdown || [];
  const totalMonthExpense = data?.monthExpense || 0;
  const totalMonthIncome = data?.monthIncome || 0;
  const healthRatio = totalMonthIncome > 0 ? Math.min(100, Math.round((totalMonthExpense / totalMonthIncome) * 100)) : 0;

  const portfolioVal = Number(data?.wallets?.portfolio || 0);
  const netCashAndBank = Number(data?.currentBalance || 0);
  const totalNetWorth = netCashAndBank + portfolioVal;

  const allTxs = data?.recentTransactions || [];
  const filterCategories = ['Tümü', ...Array.from(new Set(allTxs.map((t) => t.category)))];
  const filteredTxs = selectedFilter === 'Tümü' ? allTxs : allTxs.filter((t) => t.category === selectedFilter);

  const formatFreqBadge = (src) => {
    if (src.frequency === 'daily') return `Günlük (Haftada ${src.days_per_week} gün)`;
    if (src.frequency === 'weekly') {
      const d = WEEK_DAYS.find((w) => w.val === Number(src.pay_day));
      return `Haftalık (Her ${d?.label || 'Cmt'})`;
    }
    return `Aylık (Her ayın ${src.pay_day}'i)`;
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <VexaLogo size={38} showWordmark={false} />
          <View>
            <Text style={[TYPOGRAPHY.caption, { color: colors.primary }]}>
              VEXA • {currentUser?.name?.toUpperCase() || 'KASA'}
            </Text>
            <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Finansal Özet</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => {
              Haptics.selectionAsync();
              toggleTheme();
            }}
          >
            {isDark ? <Sun size={18} color={colors.warning} /> : <Moon size={18} color={colors.primary} />}
          </TouchableOpacity>
          {onRestartTour && (
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => {
                Haptics.selectionAsync();
                onRestartTour();
              }}
            >
              <HelpCircle size={18} color={colors.accent} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={openSettings}
          >
            <SlidersHorizontal size={18} color={colors.primary} />
          </TouchableOpacity>
          {onLogout && (
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={onLogout}
            >
              <LogOut size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={[styles.balanceCard, { backgroundColor: colors.heroCardBg, borderColor: colors.border, borderWidth: 1 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[styles.balanceLabel, { color: '#CBD5E1' }]}>Toplam Varlık (Nakit + Banka + Portföy)</Text>
          {portfolioVal > 0 && (
            <TouchableOpacity
              style={styles.portfolioMiniTag}
              onPress={() => navigation.navigate('Portföy & Rapor')}
            >
              <TrendingUp size={12} color="#00B87C" />
              <Text style={styles.portfolioMiniTagText}>Portföy Aktif</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={[styles.balanceValue, { color: colors.heroText }]}>{formatMoney(totalNetWorth)}</Text>

        <View style={styles.walletStrip}>
          <View style={styles.walletCell}>
            <Text style={styles.walletCellLabel}>Banka</Text>
            <Text style={styles.walletCellVal}>{hideBalances ? '•••• ₺' : `${Number(data?.wallets?.bank || 0).toLocaleString('tr-TR')} ₺`}</Text>
          </View>
          <View style={styles.walletDivider} />
          <View style={styles.walletCell}>
            <Text style={styles.walletCellLabel}>Nakit</Text>
            <Text style={styles.walletCellVal}>{hideBalances ? '•••• ₺' : `${Number(data?.wallets?.cash || 0).toLocaleString('tr-TR')} ₺`}</Text>
          </View>
          <View style={styles.walletDivider} />
          <TouchableOpacity style={styles.walletCell} onPress={() => navigation.navigate('Portföy & Rapor')}>
            <Text style={[styles.walletCellLabel, { color: '#6EE7B7' }]}>Yatırım</Text>
            <Text style={[styles.walletCellVal, { color: '#00B87C' }]}>
              {hideBalances ? '•••• ₺' : `${portfolioVal.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ₺`}
            </Text>
          </TouchableOpacity>
          <View style={styles.walletDivider} />
          <View style={styles.walletCell}>
            <Text style={styles.walletCellLabel}>K. Kartı</Text>
            <Text style={[styles.walletCellVal, { color: '#FDA4AF' }]}>
              {hideBalances ? '•••• ₺' : `${hideBalances ? '•••• ₺' : `${Number(data?.wallets?.cardSpending || 0).toLocaleString('tr-TR')} ₺`}`}
            </Text>
          </View>
        </View>

        
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setHeroExpanded(!heroExpanded)}
          style={{
            marginTop: 10,
            paddingTop: 8,
            borderTopWidth: 1,
            borderTopColor: 'rgba(255,255,255,0.08)',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#94A3B8', fontSize: 11, fontWeight: '700' }}>
            {heroExpanded ? 'Bütçe Detayını Gizle' : 'Ay Sonu Tahmini & Haftalık Plan'}
          </Text>
          <Text style={{ color: '#00B87C', fontSize: 11, fontWeight: '800' }}>
            {heroExpanded ? 'Gizle' : 'Göster'}
          </Text>
        </TouchableOpacity>
        {heroExpanded && (
          <View style={{ marginTop: 8 }}>
<TouchableOpacity activeOpacity={0.85} style={styles.monthEndForecastBox} onPress={openSettings}>
          <Text style={styles.forecastLabel}>Ay Sonu Tahmini Eline Geçecek Para</Text>
          <Text style={styles.forecastValue}>{hideBalances ? '•••••• ₺' : formatMoney(data?.estimatedMonthEndCash)}</Text>
        </TouchableOpacity>

        <View style={styles.healthWrap}>
          <View style={styles.healthHeader}>
            <Text style={[styles.healthLabel, { color: '#CBD5E1' }]}>Bu Ay Harcama Oranı</Text>
            <Text style={styles.healthPercent}>%{healthRatio}</Text>
          </View>
          <View style={styles.healthTrack}>
            <View
              style={[
                styles.healthFill,
                { width: `${healthRatio}%`, backgroundColor: healthRatio > 85 ? colors.warning : colors.accent },
              ]}
            />
          </View>
        </View>

        <View style={styles.pillRow}>
          <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.pillText, { color: colors.accent }]}>
              Haftalık Harçlık: {formatMoney(plan?.safeToSpendWeekly)}
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: colors.warningSoft }]}>
            <Text style={[styles.pillText, { color: colors.warning }]}>
              Kenara Ayrılacak: {formatMoney(plan?.recommendedWeeklySave)}
            </Text>
          </View>
        </View>
          </View>
        )}
      </View>

      {plan?.nextDebt && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Borçlar')}
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 12,
            marginBottom: 14,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CalendarClock size={17} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.4 }}>
                SIRADAKİ ÖDEME
              </Text>
              <Text numberOfLines={2} style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '800', marginTop: 1 }}>
                {plan.nextDebt.title}
              </Text>
            </View>
          </View>

          <View style={{ alignItems: 'flex-end' }}>
            {plan.nextDebt.amount ? (
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '900' }}>
                {formatMoney(plan.nextDebt.amount)}
              </Text>
            ) : null}
            <View
              style={{
                backgroundColor: plan.nextDebt.daysLeft <= 3 ? colors.warningSoft : colors.primarySoft,
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 6,
                marginTop: 2,
              }}
            >
              <Text
                style={{
                  color: plan.nextDebt.daysLeft <= 3 ? colors.warning : colors.primary,
                  fontSize: 10,
                  fontWeight: '800',
                }}
              >
                {plan.nextDebt.daysLeft === 0 ? 'Bugün' : `${plan.nextDebt.daysLeft} gün kaldı`}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      )}

      <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.chartHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <PieChart size={18} color={colors.primary} />
            <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>Aylık Harcama Dağılımı</Text>
          </View>
          <Text style={[styles.chartHint, { color: colors.textMuted }]}>Dilime dokun</Text>
        </View>
        <InteractiveDonut data={breakdown} totalAmount={totalMonthExpense} />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>Son Hareketler</Text>
        <TouchableOpacity style={styles.addInlineBtn} onPress={() => navigation.navigate('İşlem Ekle')}>
          <Plus size={15} color={colors.accent} />
          <Text style={[styles.linkText, { color: colors.accent }]}>Yeni Ekle</Text>
        </TouchableOpacity>
      </View>

      {filterCategories.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }} contentContainerStyle={{ alignItems: "center" }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {filterCategories.map((cat) => {
              const active = selectedFilter === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.filterChip,
                    { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border },
                  ]}
                  onPress={() => setSelectedFilter(cat)}
                >
                  <Text style={[styles.filterChipText, { color: active ? '#FFF' : colors.textSecondary }]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
              <View key="bottomPadVexa" style={{ height: 40 }} />
    </ScrollView>
      )}

      {filteredTxs.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>Bu görünümde henüz işlem kaydı bulunmuyor.</Text>
        </View>
      ) : (
        (showAllTxs ? filteredTxs : filteredTxs.slice(0, 4)).map((item) => {
          const isIncome = item.type === 'income';
          return (
            <View key={item.id} style={[styles.txRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.txIcon, { backgroundColor: isIncome ? colors.accentSoft : colors.warningSoft }]}>
                {isIncome ? <ArrowDownLeft size={18} color={colors.accent} /> : <ArrowUpRight size={18} color={colors.warning} />}
              </View>
              <View style={styles.txInfo}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>
                    {item.category} {item.quantity > 1 ? `(${item.quantity} adet)` : ''}
                  </Text>
                  <View style={[styles.accBadge, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.accBadgeText, { color: colors.textSecondary }]}>
                      {item.account_type || 'Banka'}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.txDate, { color: colors.textMuted }]}>
                  {new Date(item.transaction_date).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {item.note ? ` • ${item.note}` : ''}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={[styles.txAmount, { color: isIncome ? colors.accent : colors.textPrimary }]}>
                  {isIncome ? '+' : '-'}{Number(item.amount).toLocaleString('tr-TR')} ₺
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity onPress={() => openEditModal(item)}>
                    <Pencil size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setDeleteConfirmItem(item)}>
                    <Trash2 size={14} color={colors.warning} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })
      )}

      {/* Gelir Planı & Limitler Modalı */}
      <Modal visible={settingsOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView style={[styles.modalBox, { backgroundColor: colors.surface, maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={20} color={colors.primary} />
                <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Gelir Planı & Limitler</Text>
              </View>
              <TouchableOpacity onPress={() => setSettingsOpen(false)}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginTop: 6 }]}>
              Maaş Türün Nedir? (Çoklu Gelir Ekleyebilirsin)
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2, marginBottom: 10 }}>
              Birden fazla gelir kaynağın varsa her birini ve yatış gününü ekle; ay sonu tahmini elinde olacak paran otomatik hesaplansın.
            </Text>

            {incomeSources.map((src) => (
              <View
                key={src.id}
                style={[styles.incomeSourceItem, { backgroundColor: colors.background, borderColor: colors.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13 }}>{src.title}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 11 }}>{formatFreqBadge(src)}</Text>
                </View>
                <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 14, marginRight: 10 }}>
                  {Number(src.amount).toLocaleString('tr-TR')} ₺
                </Text>
                <TouchableOpacity onPress={() => handleRemoveIncomeSource(src.id)}>
                  <Trash2 size={16} color={colors.warning} />
                </TouchableOpacity>
              </View>
            ))}

            <View style={[styles.addIncomeBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                {[
                  { key: 'daily', label: 'Günlük' },
                  { key: 'weekly', label: 'Haftalık' },
                  { key: 'monthly', label: 'Aylık' },
                ].map((f) => (
                  <TouchableOpacity
                    key={f.key}
                    style={[styles.freqChip, { backgroundColor: newIncFreq === f.key ? colors.primary : colors.surfaceAlt }]}
                    onPress={() => {
                      setNewIncFreq(f.key);
                      if (f.key === 'weekly') setNewIncPayDay('6');
                      if (f.key === 'monthly') setNewIncPayDay('15');
                    }}
                  >
                    <Text style={{ color: newIncFreq === f.key ? '#FFF' : colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <TextInput
                  style={[styles.modalInput, { flex: 1.2, backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="Kaynak Adı (Örn: Maaş)"
                  placeholderTextColor={colors.textMuted}
                  value={newIncTitle}
                  onChangeText={setNewIncTitle}
                />
                <TextInput
                  style={[styles.modalInput, { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="Tutar (₺)"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={newIncAmount}
                  onChangeText={setNewIncAmount}
                />
              </View>

              {newIncFreq === 'weekly' && (
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 5 }}>Hangi Gün Yatıyor?</Text>
                  <View style={{ flexDirection: 'row', gap: 5 }}>
                    {WEEK_DAYS.map((d) => (
                      <TouchableOpacity
                        key={d.val}
                        style={[styles.dayPill, { backgroundColor: Number(newIncPayDay) === d.val ? colors.accent : colors.surfaceAlt }]}
                        onPress={() => setNewIncPayDay(String(d.val))}
                      >
                        <Text style={{ color: Number(newIncPayDay) === d.val ? '#FFF' : colors.textPrimary, fontSize: 11, fontWeight: '700' }}>
                          {d.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {newIncFreq === 'monthly' && (
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 5 }}>Ayın Kaçında Yatıyor? (1-31)</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                    keyboardType="numeric"
                    placeholder="Örn: 15"
                    placeholderTextColor={colors.textMuted}
                    value={newIncPayDay}
                    onChangeText={setNewIncPayDay}
                  />
                </View>
              )}

              {newIncFreq === 'daily' && (
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 5 }}>Haftada Kaç Gün Çalışıyorsun?</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textPrimary }]}
                    keyboardType="numeric"
                    placeholder="Örn: 5"
                    placeholderTextColor={colors.textMuted}
                    value={newIncDaysPerWeek}
                    onChangeText={setNewIncDaysPerWeek}
                  />
                </View>
              )}

              <TouchableOpacity style={[styles.addIncomeBtn, { backgroundColor: colors.accent }]} onPress={handleAddIncomeSource}>
                <Plus size={15} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>Gelir Kaynağını Ekle</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Sigara Günlük Maksimum Adet Limiti</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              keyboardType="numeric"
              value={cigLimitInput}
              onChangeText={setCigLimitInput}
            />

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Yemek Haftalık Bütçe Limiti (₺)</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              keyboardType="numeric"
              value={foodLimitInput}
              onChangeText={setFoodLimitInput}
            />

            <TouchableOpacity style={[styles.modalSaveBtn, { backgroundColor: colors.primary }]} onPress={handleSaveSettings}>
              <Text style={styles.modalSaveText}>Limitleri Kaydet ve Kapat</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={!!deleteConfirmItem} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>İşlemi Sil</Text>
              <TouchableOpacity onPress={() => setDeleteConfirmItem(null)}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
              {deleteConfirmItem?.category} ({Number(deleteConfirmItem?.amount || 0).toLocaleString('tr-TR')} ₺) kaydını silmek istediğine emin misin?
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 10 }}>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { flex: 1, marginTop: 0, backgroundColor: colors.surfaceAlt }]}
                onPress={() => setDeleteConfirmItem(null)}
              >
                <Text style={[styles.modalSaveText, { color: colors.textPrimary }]}>Vazgeç</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { flex: 1, marginTop: 0, backgroundColor: colors.warning }]}
                onPress={confirmDeleteTx}
              >
                <Text style={styles.modalSaveText}>Evet, Sil</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!editItem} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>İşlemi Düzenle</Text>
              <TouchableOpacity onPress={() => setEditItem(null)}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Kategori</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              value={editCategory}
              onChangeText={setEditCategory}
            />
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Tutar (₺)</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              keyboardType="numeric"
              value={editAmount}
              onChangeText={setEditAmount}
            />
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Not</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              value={editNote}
              onChangeText={setEditNote}
            />
            <TouchableOpacity style={[styles.modalSaveBtn, { backgroundColor: colors.primary }]} onPress={handleUpdateTx}>
              <Text style={styles.modalSaveText}>Değişiklikleri Kaydet</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.lg, paddingTop: 52, paddingBottom: 155 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md, gap: 6 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  balanceCard: { borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md },
  balanceLabel: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  portfolioMiniTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0, 184, 124, 0.14)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  portfolioMiniTagText: { color: '#00B87C', fontSize: 10, fontWeight: '700' },
  balanceValue: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8, marginBottom: 14, fontVariant: ['tabular-nums'] },
  walletStrip: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: RADIUS.md, paddingVertical: 10, paddingHorizontal: 8, marginBottom: 10 },
  walletCell: { flex: 1, alignItems: 'center' },
  walletDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.12)' },
  walletCellLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '600', marginBottom: 2 },
  walletCellVal: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  monthEndForecastBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 14 },
  forecastLabel: { color: '#94A3B8', fontSize: 11, fontWeight: '600' },
  forecastValue: { color: '#E2E8F0', fontSize: 13, fontWeight: '800' },
  healthWrap: { marginBottom: SPACING.md },
  healthHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  healthLabel: { fontSize: 12, fontWeight: '600' },
  healthPercent: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  healthTrack: { height: 6, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: RADIUS.full, overflow: 'hidden' },
  healthFill: { height: '100%', borderRadius: RADIUS.full },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.sm },
  pillText: { fontSize: 12, fontWeight: '700' },
  widgetCard: { borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, marginBottom: SPACING.md },
  widgetHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  widgetTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  widgetBody: { fontSize: 14, lineHeight: 21, fontWeight: '500' },
  nextDebtBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, paddingTop: 10, borderTopWidth: 1 },
  nextDebtText: { fontSize: 12, fontWeight: '600', flex: 1 },
  chartCard: { borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, marginBottom: SPACING.lg },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  chartHint: { fontSize: 11, fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  addInlineBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { fontSize: 14, fontWeight: '700' },
  filterChip: { height: 30, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  filterChipText: { fontSize: 12, fontWeight: '600' },
  emptyCard: { padding: SPACING.lg, borderRadius: RADIUS.md, borderWidth: 1 },
  txRow: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, borderRadius: RADIUS.md, marginBottom: 10, borderWidth: 1 },
  txIcon: { width: 40, height: 40, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txInfo: { flex: 1 },
  accBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.full },
  accBadgeText: { fontSize: 10, fontWeight: '700' },
  txDate: { fontSize: 12, marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  modalBox: { borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, padding: SPACING.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  incomeSourceItem: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: RADIUS.sm, borderWidth: 1, marginBottom: 8 },
  addIncomeBox: { padding: 12, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 10 },
  freqChip: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.sm, alignItems: 'center' },
  dayPill: { flex: 1, paddingVertical: 7, borderRadius: RADIUS.sm, alignItems: 'center' },
  addIncomeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: RADIUS.sm },
  modalLabel: { fontSize: 13, fontWeight: '600', marginTop: 10, marginBottom: 6 },
  modalInput: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 11, fontSize: 14 },
  modalSaveBtn: { paddingVertical: 15, borderRadius: RADIUS.md, alignItems: 'center', marginTop: SPACING.lg, marginBottom: 24 },
  modalSaveText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
