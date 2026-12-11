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
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import {
  TrendingUp,
  Award,
  PieChart,
  Lock,
  Calendar,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Target,
  Plus,
  RefreshCw,
  Trash2,
  Pencil,
  X,
  Newspaper,
  BellRing,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react-native';
import { SPACING, RADIUS, TYPOGRAPHY } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import BackendPulseLoader from '../components/BackendPulseLoader';
import VaultTransition from '../components/VaultTransition';
import {
  getFunds,
  addFundTransaction,
  updateFundTransaction,
  deleteFundTransaction,
  syncMarketPrices,
  getPortfolioNews,
  updateAssetPrice,
  getGoals,
  addGoal,
  contributeGoal,
  deleteGoal,
  getSummaryReport,
  getCachedData,
} from '../services/api';

const ASSET_CLASSES = ['Fon', 'Hisse', 'Altın', 'Döviz', 'Eurobond', 'VİOP', 'Kripto'];

export default function PortfolioReportScreen() {
  const { colors } = useTheme();
  const [tab, setTab] = useState('portfolio');
  const [fundsData, setFundsData] = useState({ summary: null, portfolio: [], history: [] });
  const [newsData, setNewsData] = useState({ alerts: [], news: [] });
  const [goals, setGoals] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [reportSubTab, setReportSubTab] = useState('weekly');
  const [expandedSunday, setExpandedSunday] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showVaultAnim, setShowVaultAnim] = useState(false);

  const [assetType, setAssetType] = useState('Fon');
  const [assetCode, setAssetCode] = useState('');
  const [actionType, setActionType] = useState('buy');
  const [priceInputMode, setPriceInputMode] = useState('unit');
  const [units, setUnits] = useState('');
  const [priceOrTotalInput, setPriceOrTotalInput] = useState('');

  const [editTx, setEditTx] = useState(null);
  const [deleteConfirmTx, setDeleteConfirmTx] = useState(null);
  const [editUnits, setEditUnits] = useState('');
  const [editUnitPrice, setEditUnitPrice] = useState('');

  const [priceModalAsset, setPriceModalAsset] = useState(null);
  const [newPriceInput, setNewPriceInput] = useState('');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [contributeModalGoal, setContributeModalGoal] = useState(null);
  const [contributeInput, setContributeInput] = useState('');

  const loadAll = async () => {
    const cachedFunds = await getCachedData('funds');
    if (cachedFunds) {
      setFundsData(cachedFunds);
      setInitialLoading(false);
    }
    try {
      const [f, n, g, r] = await Promise.all([
        getFunds(),
        getPortfolioNews(),
        getGoals(),
        getSummaryReport(),
      ]);
      setFundsData(f);
      setNewsData(n);
      setGoals(g);
      setReportData(r);
    } catch (err) {
      console.log('Portföy/Haber/Rapor yükleme hatası:', err.message);
    } finally {
      setInitialLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [])
  );

  const parsedUnits = parseFloat(String(units).replace(',', '.')) || 0;
  const parsedVal = parseFloat(String(priceOrTotalInput).replace(',', '.')) || 0;
  const calculatedUnitPrice = priceInputMode === 'unit' ? parsedVal : parsedUnits > 0 ? parsedVal / parsedUnits : 0;
  const calculatedTotalCost = priceInputMode === 'unit' ? parsedUnits * parsedVal : parsedVal;

  const handleManualSync = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSyncing(true);
    try {
      const res = await syncMarketPrices();
      await loadAll();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Piyasa Güncellendi',
        res.updatedCount > 0
          ? `${res.updatedCount} varlığın güncel fiyatı ve günlük/haftalık değişim oranları çekildi.`
          : 'Portföyündeki varlıklar kontrol edildi.'
      );
    } catch (err) {
      Alert.alert('Güncelleme Hatası', err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleAddAsset = async () => {
    if (!assetCode.trim() || parsedUnits <= 0 || calculatedUnitPrice <= 0) {
      Alert.alert('Eksik Bilgi', 'Varlık kodu, adet ve fiyat/tutar bilgisini eksiksiz girmelisin.');
      return;
    }
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const code = assetCode.trim().toUpperCase();
      await addFundTransaction({
        asset_type: assetType,
        fund_code: code,
        fund_name: `${code} (${assetType})`,
        action_type: actionType,
        units: parsedUnits,
        unit_price: Number(calculatedUnitPrice.toFixed(6)),
        transaction_date: todayStr,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAssetCode('');
      setUnits('');
      setPriceOrTotalInput('');
      await syncMarketPrices();
      await loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const openEditTxModal = (tx) => {
    Haptics.selectionAsync();
    setEditTx(tx);
    setEditUnits(String(tx.units));
    setEditUnitPrice(String(tx.unit_price));
  };

  const handleSaveEditTx = async () => {
    const u = parseFloat(String(editUnits).replace(',', '.'));
    const p = parseFloat(String(editUnitPrice).replace(',', '.'));
    if (!u || u <= 0 || !p || p <= 0) {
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

  const confirmDeleteTx = async () => {
    if (!deleteConfirmTx) return;
    try {
      await deleteFundTransaction(deleteConfirmTx.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDeleteConfirmTx(null);
      loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleSaveCurrentPrice = async () => {
    if (!newPriceInput || isNaN(Number(newPriceInput))) return;
    try {
      await updateAssetPrice(priceModalAsset.fund_code, parseFloat(newPriceInput));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPriceModalAsset(null);
      setNewPriceInput('');
      loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleCreateGoal = async () => {
    if (!goalTitle.trim() || !goalTarget || isNaN(Number(goalTarget))) {
      Alert.alert('Eksik Bilgi', 'Hedef adı ve hedef tutarını girmelisin.');
      return;
    }
    try {
      await addGoal({ title: goalTitle.trim(), target_amount: parseFloat(goalTarget), current_amount: 0 });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setGoalTitle('');
      setGoalTarget('');
      loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleContributeSubmit = async () => {
    const val = parseFloat(contributeInput);
    if (!val || val <= 0) return;
    try {
      await contributeGoal(contributeModalGoal.id, val);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setContributeModalGoal(null);
      setContributeInput('');
      loadAll();
    } catch (err) {
      Alert.alert('Hata', err.message);
    }
  };

  const handleSelectReportSubTab = (target) => {
    if (target === 'weekly' && !reportData?.isSunday) {
      Alert.alert('Pazar Günü Aktifleşir', 'Haftalık özet kutuları yalnızca Pazar günleri incelemeye açılır.');
      return;
    }
    if (target === 'monthly' && !reportData?.isMonthEnd) {
      Alert.alert(
        'Ay Sonunda Aktifleşir',
        `Ay sonu değerlendirme raporu yalnızca ayın son günü (${reportData?.lastDayOfMonth || 30}. gün) aktif olur.`
      );
      return;
    }
    setReportSubTab(target);
  };

  const getCodePlaceholder = () => {
    if (assetType === 'Fon') return 'Fon Kodu (Örn: HVT, NJR)';
    if (assetType === 'Hisse') return 'Hisse Kodu (Örn: THYAO)';
    if (assetType === 'Altın') return 'Tür (Örn: GRAM, ÇEYREK)';
    if (assetType === 'Döviz') return 'Döviz (Örn: USD, EUR)';
    if (assetType === 'VİOP') return 'Kontrat (Örn: XU030)';
    return 'Varlık Kodu / Adı';
  };

  if (initialLoading && !reportData) {
    return <BackendPulseLoader statusText="TEFAS ve piyasa verileri çekiliyor..." />;
  }

  const summary = fundsData?.summary;
  const totalPnlPositive = (summary?.totalPnl || 0) >= 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {showVaultAnim && <VaultTransition onFinish={() => setShowVaultAnim(false)} />}
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>YATIRIM VE PİYASA TAKİBİ</Text>
            <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Portföy ve Haberler</Text>
          </View>
          <TouchableOpacity
            style={[styles.syncBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleManualSync}
            disabled={syncing}
          >
            {syncing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <RefreshCw size={15} color={colors.primary} />
                <Text style={[styles.syncBtnText, { color: colors.primary }]}>Canlı Çek</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={[styles.tabRow, { backgroundColor: colors.surfaceAlt }]}>
          {[
            { key: 'portfolio', label: 'Portföy', icon: TrendingUp },
            { key: 'news', label: 'Haberler', icon: Newspaper },
            { key: 'goals', label: 'Hedefler', icon: Target },
            { key: 'reports', label: 'Raporlar', icon: PieChart },
          ].map((t) => {
            const IconComp = t.icon;
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                style={[styles.tabBtn, active && { backgroundColor: colors.primary }]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setTab(t.key);
                }}
              >
                <IconComp size={14} color={active ? '#FFF' : colors.textSecondary} />
                <Text style={[styles.tabText, { color: active ? '#FFF' : colors.textSecondary }]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {tab === 'portfolio' && (
          <>
            {summary && summary.totalCost > 0 && (
              <View style={[styles.portfolioHero, { backgroundColor: colors.heroCardBg, borderColor: colors.border, borderWidth: 1 }]}>
                <Text style={[styles.heroSub, { color: colors.heroSubText }]}>Güncel Portföy Değeri</Text>
                <Text style={styles.heroVal}>
                  {Number(summary.totalCurrentValue).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                </Text>
                <View style={styles.pnlRow}>
                  <View style={[styles.pnlBadge, { backgroundColor: totalPnlPositive ? colors.accentSoft : colors.warningSoft }]}>
                    <Text style={[styles.pnlText, { color: totalPnlPositive ? colors.accent : colors.warning }]}>
                      Alışa Göre: {totalPnlPositive ? '+' : ''}
                      {Number(summary.totalPnl).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺ (
                      {totalPnlPositive ? '+' : ''}
                      {summary.totalPnlPercent.toFixed(2)}%)
                    </Text>
                  </View>
                  <Text style={[styles.costText, { color: colors.heroSubText }]}>
                    Toplam Maliyet: {Number(summary.totalCost).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺
                  </Text>
                </View>
              </View>
            )}

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>1. Varlık Türü ve İşlem Yönü</Text>
              <View style={styles.chipRow}>
                {ASSET_CLASSES.map((cls) => (
                  <TouchableOpacity
                    key={cls}
                    style={[styles.chip, { backgroundColor: assetType === cls ? colors.primary : colors.surfaceAlt }]}
                    onPress={() => setAssetType(cls)}
                  >
                    <Text style={[styles.chipText, { color: assetType === cls ? '#FFF' : colors.textPrimary }]}>{cls}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.row}>
                <TextInput
                  style={[styles.input, { flex: 1, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder={getCodePlaceholder()}
                  placeholderTextColor={colors.textMuted}
                  value={assetCode}
                  onChangeText={setAssetCode}
                  autoCapitalize="characters"
                />
                <View style={[styles.buySellWrap, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <TouchableOpacity
                    style={[styles.miniBtn, actionType === 'buy' && { backgroundColor: colors.accent }]}
                    onPress={() => setActionType('buy')}
                  >
                    <Text style={[styles.miniBtnText, { color: actionType === 'buy' ? '#FFF' : colors.textSecondary }]}>Alış</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.miniBtn, actionType === 'sell' && { backgroundColor: colors.warning }]}
                    onPress={() => setActionType('sell')}
                  >
                    <Text style={[styles.miniBtnText, { color: actionType === 'sell' ? '#FFF' : colors.textSecondary }]}>Satış</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginTop: 4 }]}>
                2. Miktar ve Maliyet Hesaplama Yöntemi
              </Text>
              <View style={[styles.modeSwitchRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={[styles.modeBtn, priceInputMode === 'unit' && { backgroundColor: colors.surfaceAlt }]}
                  onPress={() => setPriceInputMode('unit')}
                >
                  <Text style={[styles.modeBtnText, { color: priceInputMode === 'unit' ? colors.textPrimary : colors.textMuted }]}>
                    1 Adet Fiyatını Gir
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeBtn, priceInputMode === 'total' && { backgroundColor: colors.surfaceAlt }]}
                  onPress={() => setPriceInputMode('total')}
                >
                  <Text style={[styles.modeBtnText, { color: priceInputMode === 'total' ? colors.textPrimary : colors.textMuted }]}>
                    Toplam Tutarı Gir
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldHint, { color: colors.textSecondary }]}>Adet / Lot / Gram</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                    placeholder="Örn: 200"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={units}
                    onChangeText={setUnits}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldHint, { color: colors.textSecondary }]}>
                    {priceInputMode === 'unit' ? '1 Adet Alış Fiyatı (₺)' : 'Toplam Yatırılan (₺)'}
                  </Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                    placeholder={priceInputMode === 'unit' ? 'Örn: 22.43' : 'Örn: 4486'}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    value={priceOrTotalInput}
                    onChangeText={setPriceOrTotalInput}
                  />
                </View>
              </View>

              {parsedUnits > 0 && parsedVal > 0 && (
                <View style={[styles.previewBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Text style={[styles.previewText, { color: colors.textSecondary }]}>
                    Birim Fiyat: <Text style={{ color: colors.textPrimary, fontWeight: '800' }}>{calculatedUnitPrice.toLocaleString('tr-TR', { maximumFractionDigits: 4 })} ₺</Text>
                  </Text>
                  <Text style={[styles.previewText, { color: colors.textSecondary }]}>
                    Toplam İşlem: <Text style={{ color: colors.primary, fontWeight: '800' }}>{calculatedTotalCost.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺</Text>
                  </Text>
                </View>
              )}

              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleAddAsset}>
                <Text style={styles.primaryBtnText}>Portföye Kaydet ve Canlı Fiyat Çek</Text>
              </TouchableOpacity>
            </View>

            <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginBottom: 10 }]}>
              Varlık Dağılımı ve Günlük Durum
            </Text>
            {fundsData.portfolio.length === 0 ? (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
                  Portföyünde henüz kayıtlı yatırım aracı bulunmuyor.
                </Text>
              </View>
            ) : (
              fundsData.portfolio.map((item, index) => {
                const isGain = item.pnl >= 0;
                const dailyPct = item.daily_change_pct || 0;
                const dailyUp = dailyPct >= 0;
                return (
                  <View
                    key={`${item.asset_type}-${item.fund_code}-${index}`}
                    style={[styles.fundRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={[styles.fundBadge, { backgroundColor: colors.primarySoft }]}>
                      <Briefcase size={15} color={colors.primary} />
                      <Text style={[styles.fundCodeText, { color: colors.primary }]}>{item.fund_code}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>
                          {Number(item.net_units).toLocaleString('tr-TR')} Adet
                        </Text>
                        <View style={[styles.typeTag, { backgroundColor: colors.accentSoft }]}>
                          <Text style={[styles.typeTagText, { color: colors.accent }]}>{item.asset_type || 'Fon'}</Text>
                        </View>
                      </View>
                      <Text style={[styles.subText, { color: colors.textSecondary }]}>
                        Güncel Değer: {Number(item.current_value).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺ (Maliyet: {Number(item.net_invested).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺)
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                        {dailyUp ? <ArrowUpRight size={13} color={colors.accent} /> : <ArrowDownRight size={13} color={colors.warning} />}
                        <Text style={{ fontSize: 12, fontWeight: '700', color: dailyUp ? colors.accent : colors.warning }}>
                          Bugün %{Math.abs(dailyPct).toFixed(2)} {dailyUp ? 'değer kazandı' : 'değer kaybetti'}
                        </Text>
                      </View>
                      <Text style={[styles.subText, { color: isGain ? colors.accent : colors.warning, fontWeight: '600' }]}>
                        Toplam K/Z: {isGain ? '+' : ''}{Number(item.pnl).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺ ({isGain ? '+' : ''}{item.pnl_percent.toFixed(1)}%)
                      </Text>
                    </View>
                    <View style={{ gap: 6, alignItems: 'flex-end' }}>
                      <TouchableOpacity
                        style={[styles.priceUpdateBtn, { backgroundColor: colors.surfaceAlt }]}
                        onPress={() => {
                          setPriceModalAsset(item);
                          setNewPriceInput(String(item.current_price));
                        }}
                      >
                        <RefreshCw size={13} color={colors.primary} />
                        <Text style={[styles.priceUpdateText, { color: colors.primary }]}>Fiyat</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.priceUpdateBtn, { backgroundColor: colors.primarySoft }]}
                        onPress={() => {
                          const matchingTx = fundsData.history?.find((h) => h.fund_code === item.fund_code);
                          if (matchingTx) openEditTxModal(matchingTx);
                        }}
                      >
                        <Pencil size={12} color={colors.primary} />
                        <Text style={[styles.priceUpdateText, { color: colors.primary }]}>Düzenle</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}

            {fundsData.history?.length > 0 && (
              <>
                <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginTop: 14, marginBottom: 10 }]}>
                  Portföy İşlem Geçmişi (Düzenle / Sil)
                </Text>
                {fundsData.history.map((tx) => (
                  <View key={tx.id} style={[styles.historyRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>{tx.fund_code}</Text>
                        <View style={[styles.typeTag, { backgroundColor: tx.action_type === 'buy' ? colors.accentSoft : colors.warningSoft }]}>
                          <Text style={[styles.typeTagText, { color: tx.action_type === 'buy' ? colors.accent : colors.warning }]}>
                            {tx.action_type === 'buy' ? 'Alış' : 'Satış'}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.subText, { color: colors.textSecondary }]}>
                        {Number(tx.units).toLocaleString('tr-TR')} adet × {Number(tx.unit_price).toLocaleString('tr-TR', { maximumFractionDigits: 4 })} ₺ ={' '}
                        <Text style={{ fontWeight: '700', color: colors.textPrimary }}>
                          {Number(tx.total_amount).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺
                        </Text>
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity style={[styles.iconCircleBtn, { backgroundColor: colors.surfaceAlt }]} onPress={() => openEditTxModal(tx)}>
                        <Pencil size={14} color={colors.textPrimary} />
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.iconCircleBtn, { backgroundColor: colors.warningSoft }]} onPress={() => setDeleteConfirmTx(tx)}>
                        <Trash2 size={14} color={colors.warning} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            )}
          </>
        )}

        {tab === 'news' && (
          <>
            {newsData.alerts?.length > 0 && (
              <View style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <BellRing size={16} color={colors.warning} />
                  <Text style={[TYPOGRAPHY.subtitle, { color: colors.warning }]}>Düşüş ve Kâr Alarmları</Text>
                </View>
                {newsData.alerts.map((al, i) => (
                  <View key={i} style={[styles.alertCard, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
                    <Text style={{ color: colors.warning, fontWeight: '800', fontSize: 13 }}>{al.title}</Text>
                    <Text style={{ color: colors.textPrimary, fontSize: 12, marginTop: 3 }}>{al.message}</Text>
                  </View>
                ))}
              </View>
            )}

            <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary, marginBottom: 10 }]}>
              Portföyüne Özel Piyasa Haberleri
            </Text>
            {newsData.news?.length === 0 ? (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>Şu an portföyünle ilgili güncel haber akışı bulunmuyor.</Text>
              </View>
            ) : (
              newsData.news?.map((item, idx) => (
                <View key={idx} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, marginBottom: 10 }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>{item.code}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 11 }}>{item.source}</Text>
                  </View>
                  <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>{item.title}</Text>
                  <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>{item.summary}</Text>
                </View>
              ))
            )}
          </>
        )}

        {tab === 'goals' && (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>Yeni Birikim Hedefi</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Örn: Acil Durum Fonu, Tatil"
                placeholderTextColor={colors.textMuted}
                value={goalTitle}
                onChangeText={setGoalTitle}
              />
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Hedef Tutar (₺)"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={goalTarget}
                onChangeText={setGoalTarget}
              />
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleCreateGoal}>
                <Text style={styles.primaryBtnText}>Hedef Oluştur</Text>
              </TouchableOpacity>
            </View>

            {goals.map((g) => {
              const cur = parseFloat(g.current_amount || 0);
              const tgt = parseFloat(g.target_amount || 1);
              const pct = Math.min(100, Math.round((cur / tgt) * 100));
              return (
                <View key={g.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>{g.title}</Text>
                    <TouchableOpacity onPress={async () => { await deleteGoal(g.id); loadAll(); }}>
                      <Trash2 size={15} color={colors.warning} />
                    </TouchableOpacity>
                  </View>
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                    {cur.toLocaleString('tr-TR')} ₺ / {tgt.toLocaleString('tr-TR')} ₺ (%{pct})
                  </Text>
                  <View style={[styles.progressTrack, { backgroundColor: colors.background }]}>
                    <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.accent }]} />
                  </View>
                  <TouchableOpacity
                    style={[styles.miniContributeBtn, { backgroundColor: colors.accentSoft }]}
                    onPress={() => {
                      setContributeModalGoal(g);
                      setContributeInput('');
                    }}
                  >
                    <Plus size={14} color={colors.accent} />
                    <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>Kumbaraya Para Ekle</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </>
        )}

        {tab === 'reports' && (
          <>
            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.card, { flex: 1, backgroundColor: colors.surface, borderColor: reportSubTab === 'weekly' ? colors.primary : colors.border }]}
                onPress={() => handleSelectReportSubTab('weekly')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {reportData?.isSunday ? <Calendar size={15} color={colors.accent} /> : <Lock size={15} color={colors.textMuted} />}
                  <Text style={{ fontWeight: '800', fontSize: 13, color: colors.textPrimary }}>Pazar Özetleri</Text>
                </View>
                <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                  {reportData?.isSunday ? 'Bugün Açık' : 'Pazar Günü Açılır'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.card, { flex: 1, backgroundColor: colors.surface, borderColor: reportSubTab === 'monthly' ? colors.primary : colors.border }]}
                onPress={() => handleSelectReportSubTab('monthly')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {reportData?.isMonthEnd ? <Award size={15} color={colors.accent} /> : <Lock size={15} color={colors.textMuted} />}
                  <Text style={{ fontWeight: '800', fontSize: 13, color: colors.textPrimary }}>Ay Sonu Karnesi</Text>
                </View>
                <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                  {reportData?.isMonthEnd ? 'Bugün Açık' : 'Ay Sonu Açılır'}
                </Text>
              </TouchableOpacity>
            </View>

            {reportSubTab === 'weekly' && !reportData?.isSunday && (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
                  Haftalık değerlendirme kutuları yalnızca Pazar günleri incelemeye açılır.
                </Text>
              </View>
            )}

            {reportSubTab === 'weekly' && reportData?.isSunday &&
              reportData?.sundaySummaries?.map((s, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => setExpandedSunday(expandedSunday === idx ? null : idx)}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[TYPOGRAPHY.subtitle, { color: colors.textPrimary }]}>{s.label}</Text>
                    {expandedSunday === idx ? <ChevronUp size={16} color={colors.textSecondary} /> : <ChevronDown size={16} color={colors.textSecondary} />}
                  </View>
                  {expandedSunday === idx && (
                    <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary, marginTop: 6 }]}>
                      Gelir: {Number(s.income).toLocaleString('tr-TR')} ₺ • Gider: {Number(s.expense).toLocaleString('tr-TR')} ₺
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
          </>
        )}

        {/* Silme Onay Modalı */}
        <Modal visible={!!deleteConfirmTx} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
              <View style={styles.modalHeader}>
                <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>Kaydı Sil</Text>
                <TouchableOpacity onPress={() => setDeleteConfirmTx(null)}>
                  <X size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text style={[TYPOGRAPHY.body, { color: colors.textSecondary }]}>
                {deleteConfirmTx?.fund_code} ({Number(deleteConfirmTx?.units || 0).toLocaleString('tr-TR')} adet) işlemini kalıcı olarak silmek istediğine emin misin?
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 10 }}>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.surfaceAlt }]} onPress={() => setDeleteConfirmTx(null)}>
                  <Text style={[styles.primaryBtnText, { color: colors.textPrimary }]}>Vazgeç</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.warning }]} onPress={confirmDeleteTx}>
                  <Text style={styles.primaryBtnText}>Evet, Sil</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Düzenleme Modalı */}
        <Modal visible={!!editTx} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
              <View style={styles.modalHeader}>
                <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>{editTx?.fund_code} Düzenle</Text>
                <TouchableOpacity onPress={() => setEditTx(null)}>
                  <X size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.fieldHint, { color: colors.textSecondary }]}>Adet / Lot</Text>
              <TextInput
                style={[styles.input, { marginBottom: 10, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                keyboardType="numeric"
                value={editUnits}
                onChangeText={setEditUnits}
              />
              <Text style={[styles.fieldHint, { color: colors.textSecondary }]}>1 Adet Alış Fiyatı (₺)</Text>
              <TextInput
                style={[styles.input, { marginBottom: 14, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                keyboardType="numeric"
                value={editUnitPrice}
                onChangeText={setEditUnitPrice}
              />
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleSaveEditTx}>
                <Text style={styles.primaryBtnText}>Değişiklikleri Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Anlık Fiyat Modalı */}
        <Modal visible={!!priceModalAsset} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
              <View style={styles.modalHeader}>
                <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>{priceModalAsset?.fund_code} Güncel Fiyat</Text>
                <TouchableOpacity onPress={() => setPriceModalAsset(null)}>
                  <X size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.input, { marginVertical: 12, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                keyboardType="numeric"
                value={newPriceInput}
                onChangeText={setNewPriceInput}
              />
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={handleSaveCurrentPrice}>
                <Text style={styles.primaryBtnText}>Fiyatı Güncelle</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Kumbara Katkı Modalı */}
        <Modal visible={!!contributeModalGoal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { backgroundColor: colors.surface }]}>
              <View style={styles.modalHeader}>
                <Text style={[TYPOGRAPHY.title, { color: colors.textPrimary }]}>{contributeModalGoal?.title}</Text>
                <TouchableOpacity onPress={() => setContributeModalGoal(null)}>
                  <X size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.input, { marginVertical: 12, backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Eklenecek Tutar (₺)"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={contributeInput}
                onChangeText={setContributeInput}
              />
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.accent }]} onPress={handleContributeSubmit}>
                <Text style={styles.primaryBtnText}>Kumbaraya Ekle</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.lg, paddingTop: 52, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg },
  syncBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.full, borderWidth: 1 },
  syncBtnText: { fontSize: 12, fontWeight: '700' },
  tabRow: { flexDirection: 'row', borderRadius: RADIUS.md, padding: 4, marginBottom: SPACING.md },
  tabBtn: { flex: 1, flexDirection: 'row', gap: 4, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 11, fontWeight: '700' },
  portfolioHero: { borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md },
  heroSub: { fontSize: 13, fontWeight: '600' },
  heroVal: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', marginVertical: 6 },
  pnlRow: { gap: 6 },
  pnlBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.sm },
  pnlText: { fontSize: 12, fontWeight: '700' },
  costText: { fontSize: 12, marginTop: 2 },
  card: { padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: SPACING.md, gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: RADIUS.full },
  chipText: { fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 12, fontSize: 14 },
  buySellWrap: { flexDirection: 'row', borderRadius: RADIUS.sm, borderWidth: 1, padding: 3 },
  miniBtn: { paddingHorizontal: 12, justifyContent: 'center', borderRadius: RADIUS.sm - 2 },
  miniBtnText: { fontSize: 12, fontWeight: '700' },
  modeSwitchRow: { flexDirection: 'row', borderRadius: RADIUS.sm, borderWidth: 1, padding: 3 },
  modeBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: RADIUS.sm - 2 },
  modeBtnText: { fontSize: 12, fontWeight: '700' },
  fieldHint: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  previewBox: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, borderRadius: RADIUS.sm, borderWidth: 1 },
  previewText: { fontSize: 12 },
  primaryBtn: { paddingVertical: 14, borderRadius: RADIUS.sm, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  fundRow: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 10, gap: 12 },
  fundBadge: { width: 54, height: 54, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center', gap: 2 },
  fundCodeText: { fontSize: 12, fontWeight: '800' },
  typeTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.full },
  typeTagText: { fontSize: 10, fontWeight: '700' },
  subText: { fontSize: 12, marginTop: 2 },
  priceUpdateBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.sm },
  priceUpdateText: { fontSize: 11, fontWeight: '700' },
  historyRow: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 8 },
  iconCircleBtn: { width: 34, height: 34, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' },
  alertCard: { padding: 12, borderRadius: RADIUS.md, borderWidth: 1, marginBottom: 8 },
  progressTrack: { height: 8, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%' },
  miniContributeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: RADIUS.sm },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  modalBox: { borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, padding: SPACING.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
});
