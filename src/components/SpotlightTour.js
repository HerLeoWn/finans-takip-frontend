import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Sparkles, ArrowRight, Check } from 'lucide-react-native';
import VexaLogo from './VexaLogo';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TOUR_STEPS = [
  {
    tabIndex: 0,
    title: 'Finansal Özet ve Kasa Kontrolü',
    desc: 'Burası senin komuta merkezin. Güncel net bakiyeni, Banka/Nakit/Yatırım/Kart dağılımını, aylık harcama grafiğini ve yaklaşan borç planını tek bakışta görürsün.',
  },
  {
    tabIndex: 1,
    title: 'Hızlı Gelir ve Gider Girişi',
    desc: 'Günlük harcamalarını ve gelirlerini saniyeler içinde buradan işlersin. Alışkanlık limitlerini aştığında Vexa seni anında uyarır.',
  },
  {
    tabIndex: 2,
    title: 'Akıllı Borç ve Taksit Takvimi',
    desc: 'Kredi kartı ve taksit ödemelerini buradan takip edersin. Vexa, vade gününe göre haftalık kenara ayırman gereken tutarı otomatik hesaplar.',
  },
  {
    tabIndex: 3,
    title: 'Canlı Portföy, Haberler ve Raporlar',
    desc: 'Fon, hisse ve altın varlıklarının canlı değerini, düşüş alarmlarını ve yalnızca Pazar ile ay sonu açılan rapor kutularını buradan yönetirsin.',
  },
];

export default function SpotlightTour({ userName, onComplete }) {
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState('prompt');
  const [stepIdx, setStepIdx] = useState(0);

  const handleStartTour = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStage('tour');
    setStepIdx(0);
  };

  const handleSkip = () => {
    Haptics.selectionAsync();
    onComplete();
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (stepIdx < TOUR_STEPS.length - 1) {
      setStepIdx(stepIdx + 1);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onComplete();
    }
  };

  const bottomNavOffset = Math.max(insets.bottom, 12);
  const currentStep = TOUR_STEPS[stepIdx];
  const tabWidth = SCREEN_WIDTH / 4;
  const ringCenterX = tabWidth * currentStep.tabIndex + tabWidth / 2;
  const ringSize = 68;
  const ringBottom = bottomNavOffset - 4;
  const tooltipBottom = ringBottom + ringSize + 18;

  const tooltipLeft = Math.min(Math.max(16, ringCenterX - 150), SCREEN_WIDTH - 316);

  return (
    <Modal visible={true} transparent animationType="fade" statusBarTranslucent>
      {stage === 'prompt' ? (
        <View style={styles.backdrop}>
          <View style={styles.promptCard}>
            <VexaLogo size={64} showWordmark={false} />
            <View style={styles.badge}>
              <Sparkles size={13} color="#E11D48" />
              <Text style={styles.badgeText}>İLK KURULUM REHBERİ</Text>
            </View>

            <Text style={styles.welcomeTitle}>Vexa’ya hoş geldin {userName}!</Text>
            <Text style={styles.welcomeBody}>
              Uygulamamızı tanıtmak için sana birkaç ufak tüyo vermek isteriz. İster misin?
            </Text>

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
                <Text style={styles.skipText}>Turu Atla</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.startBtn} onPress={handleStartTour}>
                <Text style={styles.startText}>Tura Başla</Text>
                <ArrowRight size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.tourOverlay}>
          <View style={[styles.tooltipBox, { left: tooltipLeft, bottom: tooltipBottom }]}>
            <View style={styles.tooltipHeader}>
              <Text style={styles.stepCounter}>
                ADIM {stepIdx + 1} / {TOUR_STEPS.length}
              </Text>
              <TouchableOpacity onPress={handleSkip} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={styles.skipMini}>Atla</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.tooltipTitle}>{currentStep.title}</Text>
            <Text style={styles.tooltipDesc}>{currentStep.desc}</Text>

            <TouchableOpacity style={styles.nextStepBtn} onPress={handleNext}>
              <Text style={styles.nextStepText}>
                {stepIdx === TOUR_STEPS.length - 1 ? 'Anladım, Başlayalım' : 'Sıradaki'}
              </Text>
              {stepIdx === TOUR_STEPS.length - 1 ? (
                <Check size={16} color="#FFFFFF" />
              ) : (
                <ArrowRight size={16} color="#FFFFFF" />
              )}
            </TouchableOpacity>

            <View
              style={[
                styles.pointerArrow,
                { left: Math.max(20, Math.min(260, ringCenterX - tooltipLeft - 8)) },
              ]}
            />
          </View>

          <View
            style={[
              styles.spotlightRing,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: ringSize / 2,
                left: ringCenterX - ringSize / 2,
                bottom: ringBottom,
              },
            ]}
          />
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 15, 18, 0.90)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  promptCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#14181E',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#252B36',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2E1219',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 14,
    marginBottom: 10,
  },
  badgeText: { color: '#E11D48', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  welcomeTitle: {
    color: '#F8FAFC',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeBody: {
    color: '#94A3B8',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 22,
  },
  btnRow: { flexDirection: 'row', gap: 12, width: '100%' },
  skipBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#1C212A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: { color: '#94A3B8', fontSize: 14, fontWeight: '700' },
  startBtn: {
    flex: 1.3,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  tourOverlay: { flex: 1, backgroundColor: 'rgba(13, 15, 18, 0.84)' },
  tooltipBox: {
    position: 'absolute',
    width: 300,
    backgroundColor: '#14181E',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#E11D48',
  },
  tooltipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepCounter: { color: '#E11D48', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  skipMini: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  tooltipTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '800', marginBottom: 6 },
  tooltipDesc: { color: '#CBD5E1', fontSize: 13, lineHeight: 19, marginBottom: 14 },
  nextStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#E11D48',
    paddingVertical: 11,
    borderRadius: 12,
  },
  nextStepText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  pointerArrow: {
    position: 'absolute',
    bottom: -9,
    width: 16,
    height: 16,
    backgroundColor: '#14181E',
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#E11D48',
    transform: [{ rotate: '45deg' }],
  },
  spotlightRing: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#E11D48',
    backgroundColor: 'rgba(225, 29, 72, 0.16)',
  },
});
