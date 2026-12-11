import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const BASE_URL = 'https://finans-takip-backend-production.up.railway.app/api';

let activeUserId = 1;

export const setApiUserId = (id) => {
  activeUserId = id || 1;
};

export const getApiUserId = () => activeUserId;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 12000,
});

api.interceptors.request.use((config) => {
  config.headers['x-user-id'] = String(activeUserId);
  return config;
});

// Anlık önbellek yardımcıları (Uygulama açılış hızını sıfır gecikmeye indirir)
export const getCachedData = async (key) => {
  try {
    const raw = await AsyncStorage.getItem(`vexa_cache_${activeUserId}_${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const setCachedData = async (key, data) => {
  try {
    await AsyncStorage.setItem(`vexa_cache_${activeUserId}_${key}`, JSON.stringify(data));
  } catch (e) {}
};

export const registerUser = (payload) => api.post('/auth/register', payload).then(res => res.data);
export const loginUser = (payload) => api.post('/auth/login', payload).then(res => res.data);
export const forgotUsername = (email) => api.post('/auth/forgot-username', { email }).then(res => res.data);
export const resetPassword = (payload) => api.post('/auth/reset-password', payload).then(res => res.data);

export const getDashboard = async () => {
  const data = await api.get('/dashboard').then(res => res.data);
  setCachedData('dashboard', data);
  return data;
};
export const getSettings = () => api.get('/settings').then(res => res.data);
export const saveSettings = (payload) => api.post('/settings', payload).then(res => res.data);
export const addIncomeSource = (payload) => api.post('/income-sources', payload).then(res => res.data);
export const deleteIncomeSource = (id) => api.delete(`/income-sources/${id}`).then(res => res.data);
export const addTransaction = (payload) => api.post('/transactions', payload).then(res => res.data);
export const updateTransaction = (id, payload) => api.put(`/transactions/${id}`, payload).then(res => res.data);
export const deleteTransaction = (id) => api.delete(`/transactions/${id}`).then(res => res.data);

export const getDebts = async () => {
  const data = await api.get('/debts').then(res => res.data);
  setCachedData('debts', data);
  return data;
};
export const addDebt = (payload) => api.post('/debts', payload).then(res => res.data);
export const updateDebt = (id, payload) => api.put(`/debts/${id}`, payload).then(res => res.data);
export const deleteDebt = (id) => api.delete(`/debts/${id}`).then(res => res.data);
export const partialPayDebt = (id, pay_amount) => api.patch(`/debts/${id}/partial-pay`, { pay_amount }).then(res => res.data);
export const markDebtPaid = (id) => api.patch(`/debts/${id}/pay`).then(res => res.data);
export const payDebt = markDebtPaid;

export const getFunds = async () => {
  const data = await api.get('/funds').then(res => res.data);
  setCachedData('funds', data);
  return data;
};
export const addFundTransaction = (payload) => api.post('/funds', payload).then(res => res.data);
export const updateFundTransaction = (id, payload) => api.put(`/funds/${id}`, payload).then(res => res.data);
export const deleteFundTransaction = (id) => api.delete(`/funds/${id}`).then(res => res.data);
export const syncMarketPrices = () => api.post('/funds/sync').then(res => res.data);
export const getPortfolioNews = () => api.get('/funds/news').then(res => res.data);
export const deletePortfolioAlert = (id) => api.delete(`/funds/alerts/${id}`).then(res => res.data);
export const clearPortfolioAlerts = () => api.delete('/funds/alerts').then(res => res.data);
export const updateAssetPrice = (fund_code, current_price) => api.post('/funds/price', { fund_code, current_price }).then(res => res.data);
export const getGoals = () => api.get('/goals').then(res => res.data);
export const addGoal = (payload) => api.post('/goals', payload).then(res => res.data);
export const contributeGoal = (id, add_amount) => api.patch(`/goals/${id}/contribute`, { add_amount }).then(res => res.data);
export const deleteGoal = (id) => api.delete(`/goals/${id}`).then(res => res.data);
export const getSummaryReport = () => api.get('/reports/summary').then(res => res.data);
export const savePushToken = (pushToken) => api.post('/push-token', { pushToken }).then(res => res.data);

export default api;


// Global Sunucu Hata / Çökme (404 / 502 / Offline) Olay Dinleyicisi
let serverErrorListeners = [];
export function subscribeServerError(listener) {
  serverErrorListeners.push(listener);
  return () => {
    serverErrorListeners = serverErrorListeners.filter((l) => l !== listener);
  };
}
function emitServerError(errInfo) {
  serverErrorListeners.forEach((fn) => fn(errInfo));
}

api.defaults.timeout = 9000;

api.interceptors.response.use(
  (response) => {
    emitServerError(null);
    return response;
  },
  async (error) => {
    const config = error.config || {};
    const status = error.response?.status;

    // 502 / 503 / 504 veya Network Error durumunda 1 kez sessizce yeniden dene
    if (!config._retried && (!status || status >= 500)) {
      config._retried = true;
      await new Promise((r) => setTimeout(r, 900));
      return api(config);
    }

    if (!status || status === 404 || status === 502 || status === 503 || status >= 500) {
      emitServerError({
        status: status || 'OFFLINE',
        message:
          status === 404
            ? 'İstenen servis uç noktası bulunamadı (404).'
            : status === 502 || status === 503
            ? 'Vexa sunucusu şu an uyanıyor veya geçici bakım modunda (502).'
            : 'Sunucuya ulaşılamıyor. İnternet bağlantını kontrol edip tekrar dene.',
      });
    }
    return Promise.reject(error);
  }
);

export const pingBackendWarmup = () => api.get('/health', { timeout: 5000 }).catch(() => null);
export const checkAppVersion = () => api.get('/app-version', { timeout: 5000 }).then((r) => r.data).catch(() => null);
