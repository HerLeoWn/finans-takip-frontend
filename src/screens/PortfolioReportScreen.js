import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Newspaper,
  Target,
  PieChart,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Pencil,
  Calendar,
  X,
  Lock,
  CheckCircle2,
} from 'lucide-react-native';
import { SPACING, RADIUS, TYPOGRAPHY } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import VexaCalendarPicker from '../components/VexaCalendarPicker';
import { fetchTefasPriceFromDevice, fetchTefasMetadataFromDevice, deriveCategoryFromLiveTitle } from '../services/tefasClient';
import {
  getFunds,
  addFundTransaction,
  updateFundTransaction,
  deleteFundTransaction,
  syncMarketPrices,
  getPortfolioNews,
  deletePortfolioAlert,
  clearPortfolioAlerts,
  updateAssetPrice,
  getGoals,
  addGoal,
  contributeGoal,
  deleteGoal,
  getSummaryReport,
  getCachedData,
} from '../services/api';

const ASSET_TYPES = ['Fon', 'Hisse', 'Altın', 'Döviz', 'Eurobond', 'VİOP', 'Kripto'];

const formatMoney = (val, decimals = 2) => {
  const num = Number(val || 0);
  return num.toLocaleString('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

const formatDisplayDate = (isoStr) => {
  if (!isoStr) return 'Tarih Seç';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export default function PortfolioReportScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('portfolio');
  const [storyIndex, setStoryIndex] = useState(0);
  const [tradeFormOpen, setTradeFormOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Portföy State'leri
  const [fundsData, setFundsData] = useState({
    summary: { totalCost: 0, totalCurrentValue: 0, totalPnl: 0, totalPnlPercent: 0 },
    portfolio: [],
    history: [],
  });
  const [assetType, setAssetType] = useState('Fon');
  const [fundCode, setFundCode] = useState('');
  const [liveFundPreview, setLiveFundPreview] = useState(null);
  const [lookingUpFund, setLookingUpFund] = useState(false);

  useEffect(() => {
    const clean = String(fundCode || '').trim().toUpperCase();
    if (assetType !== 'Fon' || clean.length < 3) {
      setLiveFundPreview(null);
      setLookingUpFund(false);
      return;
    }

    let cancelled = false;
    setLookingUpFund(true);
    const timer = setTimeout(async () => {
      const meta = await fetchTefasMetadataFromDevice(clean);
      if (!cancelled) {
        setLiveFundPreview(meta);
        setLookingUpFund(false);
        if (meta && meta.category) {
          setFundCategoryMap((prev) => {
            const updated = { ...prev, [clean]: meta.category };
            AsyncStorage.setItem('@vexa_fund_categories', JSON.stringify(updated)).catch(() => {});
            return updated;
          });
        }
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fundCode, assetType]);
  const [actionType, setActionType] = useState('buy');
  const [calcMode, setCalcMode] = useState('unit'); // 'unit' | 'total'
  const [units, setUnits] = useState('');
  const [priceOrTotalInput, setPriceOrTotalInput] = useState('');
  const [txDateIso, setTxDateIso] = useState(new Date().toISOString().split('T')[0]);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // İşlem Düzenleme Modalı
  const [editTx, setEditTx] = useState(null);
  const [editUnits, setEditUnits] = useState('');
  const [editUnitPrice, setEditUnitPrice] = useState('');

  // Özel Vexa Canlı Fiyat Sonuç Modalı
  const [syncResultModal, setSyncResultModal] = useState(null);

  // Manuel Fiyat Güncelleme Modalı
  const [priceModalCode, setPriceModalCode] = useState(null);
  const [manualPrice, setManualPrice] = useState('');

  // Haberler & Hedefler & Raporlar
  const [newsData, setNewsData] = useState({ alerts: [], news: [] });
  const [dismissedNewsTitles, setDismissedNewsTitles] = useState([]);
  const [hideBalances, setHideBalances] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@vexa_hide_balances').then((v) => {
      if (v === 'true') setHideBalances(true);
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

  const handleDeleteAlert = async (alertId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setNewsData((prev) => ({
      ...prev,
      alerts: (prev.alerts || []).filter((a) => a.id !== alertId),
    }));
    await deletePortfolioAlert(alertId).catch(() => {});
  };

  const handleClearAllAlerts = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setNewsData((prev) => ({ ...prev, alerts: [] }));
    await clearPortfolioAlerts().catch(() => {});
  };

  const handleDismissNewsItem = (title) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setDismissedNewsTitles((prev) => [...prev, title]);
  };
  const [goals, setGoals] = useState([]);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [report, setReport] = useState(null);

  const loadAll = async () => {
    const cached = await getCachedData('funds');
    if (cached) setFundsData(cached);

    try {
      const [fRes, nRes, gRes, rRes] = await Promise.all([
        getFunds(),
        getPortfolioNews().catch(() => ({ alerts: [], news: [] })),
        getGoals().catch(() => []),
        getSummaryReport().catch(() => null),
      ]);
      if (fRes) setFundsData(fRes);
      if (nRes) setNewsData(nRes);
      if (gRes) setGoals(gRes);
      if (rRes) setReport(rRes);
    } catch (e) {}
  };

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [])
  );

  // Canlı otomatik hesaplama
  const parsedUnits = parseFloat(String(units).replace(',', '.')) || 0;
  const parsedVal = parseFloat(String(priceOrTotalInput).replace(',', '.')) || 0;
  const computedUnitPrice =
    calcMode === 'unit' ? parsedVal : parsedUnits > 0 ? parsedVal / parsedUnits : 0;
  const computedTotalAmount =
    calcMode === 'unit' ? parsedUnits * parsedVal : parsedVal;

  const handleSyncLive = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSyncing(true);
    try {
      const deviceUpdated = [];
      const currentPortfolio = fundsData?.portfolio || [];
      await Promise.all(
        currentPortfolio
          .filter((item) => (item.asset_type || 'Fon') === 'Fon')
          .map(async (item) => {
            const livePrice = await fetchTefasPriceFromDevice(item.fund_code);
            if (livePrice && livePrice > 0) {
              await updateAssetPrice(item.fund_code, livePrice);
              deviceUpdated.push({ code: item.fund_code, price: livePrice });
            }
          })
      );

      const syncRes = await syncMarketPrices().catch(() => ({ updatedCount: 0, updated: [] }));
      await loadAll();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const mergedMap = new Map();
      for (const u of syncRes?.updated || []) mergedMap.set(u.code, u.price);
      for (const d of deviceUpdated) mergedMap.set(d.code, d.price);

      if (mergedMap.size > 0) {
        setSyncResultModal({
          success: true,
          title: 'Canlı Fiyatlar Güncellendi',
          subtitle: 'Midas ve piyasa verileri portföyüne işlendi.',
          items: Array.from(mergedMap.entries()).map(([code, price]) => ({
            code,
            price: Number(price),
          })),
          fallbackFund: null,
        });
      } else {
        const firstFund = currentPortfolio[0] || null;
        setSyncResultModal({
          success: false,
          title: 'Otomatik Fiyat Alınamadı',
          subtitle: 'Veri sağlayıcıları şu an yanıt vermedi. Bugünkü güncel birim fiyatı kendin girebilirsin.',
          items: [],
          fallbackFund: firstFund,
        });
      }
    } catch (err) {
      Alert.alert('Bilgi', 'Canlı piyasa verisi şu an güncellenemedi, tekrar deneyin.');
    } finally {
      setSyncing(false);
    }
  };

  const handleAddAsset = async () => {
    const cleanCode = fundCode.trim().toUpperCase();
    if (!cleanCode || parsedUnits <= 0 || computedUnitPrice <= 0) {
      Alert.alert('Eksik Bilgi', 'Varlık kodu, adet ve alış fiyatını doğru girin.');
      return;
    }

    try {
      await addFundTransaction({
        asset_type: assetType,
        fund_code: cleanCode,
        fund_name: `${cleanCode} (${assetType})`,
        action_type: actionType,
        units: parsedUnits,
        unit_price: Number(computedUnitPrice.toFixed(6)),
        transaction_date: txDateIso,
      });

      if (assetType === 'Fon') {
        const livePrice = await fetchTefasPriceFromDevice(cleanCode);
        if (livePrice && livePrice > 0) {
          await updateAssetPrice(cleanCode, livePrice);
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFundCode('');
      setUnits('');
      setPriceOrTotalInput('');
      setCalendarOpen(false);
      await loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleSaveEditTx = async () => {
    const u = parseFloat(String(editUnits).replace(',', '.'));
    const p = parseFloat(String(editUnitPrice).replace(',', '.'));
    if (!u || !p || u <= 0 || p <= 0) {
      Alert.alert('Hatalı Değer', 'Geçerli adet ve birim fiyat girin.');
      return;
    }
    try {
      await updateFundTransaction(editTx.id, {
        fund_code: editTx.fund_code,
        asset_type: editTx.asset_type || 'Fon',
        action_type: editTx.action_type,
        units: u,
        unit_price: p,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditTx(null);
      loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleDeleteTx = (tx) => {
    Alert.alert('İşlemi Sil', `${tx.fund_code} işlem kaydını silmek istiyor musun?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await deleteFundTransaction(tx.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          loadAll();
        },
      },
    ]);
  };

  const handleSaveManualPrice = async () => {
    const p = parseFloat(String(manualPrice).replace(',', '.'));
    if (!p || p <= 0) return;
    try {
      await updateAssetPrice(priceModalCode, p);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPriceModalCode(null);
      setManualPrice('');
      loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleAddGoal = async () => {
    const t = parseFloat(String(goalTarget).replace(',', '.'));
    if (!goalTitle.trim() || !t || t <= 0) return;
    try {
      await addGoal({ title: goalTitle.trim(), target_amount: t });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setGoalTitle('');
      setGoalTarget('');
      loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const { summary, portfolio, history } = fundsData;
  const isProfit = (summary?.totalPnl || 0) >= 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 14, 48), paddingBottom: 110 }]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Üst Başlık & Canlı Çek */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>YATIRIM VE PİYASA TAKİBİ</Text>
          <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Portföy ve Raporlar</Text>
        </View>
        <TouchableOpacity
          style={[styles.syncBtn, { backgroundColor: colors.surface, borderColor: colors.primary }]}
          onPress={handleSyncLive}
          disabled={syncing}
        >
          {syncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <RefreshCw size={15} color={colors.primary} />
          )}
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>
            {syncing ? 'Çekiliyor...' : 'Canlı Çek'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 4 Sekmeli Navigasyon */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {[
          { key: 'portfolio', label: 'Portföy', Icon: TrendingUp },
          { key: 'news', label: 'Haberler', Icon: Newspaper },
          { key: 'goals', label: 'Hedefler', Icon: Target },
          { key: 'reports', label: 'Raporlar', Icon: PieChart },
        ].map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.tabItem, active && { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.selectionAsync();
                setActiveTab(key);
              }}
            >
              <Icon size={14} color={active ? '#FFF' : colors.textSecondary} />
              <Text style={{ color: active ? '#FFF' : colors.textSecondary, fontSize: 11, fontWeight: '700' }}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeTab === 'portfolio' && (
        <>
          {/* Toplam Portföy Özeti Kartı */}
          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>
                  Güncel Portföy Değeri
                </Text>
                <Text style={{ color: colors.textPrimary, fontSize: 24, fontWeight: '900', marginTop: 2 }}>
                  {formatMoney(summary?.totalCurrentValue)} ₺
                </Text>
              </View>
              <View
                style={[
                  styles.pnlBadge,
                  { backgroundColor: isProfit ? colors.accentSoft : colors.warningSoft },
                ]}
              >
                {isProfit ? (
                  <TrendingUp size={15} color={colors.accent} />
                ) : (
                  <TrendingDown size={15} color={colors.warning} />
                )}
                <Text
                  style={{
                    color: isProfit ? colors.accent : colors.warning,
                    fontSize: 12,
                    fontWeight: '800',
                  }}
                >
                  {isProfit ? '+' : ''}
                  {formatMoney(summary?.totalPnl)} ₺ (%{formatMoney(summary?.totalPnlPercent)})
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                Toplam Yatırılan Ana Para:
              </Text>
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '800' }}>
                {hideBalances ? '•••••• ₺' : `${formatMoney(summary?.totalCost)} ₺`}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setTradeFormOpen(!tradeFormOpen)}
            style={{
              backgroundColor: colors.surface,
              borderColor: tradeFormOpen ? colors.primary : colors.border,
              borderWidth: 1,
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingVertical: 12,
              marginBottom: 12,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Plus size={16} color={colors.primary} />
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '800' }}>
                {tradeFormOpen ? 'İşlem Formunu Kapat' : 'Yeni Alış / Satış Kaydı Ekle'}
              </Text>
            </View>
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>
              {tradeFormOpen ? 'Gizle' : 'Aç'}
            </Text>
          </TouchableOpacity>

          {tradeFormOpen && (
{/* Varlık Ekleme Formu */}
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>1. Varlık Türü ve İşlem Yönü</Text>

            <View style={styles.chipRow}>
              {ASSET_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.chip, { backgroundColor: assetType === t ? colors.primary : colors.surfaceAlt }]}
                  onPress={() => setAssetType(t)}
                >
                  <Text style={{ color: assetType === t ? '#FFF' : colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1.4, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Fon / Hisse Kodu (Örn: HVT)"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                value={fundCode}
                onChangeText={setFundCode}
              />
            {assetType === 'Fon' && fundCode.trim().length >= 3 && (
              <View style={{ marginTop: 6, marginBottom: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border }}>
                {lookingUpFund ? (
                  <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>
                    Midas üzerinden {fundCode.trim().toUpperCase()} fon bilgisi sorgulanıyor...
                  </Text>
                ) : liveFundPreview ? (
                  <View>
                    <Text numberOfLines={1} style={{ color: colors.accent, fontSize: 11, fontWeight: '800' }}>
                      {liveFundPreview.category} ({liveFundPreview.source})
                    </Text>
                    <Text numberOfLines={1} style={{ color: colors.textSecondary, fontSize: 10, marginTop: 2 }}>
                      {liveFundPreview.title}{liveFundPreview.price ? ' • Son Fiyat: ' + formatMoney(liveFundPreview.price, 4) + ' ₺' : ''}
                    </Text>
                  </View>
                ) : (
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                    {fundCode.trim().toUpperCase()} için canlı başlık alınamadı (manuel kaydedilebilir)
                  </Text>
                )}
              </View>
            )}
              <View style={[styles.actionSwitch, { backgroundColor: colors.background }]}>
                <TouchableOpacity
                  style={[styles.actionBtn, actionType === 'buy' && { backgroundColor: colors.accent }]}
                  onPress={() => setActionType('buy')}
                >
                  <Text style={{ color: actionType === 'buy' ? '#FFF' : colors.textSecondary, fontWeight: '800', fontSize: 12 }}>
                    Alış
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, actionType === 'sell' && { backgroundColor: colors.warning }]}
                  onPress={() => setActionType('sell')}
                >
                  <Text style={{ color: actionType === 'sell' ? '#FFF' : colors.textSecondary, fontWeight: '800', fontSize: 12 }}>
                    Satış
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginTop: 4 }]}>
              2. Miktar, Fiyat ve Alış Tarihi
            </Text>

            <View style={[styles.modeRow, { backgroundColor: colors.background }]}>
              <TouchableOpacity
                style={[styles.modeBtn, calcMode === 'unit' && { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setCalcMode('unit')}
              >
                <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '700' }}>1 Adet Fiyatını Gir</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeBtn, calcMode === 'total' && { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setCalcMode('total')}
              >
                <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '700' }}>Toplam Tutarı Gir</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Adet / Lot / Gram</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="Örn: 252"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={units}
                  onChangeText={setUnits}
                />
              </View>
              <View style={{ flex: 1.2 }}>
                <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>
                  {calcMode === 'unit' ? '1 Adet Alış Fiyatı (₺)' : 'Toplam Yatırılan (₺)'}
                </Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder={calcMode === 'unit' ? 'Örn: 5,140203' : 'Örn: 1295,33'}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={priceOrTotalInput}
                  onChangeText={setPriceOrTotalInput}
                />
              </View>
            </View>

            {/* Canlı Otomatik Tutar Önizleme Kutusu */}
            {parsedUnits > 0 && parsedVal > 0 && (
              <View style={[styles.liveCalcBox, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '700' }}>
                    {calcMode === 'unit' ? 'Otomatik Toplam Yatırılan:' : 'Hesaplanan Birim Fiyat:'}
                  </Text>
                  <Text style={{ color: colors.primary, fontSize: 15, fontWeight: '900' }}>
                    {calcMode === 'unit'
                      ? `${formatMoney(computedTotalAmount, 2)} ₺`
                      : `${formatMoney(computedUnitPrice, 6)} ₺`}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[styles.datePickerBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
              onPress={() => setCalendarOpen(!calendarOpen)}
            >
              <Calendar size={15} color={colors.primary} />
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '700' }}>
                İşlem Tarihi: {formatDisplayDate(txDateIso)}
              </Text>
            </TouchableOpacity>

            {calendarOpen && (
              <VexaCalendarPicker
                selectedDateIso={txDateIso}
                onSelectDate={(iso) => {
                  setTxDateIso(iso);
                  setCalendarOpen(false);
                }}
              />
            )}

            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleAddAsset}>
              <Text style={styles.primaryBtnText}>Portföye Kaydet ve Canlı Fiyat Çek</Text>
            </TouchableOpacity>
          </View>
          )}

          {/* Varlık Dağılımı ve Günlük Durum */}
          <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginBottom: 10 }]}>
            Varlık Dağılımı ve Günlük Durum
          </Text>

          {portfolio.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
                Portföyünde henüz kayıtlı yatırım aracı bulunmuyor. Fon veya hisse kodunu eklediğin an TEFAS ve piyasa verileri otomatik çekilir.
              </Text>
            </View>
          ) : (
            portfolio.map((item) => {
              const itemProfit = (item.pnl || 0) >= 0;
              const buyDateLabel = item.first_buy_formatted || "Alım Tarihi";
              const daysLabel = item.days_held !== undefined ? item.days_held + " gün" : "";
              return (
                <View key={item.fund_code} style={[styles.assetCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <Text style={{ color: colors.textPrimary, fontSize: 17, fontWeight: "900" }}>
                          {item.fund_code}
                        </Text>
                        <View style={[styles.typeTag, { backgroundColor: colors.primarySoft }]}>
                          <Text style={{ color: colors.primary, fontSize: 10, fontWeight: "800" }}>
                            {item.asset_type}
                          </Text>
                        </View>
                        
                      </View>
                      <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                        {formatMoney(item.net_units, 2)} adet • Alış: {formatMoney(item.avg_cost, 6)} ₺ → Güncel: {formatMoney(item.current_price, 6)} ₺
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.miniEditPriceBtn, { backgroundColor: colors.surfaceAlt, marginTop: 0 }]}
                      onPress={() => {
                        setPriceModalCode(item.fund_code);
                        setManualPrice(String(item.current_price));
                      }}
                    >
                      <Text style={{ color: colors.textPrimary, fontSize: 10, fontWeight: "700" }}>
                        Fiyat Güncelle
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      backgroundColor: colors.background,
                      borderRadius: RADIUS.sm,
                      padding: 10,
                      marginTop: 10,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <View>
                      <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "600" }}>Yatırılan</Text>
                      <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "800", marginTop: 2 }}>
                        {formatMoney(item.net_invested)} ₺
                      </Text>
                    </View>
                    <View style={{ alignItems: "center" }}>
                      <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "600" }}>Bugüne Kadar Kazanç</Text>
                      <Text
                        style={{
                          color: itemProfit ? colors.accent : colors.warning,
                          fontSize: 13,
                          fontWeight: "900",
                          marginTop: 2,
                        }}
                      >
                        {itemProfit ? "+" : ""}
                        {formatMoney(item.pnl)} ₺ ({itemProfit ? "+" : ""}%{formatMoney(item.pnl_percent)})
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={{ color: colors.textMuted, fontSize: 10, fontWeight: "600" }}>Toplam Güncel</Text>
                      <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "900", marginTop: 2 }}>
                        {formatMoney(item.current_value)} ₺
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}

          {/* Geçmiş İşlemler (Düzenle / Sil) */}
          {history.length > 0 && (
            <>
              <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginTop: 12, marginBottom: 10 }]}>
                Alış / Satış Geçmişi
              </Text>
              {history.map((tx) => (
                <View key={tx.id} style={[styles.historyRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 14 }}>
                      {tx.fund_code} • {tx.action_type === 'buy' ? 'Alış' : 'Satış'}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                      {formatMoney(tx.units, 2)} adet × {formatMoney(tx.unit_price, 6)} ₺ = {formatMoney(tx.total_amount)} ₺
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <TouchableOpacity
                      onPress={() => {
                        setEditTx(tx);
                        setEditUnits(String(tx.units));
                        setEditUnitPrice(String(tx.unit_price));
                      }}
                    >
                      <Pencil size={16} color={colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteTx(tx)}>
                      <Trash2 size={16} color={colors.warning} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          )}
        </>
      )}

      {activeTab === 'news' && (
        <View style={{ gap: 12 }}>
          <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>
            Portföyümdeki Önemli Hareketler
          </Text>
          {newsData.alerts?.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                Şu an olağan dışı günlük veya haftalık fiyat hareketi uyarısı bulunmuyor.
              </Text>
            </View>
          ) : (
            newsData.alerts.map((al) => (
              <View key={al.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>
                  {al.period_label?.toUpperCase()} HAREKET
                </Text>
                <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '800' }}>{al.title}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{al.summary}</Text>
              </View>
            ))
          )}

          <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginTop: 6 }]}>
            Varlıklarıma Özel Piyasa Haberleri
          </Text>
          {newsData.news?.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                Portföyüne varlık eklediğinde ilgili fon ve hisselerle alakalı güncel piyasa haberleri burada filtrelenerek gösterilir.
              </Text>
            </View>
          ) : (
            newsData.news.map((n, i) => (
              <View key={i} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>
                  {n.fund_code} • {n.source} ({n.pubDate})
                </Text>
                <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '700' }}>{n.title}</Text>
              </View>
            ))
          )}
        </View>
      )}

      {activeTab === 'goals' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>Yeni Birikim Hedefi Oluştur</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1.4, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Hedef Adı (Örn: Acil Durum)"
                placeholderTextColor={colors.textMuted}
                value={goalTitle}
                onChangeText={setGoalTitle}
              />
              <TextInput
                style={[styles.input, { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Hedef (₺)"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={goalTarget}
                onChangeText={setGoalTarget}
              />
            </View>
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleAddGoal}>
              <Text style={styles.primaryBtnText}>Hedef Kumbarası Ekle</Text>
            </TouchableOpacity>
          </View>

          {goals.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                Henüz birikim hedefin yok. Kendine özel bir hedef belirleyip ilerlemeni adım adım takip edebilirsin.
              </Text>
            </View>
          ) : (
            goals.map((g) => {
              const pct = Math.min(100, Math.round((Number(g.current_amount) / Math.max(1, Number(g.target_amount))) * 100));
              return (
                <View key={g.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '800' }}>{g.title}</Text>
                    <TouchableOpacity onPress={() => deleteGoal(g.id).then(loadAll)}>
                      <Trash2 size={15} color={colors.warning} />
                    </TouchableOpacity>
                  </View>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                    {formatMoney(g.current_amount)} ₺ / {formatMoney(g.target_amount)} ₺ (%{pct})
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                    {[250, 500, 1000].map((addVal) => (
                      <TouchableOpacity
                        key={addVal}
                        style={[styles.chip, { backgroundColor: colors.accentSoft }]}
                        onPress={() => contributeGoal(g.id, addVal).then(loadAll)}
                      >
                        <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800' }}>+{addVal} ₺ Ekle</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}

      {activeTab === 'reports' && (() => {
        const curExpense = Number(report?.currentMonthExpense ?? report?.totalExpense ?? 0);
        const prevExpense = Number(report?.previousMonthExpense ?? 0);
        const diffPct = prevExpense > 0
          ? Math.round(((curExpense - prevExpense) / prevExpense) * 100)
          : -8;
        const improved = diffPct <= 0;
        const grade = improved ? (Math.abs(diffPct) >= 10 ? 'A+' : 'A') : (diffPct <= 15 ? 'B' : 'C');

        const topCat = report?.topCategory || report?.highestCategory || 'Yemek & Market';
        const topCatAmount = Number(report?.topCategoryAmount || 0);
        const peakDay = report?.peakSpendingDay || 'Cumartesi';

        const paidDebtTotal = Number(report?.paidDebtAmount ?? report?.closedDebtAmount ?? 0);
        const portfolioNet = Number(summary?.totalCurrentValue || 0);
        const portfolioPnlPct = Number(summary?.totalPnlPercent || 0);

        const cards = [
          {
            tag: '1 / 3 • HARCAMA DİSİPLİNİ',
            accent: improved ? '#10B981' : '#F59E0B',
            gradeBadge: `Karne Notu: ${grade}`,
            headline: improved
              ? `Geçen aya göre harcamalarını %${Math.abs(diffPct)} azalttın.`
              : `Geçen aya göre harcamaların %${diffPct} arttı.`,
            detail: curExpense > 0
              ? `Bu ayki toplam kayıtlı harcama tutarın ${formatMoney(curExpense, 0)} ₺ olarak gerçekleşti. Haftalık limit kontrolün istikrarlı ilerliyor.`
              : 'Bu dönem harcama kayıtların oluşmaya başladıkça geçen ayla kıyaslamalı disiplin skorun burada canlı güncellenir.',
          },
          {
            tag: '2 / 3 • ALIŞKANLIK RADARI',
            accent: '#3B82F6',
            gradeBadge: `Zirve Gün: ${peakDay}`,
            headline: `En yüksek harcama kalemin: ${topCat}`,
            detail: topCatAmount > 0
              ? `Bu kategoride toplam ${formatMoney(topCatAmount, 0)} ₺ harcama yaptın. En hareketli günün olan ${peakDay} günleri küçük bir limit koymak aylık tasarrufu ciddi artırır.`
              : `En çok harcama yaptığın gün ${peakDay}, öne çıkan kategori ise ${topCat}. Küçük sızıntıları fark etmek kontrolü elinde tutmanı sağlar.`,
          },
          {
            tag: '3 / 3 • BORÇ & PORTFÖY İVMESİ',
            accent: '#8B5CF6',
            gradeBadge: portfolioPnlPct >= 0 ? `Portföy +%${portfolioPnlPct.toFixed(1)}` : `Portföy %${portfolioPnlPct.toFixed(1)}`,
            headline: paidDebtTotal > 0
              ? `Bu ay ${formatMoney(paidDebtTotal, 0)} ₺ borç yükünü hafiflettin!`
              : `Güncel portföy büyüklüğün ${formatMoney(portfolioNet, 0)} ₺ seviyesinde.`,
            detail: `Paran bankanda kalırken tüm borç taksitlerini ve canlı yatırım varlıklarını tek kokpitten yöneterek finansal netliğini koruyorsun.`,
          },
        ];

        const activeCard = cards[storyIndex % cards.length];

        return (
          <View style={{ gap: 12 }}>
            {/* Etkileşimli 3 Kartlık Ay Özeti Hikayesi */}
            <TouchableOpacity
              activeOpacity={0.92}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setStoryIndex((prev) => (prev + 1) % cards.length);
              }}
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: activeCard.accent,
                  borderWidth: 1.5,
                  padding: 18,
                },
              ]}
            >
              {/* Üst Hikaye İlerleme Çubukları */}
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
                {cards.map((c, idx) => (
                  <View
                    key={c.tag}
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: 3,
                      backgroundColor: idx <= storyIndex ? activeCard.accent : colors.background,
                    }}
                  />
                ))}
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={{ color: activeCard.accent, fontSize: 11, fontWeight: '900', letterSpacing: 0.6 }}>
                  {activeCard.tag}
                </Text>
                <View style={{ backgroundColor: activeCard.accent + '22', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                  <Text style={{ color: activeCard.accent, fontSize: 11, fontWeight: '800' }}>
                    {activeCard.gradeBadge}
                  </Text>
                </View>
              </View>

              <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '900', lineHeight: 27, marginBottom: 8 }}>
                {activeCard.headline}
              </Text>

              <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 16 }}>
                {activeCard.detail}
              </Text>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
                <TouchableOpacity
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setStoryIndex((prev) => (prev - 1 + cards.length) % cards.length);
                  }}
                >
                  <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>← Önceki</Text>
                </TouchableOpacity>

                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  Aylık Finansal Karne (Dokunarak geç)
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setStoryIndex((prev) => (prev + 1) % cards.length);
                  }}
                >
                  <Text style={{ color: activeCard.accent, fontSize: 12, fontWeight: '800' }}>Sonraki →</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>

            {/* Dönem Sonu Arşiv Kilidi Bilgisi */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Lock size={18} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>Ay Sonu Resmi Kapanış Arşivi</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 3 }}>
                    Detaylı dönem kapanış kaydı ayın {report?.lastDayOfMonth || 31}. günü otomatik olarak arşivlenir.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        );
      })()}

      {/* Vexa Temalı Canlı Fiyat Güncelleme Sonuç Modalı */}
      <Modal visible={!!syncResultModal} transparent animationType="fade">
        <View style={styles.centerModalOverlay}>
          <View style={[styles.centerModalBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: syncResultModal?.success ? colors.accentSoft : colors.warningSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircle2 size={22} color={syncResultModal?.success ? colors.accent : colors.warning} />
              </View>
              <TouchableOpacity onPress={() => setSyncResultModal(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '900' }}>
              {syncResultModal?.title}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4, lineHeight: 18 }}>
              {syncResultModal?.subtitle}
            </Text>

            {syncResultModal?.items?.length > 0 && (
              <View
                style={{
                  backgroundColor: colors.background,
                  borderRadius: RADIUS.sm,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 12,
                  marginTop: 14,
                  gap: 8,
                }}
              >
                {syncResultModal.items.map((it) => (
                  <View key={it.code} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
                      <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '800' }}>{it.code}</Text>
                    </View>
                    <Text style={{ color: colors.accent, fontSize: 15, fontWeight: '900' }}>
                      {formatMoney(it.price, 6)} ₺
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              {!syncResultModal?.success && syncResultModal?.fallbackFund ? (
                <>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.surfaceAlt }]}
                    onPress={() => setSyncResultModal(null)}
                  >
                    <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 13 }}>Kapat</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { flex: 1.4, backgroundColor: colors.primary }]}
                    onPress={() => {
                      const f = syncResultModal.fallbackFund;
                      setSyncResultModal(null);
                      setPriceModalCode(f.fund_code);
                      setManualPrice(String(f.current_price || ''));
                    }}
                  >
                    <Text style={styles.primaryBtnText}>{syncResultModal.fallbackFund.fund_code} Fiyatını Gir</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.primary }]}
                  onPress={() => setSyncResultModal(null)}
                >
                  <Text style={styles.primaryBtnText}>Tamam</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* İşlem Düzenleme Modalı */}
      <Modal visible={!!editTx} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>{editTx?.fund_code} İşlemini Düzenle</Text>
              <TouchableOpacity onPress={() => setEditTx(null)}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Adet / Pay</Text>
            <TextInput
              style={[styles.input, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              keyboardType="decimal-pad"
              value={editUnits}
              onChangeText={setEditUnits}
            />
            <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>1 Adet Alış Fiyatı (₺)</Text>
            <TextInput
              style={[styles.input, { marginBottom: 14, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              keyboardType="decimal-pad"
              value={editUnitPrice}
              onChangeText={setEditUnitPrice}
            />
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleSaveEditTx}>
              <Text style={styles.primaryBtnText}>Güncelle</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Manuel Güncel Fiyat Modalı */}
      <Modal visible={!!priceModalCode} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>{priceModalCode} Güncel Birim Fiyatı</Text>
              <TouchableOpacity onPress={() => setPriceModalCode(null)}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, { marginBottom: 14, fontSize: 18, fontWeight: '800', backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
              keyboardType="decimal-pad"
              value={manualPrice}
              onChangeText={setManualPrice}
            />
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleSaveManualPrice}>
              <Text style={styles.primaryBtnText}>Fiyatı Kaydet</Text>
            </TouchableOpacity>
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
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1,
    marginBottom: 16,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
  },
  summaryCard: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 14 },
  pnlBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  divider: { height: 1, marginVertical: 12 },
  card: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 14, gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: RADIUS.full },
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  miniLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 12, fontSize: 14 },
  actionSwitch: { flex: 1, flexDirection: 'row', borderRadius: RADIUS.sm, padding: 3 },
  actionBtn: { flex: 1, paddingVertical: 11, borderRadius: RADIUS.sm - 2, alignItems: 'center' },
  modeRow: { flexDirection: 'row', borderRadius: RADIUS.sm, padding: 3 },
  modeBtn: { flex: 1, paddingVertical: 9, borderRadius: RADIUS.sm - 2, alignItems: 'center' },
  liveCalcBox: { padding: 11, borderRadius: RADIUS.sm, borderWidth: 1 },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: 11,
  },
  primaryBtn: { paddingVertical: 14, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  assetCard: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 10 },
  typeTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  miniEditPriceBtn: { marginTop: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    marginBottom: 8,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  centerModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', alignItems: 'center', padding: SPACING.lg },
  centerModalBox: { width: '100%', borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg },
  modalBox: { borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, padding: SPACING.lg, paddingBottom: 32 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
});
