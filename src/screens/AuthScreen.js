import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Eye, EyeOff, Check, Square, CheckSquare, X, ShieldCheck } from 'lucide-react-native';
import VexaLogo from '../components/VexaLogo';
import { loginUser, registerUser, forgotUsername, resetPassword } from '../services/api';

function evaluatePassword(pw) {
  const hasMinLen = pw.length >= 8;
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);
  const score = [hasMinLen, hasUpper, hasLower, hasSymbol].filter(Boolean).length;
  return { hasMinLen, hasUpper, hasLower, hasSymbol, score };
}

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [legalModalTitle, setLegalModalTitle] = useState('');

  const [recoveryMode, setRecoveryMode] = useState(null);
  const [recEmail, setRecEmail] = useState('');
  const [recUsername, setRecUsername] = useState('');
  const [recNewPassword, setRecNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const pwCheck = evaluatePassword(password);
  const recPwCheck = evaluatePassword(recNewPassword);

  const getStrengthMeta = (score) => {
    if (score <= 1) return { label: 'Zayıf', color: '#EF4444' };
    if (score === 2) return { label: 'Orta', color: '#F59E0B' };
    if (score === 3) return { label: 'İyi', color: '#3B82F6' };
    return { label: 'Güçlü', color: '#00B87C' };
  };

  const handleSubmit = async () => {
    if (mode === 'login') {
      if (!username.trim() || !password.trim()) {
        Alert.alert('Eksik Bilgi', 'Kullanıcı adınızı ve şifrenizi girin.');
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setLoading(true);
      try {
        const res = await loginUser({ username: username.trim(), password });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onAuthenticated(res.user, res.isNewUser);
      } catch (err) {
        Alert.alert('Giriş Başarısız', err.response?.data?.error || 'Bağlantı hatası oluştu.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!name.trim() || !username.trim() || !email.trim() || !password || !confirmPassword) {
      Alert.alert('Eksik Bilgi', 'Lütfen tüm kayıt alanlarını eksiksiz doldurun.');
      return;
    }
    if (pwCheck.score < 4) {
      Alert.alert('Şifre Yetersiz', 'Şifreniz en az 8 karakter olmalı; 1 büyük harf, 1 küçük harf ve 1 sembol içermelidir.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Şifre Uyuşmuyor', 'Girdiğiniz şifre ile şifre tekrarı aynı değil.');
      return;
    }
    if (!termsAccepted || !kvkkAccepted) {
      Alert.alert('Onay Gerekli', 'Devam etmek için Kullanıcı Sözleşmesi ve KVKK aydınlatma metnini onaylamalısınız.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      const res = await registerUser({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        terms_accepted: termsAccepted,
        kvkk_accepted: kvkkAccepted,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onAuthenticated(res.user, res.isNewUser);
    } catch (err) {
      Alert.alert('Kayıt Başarısız', err.response?.data?.error || 'Kayıt sırasında hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverySubmit = async () => {
    if (recoveryMode === 'username') {
      if (!recEmail.trim()) {
        Alert.alert('Eksik Bilgi', 'Kayıtlı e-posta adresinizi girin.');
        return;
      }
      try {
        const res = await forgotUsername(recEmail.trim());
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setUsername(res.username);
        setRecoveryMode(null);
        setRecEmail('');
        Alert.alert('Kullanıcı Adın Bulundu', res.message);
      } catch (err) {
        Alert.alert('Bulunamadı', err.response?.data?.error || 'E-posta eşleşmedi.');
      }
      return;
    }

    if (recoveryMode === 'password') {
      if (!recEmail.trim() || !recUsername.trim() || recPwCheck.score < 4) {
        Alert.alert('Hatalı Giriş', 'E-posta, kullanıcı adı ve tüm şartları sağlayan yeni şifrenizi girin.');
        return;
      }
      try {
        const res = await resetPassword({
          email: recEmail.trim(),
          username: recUsername.trim(),
          new_password: recNewPassword,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setRecoveryMode(null);
        setRecEmail('');
        setRecUsername('');
        setRecNewPassword('');
        Alert.alert('Şifre Güncellendi', res.message);
      } catch (err) {
        Alert.alert('Sıfırlama Hatası', err.response?.data?.error || 'Bilgiler doğrulanamadı.');
      }
    }
  };

  const strengthMeta = getStrengthMeta(pwCheck.score);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0C0E11' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: 150 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoArea}>
          <VexaLogo size={78} showWordmark={true} />
          <Text style={styles.tagline}>KİŞİSEL SERVET VE BÜTÇE KASASI</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <TouchableOpacity
              style={[styles.switchBtn, mode === 'login' && styles.switchActive]}
              onPress={() => {
                Haptics.selectionAsync();
                setMode('login');
              }}
            >
              <Text style={[styles.switchText, mode === 'login' && styles.switchTextActive]}>Giriş Yap</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.switchBtn, mode === 'register' && styles.switchActive]}
              onPress={() => {
                Haptics.selectionAsync();
                setMode('register');
              }}
            >
              <Text style={[styles.switchText, mode === 'register' && styles.switchTextActive]}>Kayıt Ol</Text>
            </TouchableOpacity>
          </View>

          {mode === 'login' ? (
            <>
              <Text style={styles.label}>Kullanıcı Adı</Text>
              <TextInput
                style={styles.input}
                placeholder="kullanici_adin"
                placeholderTextColor="#64748B"
                autoCapitalize="none"
                value={username}
                onChangeText={setUsername}
              />

              <Text style={styles.label}>Şifre</Text>
              <View style={styles.pwWrap}>
                <TextInput
                  style={styles.pwInput}
                  placeholder="••••••••"
                  placeholderTextColor="#64748B"
                  secureTextEntry={!showPw}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={18} color="#94A3B8" /> : <Eye size={18} color="#94A3B8" />}
                </TouchableOpacity>
              </View>

              <View style={styles.forgotRow}>
                <TouchableOpacity onPress={() => setRecoveryMode('username')}>
                  <Text style={styles.forgotText}>Kullanıcı adımı unuttum</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setRecoveryMode('password')}>
                  <Text style={styles.forgotText}>Şifremi unuttum</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.label}>Ad Soyad</Text>
              <TextInput
                style={styles.input}
                placeholder="Örn: Mesut Yılmaz"
                placeholderTextColor="#64748B"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>Kullanıcı Adı</Text>
              <TextInput
                style={styles.input}
                placeholder="Örn: mesut34"
                placeholderTextColor="#64748B"
                autoCapitalize="none"
                value={username}
                onChangeText={(txt) => setUsername(txt.replace(/\s+/g, ''))}
              />

              <Text style={styles.label}>E-Posta Adresi</Text>
              <TextInput
                style={styles.input}
                placeholder="ornek@mail.com"
                placeholderTextColor="#64748B"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />

              <Text style={styles.label}>Şifre</Text>
              <View style={styles.pwWrap}>
                <TextInput
                  style={styles.pwInput}
                  placeholder="Güçlü bir şifre oluşturun"
                  placeholderTextColor="#64748B"
                  secureTextEntry={!showPw}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPw(!showPw)}>
                  {showPw ? <EyeOff size={18} color="#94A3B8" /> : <Eye size={18} color="#94A3B8" />}
                </TouchableOpacity>
              </View>

              <View style={styles.strengthContainer}>
                <View style={styles.strengthBars}>
                  {[1, 2, 3, 4].map((lvl) => (
                    <View
                      key={lvl}
                      style={[
                        styles.strengthSegment,
                        { backgroundColor: pwCheck.score >= lvl ? strengthMeta.color : '#252B36' },
                      ]}
                    />
                  ))}
                </View>
                <View style={styles.strengthHeader}>
                  <Text style={styles.strengthHint}>Şifre Güvenliği</Text>
                  <Text style={[styles.strengthLabel, { color: password.length > 0 ? strengthMeta.color : '#64748B' }]}>
                    {password.length > 0 ? strengthMeta.label : 'Bekleniyor'}
                  </Text>
                </View>

                <View style={styles.rulesGrid}>
                  {[
                    { ok: pwCheck.hasMinLen, text: 'En az 8 karakter' },
                    { ok: pwCheck.hasUpper, text: '1 büyük harf (A-Z)' },
                    { ok: pwCheck.hasLower, text: '1 küçük harf (a-z)' },
                    { ok: pwCheck.hasSymbol, text: '1 sembol (!@#...)' },
                  ].map((r, i) => (
                    <View key={i} style={styles.ruleItem}>
                      <Check size={12} color={r.ok ? '#00B87C' : '#64748B'} />
                      <Text style={[styles.ruleText, { color: r.ok ? '#00B87C' : '#64748B' }]}>{r.text}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={styles.label}>Şifre Tekrarı</Text>
              <TextInput
                style={[
                  styles.input,
                  confirmPassword.length > 0 && {
                    borderColor: password === confirmPassword ? '#00B87C' : '#EF4444',
                  },
                ]}
                placeholder="Şifrenizi tekrar girin"
                placeholderTextColor="#64748B"
                secureTextEntry={!showPw}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />

              <View style={styles.legalWrap}>
                <TouchableOpacity style={styles.checkRow} onPress={() => setTermsAccepted(!termsAccepted)}>
                  {termsAccepted ? <CheckSquare size={20} color="#E11D48" /> : <Square size={20} color="#64748B" />}
                  <Text style={styles.checkText}>
                    <Text style={styles.legalLink} onPress={() => setLegalModalTitle('Kullanıcı Sözleşmesi')}>
                      Kullanıcı Sözleşmesi’ni
                    </Text>{' '}
                    okudum ve kabul ediyorum.
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.checkRow} onPress={() => setKvkkAccepted(!kvkkAccepted)}>
                  {kvkkAccepted ? <CheckSquare size={20} color="#E11D48" /> : <Square size={20} color="#64748B" />}
                  <Text style={styles.checkText}>
                    <Text style={styles.legalLink} onPress={() => setLegalModalTitle('KVKK Aydınlatma Metni')}>
                      KVKK Aydınlatma Metni’ni
                    </Text>{' '}
                    ve kişisel verilerimin işlenmesini kabul ediyorum.
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Kasaya Giriş Yap' : 'Hesabımı Oluştur'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <Modal visible={!!recoveryMode} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={20} color="#E11D48" />
                  <Text style={styles.modalTitle}>
                    {recoveryMode === 'username' ? 'Kullanıcı Adımı Unuttum' : 'Şifre Sıfırlama'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setRecoveryMode(null)}>
                  <X size={22} color="#94A3B8" />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalDesc}>
                {recoveryMode === 'username'
                  ? 'Hesabınıza bağlı e-posta adresini girin, kayıtlı kullanıcı adınızı hemen gösterelim.'
                  : 'Kayıtlı e-posta adresinizi ve kullanıcı adınızı doğrulayarak yeni şifre belirleyin.'}
              </Text>
              <Text style={styles.label}>Kayıtlı E-Posta Adresi</Text>
              <TextInput
                style={styles.input}
                placeholder="ornek@mail.com"
                placeholderTextColor="#64748B"
                keyboardType="email-address"
                autoCapitalize="none"
                value={recEmail}
                onChangeText={setRecEmail}
              />
              {recoveryMode === 'password' && (
                <>
                  <Text style={styles.label}>Kullanıcı Adınız</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="kullanici_adin"
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    value={recUsername}
                    onChangeText={setRecUsername}
                  />
                  <Text style={styles.label}>Yeni Şifre</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Yeni güçlü şifreniz"
                    placeholderTextColor="#64748B"
                    secureTextEntry
                    value={recNewPassword}
                    onChangeText={setRecNewPassword}
                  />
                </>
              )}
              <TouchableOpacity style={styles.submitBtn} onPress={handleRecoverySubmit}>
                <Text style={styles.submitText}>
                  {recoveryMode === 'username' ? 'Kullanıcı Adımı Göster' : 'Yeni Şifreyi Kaydet'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={!!legalModalTitle} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{legalModalTitle}</Text>
                <TouchableOpacity onPress={() => setLegalModalTitle('')}>
                  <X size={22} color="#94A3B8" />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalDesc}>
                Vexa Kişisel Finans Asistanı üzerinde girdiğiniz gelir, gider, borç ve yatırım portföyü kayıtları yalnızca size özel tanımlanan kullanıcı kimliği altında şifreli bulut veritabanında saklanır.
              </Text>
              <TouchableOpacity style={styles.submitBtn} onPress={() => setLegalModalTitle('')}>
                <Text style={styles.submitText}>Okudum, Kapat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0C0E11' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 22, paddingVertical: 40 },
  logoArea: { alignItems: 'center', marginBottom: 22 },
  tagline: { color: '#94A3B8', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginTop: 6 },
  card: {
    backgroundColor: '#14181E',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#252B36',
  },
  switchRow: { flexDirection: 'row', backgroundColor: '#0C0E11', borderRadius: 14, padding: 4, marginBottom: 14 },
  switchBtn: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: 10 },
  switchActive: { backgroundColor: '#E11D48' },
  switchText: { color: '#94A3B8', fontSize: 14, fontWeight: '700' },
  switchTextActive: { color: '#FFFFFF' },
  label: { color: '#CBD5E1', fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#0C0E11',
    borderWidth: 1,
    borderColor: '#252B36',
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    color: '#F8FAFC',
  },
  pwWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C0E11',
    borderWidth: 1,
    borderColor: '#252B36',
    borderRadius: 12,
  },
  pwInput: { flex: 1, padding: 13, fontSize: 14, color: '#F8FAFC' },
  eyeBtn: { paddingHorizontal: 14 },
  forgotRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  forgotText: { color: '#94A3B8', fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
  strengthContainer: {
    marginTop: 10,
    backgroundColor: '#0C0E11',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252B36',
  },
  strengthBars: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  strengthSegment: { flex: 1, height: 5, borderRadius: 99 },
  strengthHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  strengthHint: { color: '#94A3B8', fontSize: 11, fontWeight: '600' },
  strengthLabel: { fontSize: 11, fontWeight: '800' },
  rulesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ruleItem: { flexDirection: 'row', alignItems: 'center', gap: 4, width: '47%' },
  ruleText: { fontSize: 11, fontWeight: '600' },
  legalWrap: { marginTop: 14, gap: 10 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkText: { flex: 1, color: '#94A3B8', fontSize: 12, lineHeight: 18 },
  legalLink: { color: '#E11D48', fontWeight: '700', textDecorationLine: 'underline' },
  submitBtn: { backgroundColor: '#E11D48', paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginTop: 20 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#14181E', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, borderTopWidth: 1, borderColor: '#252B36' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { color: '#F8FAFC', fontSize: 18, fontWeight: '800' },
  modalDesc: { color: '#94A3B8', fontSize: 13, lineHeight: 20, marginBottom: 8 },
});
