import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

export function FinanceWidget({ balance = 0, weeklySave = 0, message = 'Veriler bekleniyor...' }) {
  const formattedBalance = Number(balance || 0).toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' ₺';

  const formattedSave = Number(weeklySave || 0).toLocaleString('tr-TR', {
    maximumFractionDigits: 0,
  }) + ' ₺';

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#16191E',
        borderRadius: 20,
        padding: 16,
        justifyContent: 'space-between',
      }}
      clickAction="OPEN_APP"
    >
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <TextWidget text="VEXA" style={{ fontSize: 12, fontWeight: 'bold', color: '#E11D48' }} />
        <TextWidget text={`Kenara Ayrılacak: ${formattedSave}`} style={{ fontSize: 11, color: '#94A3B8' }} />
      </FlexWidget>

      <TextWidget text={formattedBalance} style={{ fontSize: 26, fontWeight: 'bold', color: '#FFFFFF' }} />

      <TextWidget text={message} style={{ fontSize: 11, color: '#CBD5E1' }} maxLines={2} />
    </FlexWidget>
  );
}
