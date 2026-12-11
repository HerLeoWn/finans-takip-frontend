import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FinanceWidget } from './FinanceWidget';

const API_URL = 'https://finans-takip-backend-production.up.railway.app/api/dashboard';

export async function widgetTaskHandler(props) {
  const widgetInfo = props.widgetInfo;
  if (widgetInfo.widgetName !== 'FinanceWidget') return;

  try {
    let userId = '1';
    try {
      const savedUser = await AsyncStorage.getItem('vexa_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed?.id) userId = String(parsed.id);
      }
    } catch (e) {}

    const response = await fetch(API_URL, {
      headers: { 'x-user-id': userId },
    });
    const data = await response.json();

    const totalWorth = Number(data.currentBalance || 0) + Number(data.wallets?.portfolio || 0);

    props.renderWidget(
      <FinanceWidget
        balance={totalWorth}
        weeklySave={data.smartPlan?.recommendedWeeklySave || 0}
        message={data.smartPlan?.widgetMessage || 'Vexa kasa verileri güncel.'}
      />
    );
  } catch (err) {
    props.renderWidget(
      <FinanceWidget
        balance={0}
        weeklySave={0}
        message="Sunucuya bağlanılıyor, tekrar denenecek..."
      />
    );
  }
}
