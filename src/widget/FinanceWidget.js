import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

function safeFormatTL(val, decimals = 2) {
  const num = Number(val || 0);
  const fixed = num.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decimals > 0 ? `${withDots},${decPart} ₺` : `${withDots} ₺`;
}

export function FinanceWidget({
  balance = 0,
  bankAndCash = 0,
  portfolio = 0,
  weeklySave = 0,
  nextDebtLabel = 'Borç Yok',
  updatedAt = '',
}) {
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#111318',
        borderRadius: 22,
        padding: 14,
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#262A34',
      }}
      clickAction="OPEN_APP"
    >
      {/* Üst Başlık ve Canlı Yenile */}
      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: 'match_parent',
        }}
      >
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
          <FlexWidget
            style={{
              backgroundColor: '#E11D48',
              borderRadius: 6,
              paddingHorizontal: 7,
              paddingVertical: 2,
              marginRight: 6,
            }}
          >
            <TextWidget text="VEXA" style={{ fontSize: 10, fontWeight: 'bold', color: '#FFFFFF' }} />
          </FlexWidget>
          <TextWidget
            text={updatedAt ? `Güncel • ${updatedAt}` : 'Finans Özeti'}
            style={{ fontSize: 10, color: '#94A3B8' }}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            backgroundColor: '#1E293B',
            borderRadius: 10,
            paddingHorizontal: 8,
            paddingVertical: 3,
          }}
          clickAction="REFRESH_WIDGET"
        >
          <TextWidget text="↻ Yenile" style={{ fontSize: 10, fontWeight: 'bold', color: '#38BDF8' }} />
        </FlexWidget>
      </FlexWidget>

      {/* Orta Ana Bakiye ve Haftalık Hedef */}
      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: 'match_parent',
          marginVertical: 4,
        }}
      >
        <FlexWidget style={{ flexDirection: 'column' }}>
          <TextWidget text="TOPLAM NET VARLIK" style={{ fontSize: 9, color: '#94A3B8', fontWeight: 'bold' }} />
          <TextWidget
            text={safeFormatTL(balance, 2)}
            style={{ fontSize: 23, fontWeight: 'bold', color: '#FFFFFF', marginTop: 2 }}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            backgroundColor: '#064E3B',
            borderRadius: 12,
            paddingHorizontal: 10,
            paddingVertical: 6,
            flexDirection: 'column',
            alignItems: 'flex-end',
          }}
        >
          <TextWidget text="Kenara Ayrılacak" style={{ fontSize: 9, color: '#6EE7B7' }} />
          <TextWidget
            text={safeFormatTL(weeklySave, 0)}
            style={{ fontSize: 13, fontWeight: 'bold', color: '#10B981', marginTop: 1 }}
          />
        </FlexWidget>
      </FlexWidget>

      {/* Alt 3'lü Mikro Bilgi Kartları */}
      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: 'match_parent',
        }}
      >
        <FlexWidget
          style={{
            flex: 1,
            backgroundColor: '#1A1E26',
            borderRadius: 10,
            paddingHorizontal: 8,
            paddingVertical: 6,
            marginRight: 4,
          }}
        >
          <TextWidget text="Nakit & Banka" style={{ fontSize: 9, color: '#94A3B8' }} />
          <TextWidget
            text={safeFormatTL(bankAndCash, 0)}
            style={{ fontSize: 11, fontWeight: 'bold', color: '#F8FAFC', marginTop: 2 }}
            maxLines={1}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            flex: 1,
            backgroundColor: '#1A1E26',
            borderRadius: 10,
            paddingHorizontal: 8,
            paddingVertical: 6,
            marginHorizontal: 2,
          }}
        >
          <TextWidget text="Yatırım" style={{ fontSize: 9, color: '#6EE7B7' }} />
          <TextWidget
            text={safeFormatTL(portfolio, 0)}
            style={{ fontSize: 11, fontWeight: 'bold', color: '#10B981', marginTop: 2 }}
            maxLines={1}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            flex: 1.2,
            backgroundColor: '#1A1E26',
            borderRadius: 10,
            paddingHorizontal: 8,
            paddingVertical: 6,
            marginLeft: 4,
          }}
        >
          <TextWidget text="Sonraki Ödeme" style={{ fontSize: 9, color: '#FDA4AF' }} />
          <TextWidget
            text={nextDebtLabel}
            style={{ fontSize: 10, fontWeight: 'bold', color: '#FB7185', marginTop: 2 }}
            maxLines={1}
          />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}
