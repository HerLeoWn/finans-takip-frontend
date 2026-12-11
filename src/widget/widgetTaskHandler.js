import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FinanceWidget } from './FinanceWidget';
import { NewsLockWidget } from './NewsLockWidget';

const BASE_API = 'https://finans-takip-backend-production.up.railway.app/api';

function getTimeStr() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function buildFinanceProps(dashData, debtsList) {
  const bankAndCash = Number(dashData?.currentBalance || 0);
  const portfolio = Number(dashData?.wallets?.portfolio || 0);
  const totalWorth = bankAndCash + portfolio;
  const weeklySave = Number(dashData?.smartPlan?.recommendedWeeklySave || 0);

  let nextDebtLabel = 'Ödeme Yok';
  if (Array.isArray(debtsList)) {
    const unpaid = debtsList
      .filter((d) => !d.is_paid)
      .sort((a, b) => new Date(a.due_date || '2099-12-31') - new Date(b.due_date || '2099-12-31'));

    if (unpaid.length > 0) {
      const next = unpaid[0];
      const dueStr = String(next.due_date || '').split('T')[0];
      const parts = dueStr.split('-');
      if (parts.length === 3) {
        const dueObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        dueObj.setHours(0, 0, 0, 0);
        const days = Math.round((dueObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        const shortName = String(next.title || 'Borç').split(' ')[0];
        nextDebtLabel = days <= 0 ? `${shortName} • Bugün` : `${shortName} • ${days}g`;
      }
    }
  } else if (dashData?.smartPlan?.nextDebtTitle) {
    nextDebtLabel = String(dashData.smartPlan.nextDebtTitle).split(' ')[0];
  }

  return {
    balance: totalWorth,
    bankAndCash,
    portfolio,
    weeklySave,
    nextDebtLabel,
    updatedAt: getTimeStr(),
  };
}

function buildNewsProps(dashData, fundsData, newsData) {
  const portfolioValue = Number(fundsData?.summary?.totalCurrentValue ?? dashData?.wallets?.portfolio ?? 0);
  const topAsset = Array.isArray(fundsData?.portfolio) && fundsData.portfolio[0] ? fundsData.portfolio[0] : null;
  const topFundLabel = topAsset
    ? `${topAsset.fund_code} • ${Number(topAsset.current_price || topAsset.avg_cost || 0).toFixed(2)} ₺`
    : 'Portföy Aktif';

  const newsList = Array.isArray(newsData) ? newsData : [];
  return {
    portfolioValue,
    topFundLabel,
    newsItems: newsList,
    updatedAt: getTimeStr(),
  };
}

export async function widgetTaskHandler(props) {
  const widgetName = props.widgetInfo?.widgetName;
  if (widgetName !== 'FinanceWidget' && widgetName !== 'NewsLockWidget') return;

  let userId = '1';
  try {
    const savedUser = await AsyncStorage.getItem('vexa_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      if (parsed?.id) userId = String(parsed.id);
    }
  } catch (e) {}

  // 1. Önce telefondaki yerel önbellekten 0ms içinde çiz (Boş widget sorununu kesin önler)
  try {
    const [cDash, cDebts, cFunds, cNews] = await Promise.all([
      AsyncStorage.getItem(`vexa_cache_${userId}_dashboard`),
      AsyncStorage.getItem(`vexa_cache_${userId}_debts`),
      AsyncStorage.getItem(`vexa_cache_${userId}_funds`),
      AsyncStorage.getItem('vexa_cache_market_news'),
    ]);

    const dashObj = cDash ? JSON.parse(cDash) : null;
    const debtsObj = cDebts ? JSON.parse(cDebts) : null;
    const fundsObj = cFunds ? JSON.parse(cFunds) : null;
    const newsObj = cNews ? JSON.parse(cNews) : null;

    if (widgetName === 'FinanceWidget') {
      props.renderWidget(<FinanceWidget {...buildFinanceProps(dashObj, debtsObj)} />);
    } else {
      props.renderWidget(<NewsLockWidget {...buildNewsProps(dashObj, fundsObj, newsObj)} />);
    }
  } catch (e) {}

  // 2. Ardından Railway sunucusundan taze veriyi çekip widget'ı canlı güncelle
  try {
    const headers = { 'x-user-id': userId };
    if (widgetName === 'FinanceWidget') {
      const [dashRes, debtsRes] = await Promise.all([
        fetch(`${BASE_API}/dashboard`, { headers }).then((r) => r.json()),
        fetch(`${BASE_API}/debts`, { headers }).then((r) => r.json()).catch(() => null),
      ]);
      props.renderWidget(<FinanceWidget {...buildFinanceProps(dashRes, debtsRes)} />);
    } else {
      const [dashRes, fundsRes, newsRes] = await Promise.all([
        fetch(`${BASE_API}/dashboard`, { headers }).then((r) => r.json()).catch(() => null),
        fetch(`${BASE_API}/funds`, { headers }).then((r) => r.json()).catch(() => null),
        fetch(`${BASE_API}/market/news`, { headers }).then((r) => r.json()).catch(() => []),
      ]);
      props.renderWidget(<NewsLockWidget {...buildNewsProps(dashRes, fundsRes, newsRes)} />);
    }
  } catch (err) {}
}
