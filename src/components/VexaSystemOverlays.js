import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from 'react-native';
import * as Updates from 'expo-updates';
import Constants from 'expo-constants';
import {
  Sparkles,
  Download,
  ServerCrash,
  RefreshCw,
  WifiOff,
  CheckCircle2,
  X,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS, SPACING } from '../theme/theme';
import {
  subscribeServerError,
  checkAppVersion,
  pingBackendWarmup,
} from '../services/api';

export default function VexaSystemOverlays() {
  const { colors } = useTheme();
  const [serverErr, setServerErr] = useState(null);
  const [retrying, setRetrying] = useState(false);

  const [updateInfo, setUpdateInfo] = useState(null);
  const [otaUpdating, setOtaUpdating] = useState(false);

  useEffect(() => {
    // 1. Sunucu uykudaysa açılışta hemen uyandır (Warm-up)
    pingBackendWarmup();

    // 2. 404 / 502 / Sunucu çökme dinleyicisi
    const unsubscribe = subscribeServerError((err) => {
      setServerErr(err);
    });

    // 3. Güncelleme kontrolü (Önce OTA Expo Updates, ardından backend sürüm kontrolü)
    (async () => {
      try {
        if (!__DEV__ && Updates.checkForUpdateAsync) {
          const ota = await Updates.checkForUpdateAsync();
          if (ota.isAvailable) {
            setUpdateInfo({
              isOta: true,
              title: 'Yeni VEXA Güncellemesi Hazır!',
              version: 'Anlık Güncelleme',
              releaseNotes: [
                'Performans iyileştirmeleri ve arayüz düzeltmeleri.',
                'Veri senkronizasyon hızı artırıldı.',
              ],
            });
            return;
          }
        }
      } catch (e) {}

      try {
        const remote = await checkAppVersion();
        const currentVer = Constants.expoConfig?.version || '1.0.0';
        if (remote?.latestVersion && remote.latestVersion !== currentVer) {
          setUpdateInfo({
            isOta: false,
            title: remote.title || `VEXA ${remote.latestVersion} Yayında`,
            version: remote.latestVersion,
            releaseNotes: remote.releaseNotes || [],
            downloadUrl: remote.downloadUrl,
            forceUpdate: !!remote.forceUpdate,
          });
        }
      } catch (e) {}
    })();

    return unsubscribe;
  }, []);

  const handleRetryConnection = async () => {
    setRetrying(true);
    const res = await pingBackendWarmup();
    setRetrying(false);
    if (res) {
      setServerErr(null);
    }
  };

  const handleApplyUpdate = async () => {
    if (updateInfo?.isOta) {
      setOtaUpdating(true);
      try {
        await Updates.fetchUpdateAsync();
        await Updates.reloadAsync();
      } catch (e) {
        setOtaUpdating(false);
        setUpdateInfo(null);
      }
      return;
    }

    if (updateInfo?.downloadUrl) {
      Linking.openURL(updateInfo.downloadUrl).catch(() => {});
    }
    if (!updateInfo?.forceUpdate) {
      setUpdateInfo(null);
    }
  };

  return (
    <>
      {/* 1. SUNUCU ÇÖKTÜ / 404 / 502 / BAĞLANTI KESİLDİ EKRANI */}
      <Modal visible={!!serverErr} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.iconCircle, { backgroundColor: colors.warningSoft }]}>
              {serverErr?.status === 'OFFLINE' ? (
                <WifiOff size={28} color={colors.warning} />
              ) : (
                <ServerCrash size={28} color={colors.warning} />
              )}
            </View>

            <View style={[styles.codeBadge, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={{ color: colors.warning, fontSize: 11, fontWeight: '900' }}>
                DURUM KODU: {serverErr?.status || '502'}
              </Text>
            </View>

            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {serverErr?.status === 404
                ? 'Sayfa veya Servis Bulunamadı'
                : 'Sunucu Geçici Olarak Yanıt Vermiyor'}
            </Text>

            <Text style={[styles.desc, { color: colors.textSecondary }]}>
              {serverErr?.message ||
                'Vexa sunucuları şu an yeniden başlatılıyor veya bağlantı kesildi. Verilerin güvende, birkaç saniye içinde tekrar bağlanabilirsin.'}
            </Text>

            <View style={styles.btnRow}>
              <TouchableOpacity
                style={[styles.secondaryBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => setServerErr(null)}
              >
                <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '700' }}>
                  Önbellekle Devam Et
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                onPress={handleRetryConnection}
                disabled={retrying}
              >
                {retrying ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <RefreshCw size={16} color="#FFF" />
                    <Text style={styles.primaryBtnText}>Tekrar Bağlan</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 2. UYGULAMA GÜNCELLEME PANELİ */}
      <Modal visible={!!updateInfo} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={[styles.versionPill, { backgroundColor: colors.primarySoft }]}>
                <Sparkles size={13} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '900' }}>
                  YENİ SÜRÜM • {updateInfo?.version}
                </Text>
              </View>

              {!updateInfo?.forceUpdate && (
                <TouchableOpacity onPress={() => setUpdateInfo(null)}>
                  <X size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            <Text style={[styles.title, { color: colors.textPrimary, textAlign: 'left', width: '100%', marginTop: 12 }]}>
              {updateInfo?.title}
            </Text>

            <View
              style={[
                styles.notesBox,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              {(updateInfo?.releaseNotes || []).map((note, idx) => (
                <View key={idx} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                  <CheckCircle2 size={15} color={colors.accent} style={{ marginTop: 2 }} />
                  <Text style={{ color: colors.textPrimary, fontSize: 12, flex: 1, lineHeight: 18 }}>
                    {note}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.btnRow}>
              {!updateInfo?.forceUpdate && (
                <TouchableOpacity
                  style={[styles.secondaryBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                  onPress={() => setUpdateInfo(null)}
                >
                  <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '700' }}>Daha Sonra</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                onPress={handleApplyUpdate}
                disabled={otaUpdating}
              >
                {otaUpdating ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Download size={16} color="#FFF" />
                    <Text style={styles.primaryBtnText}>
                      {updateInfo?.isOta ? 'Şimdi Yükle & Yenile' : 'Güncellemeyi İndir'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  card: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  codeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    marginBottom: 10,
  },
  versionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  notesBox: {
    width: '100%',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: 12,
    marginTop: 12,
    gap: 8,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 18,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 1.3,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 13,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
