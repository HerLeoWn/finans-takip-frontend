import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

function safeFormatTL(val, decimals = 2) {
  const num = Number(val || 0);
  const fixed = num.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decimals > 0 ? `${withDots},${decPart} ₺` : `${withDots} ₺`;
}

export function NewsLockWidget({
  portfolioValue = 0,
  topFundLabel = 'Portföy Takibi',
  newsItems = [],
  updatedAt = '',
}) {
  const displayNews =
    Array.isArray(newsItems) && newsItems.length > 0
      ? newsItems.slice(0, 3)
      : [
          { code: 'PİYASA', title: 'Portföy varlıkların için güncel piyasa akışı izleniyor.' },
          { code: 'VEXA', title: 'Canlı haber akışı için yenile butonuna dokun.' },
        ];

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: '#0D1117',
        borderRadius: 20,
        padding: 13,
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#272E3B',
      }}
      clickAction="OPEN_APP"
    >
      {/* Üst Piyasa Şeridi */}
      <FlexWidget
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: 'match_parent',
          marginBottom: 4,
        }}
      >
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
          <FlexWidget
            style={{
              backgroundColor: '#E11D48',
              borderRadius: 5,
              paddingHorizontal: 6,
              paddingVertical: 2,
              marginRight: 6,
            }}
          >
            <TextWidget text="PİYASA & HABER" style={{ fontSize: 9, fontWeight: 'bold', color: '#FFFFFF' }} />
          </FlexWidget>
          <TextWidget text={topFundLabel} style={{ fontSize: 10, fontWeight: 'bold', color: '#00B87C' }} />
        </FlexWidget>

        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }} clickAction="REFRESH_WIDGET">
          <TextWidget
            text={`${safeFormatTL(portfolioValue, 0)}  ↻`}
            style={{ fontSize: 10, fontWeight: 'bold', color: '#E2E8F0' }}
          />
        </FlexWidget>
      </FlexWidget>

      {/* Haber Başlıkları Listesi (Kilit Ekranı Okunabilirliği) */}
      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        {displayNews.map((item, idx) => (
          <FlexWidget
            key={idx}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#161B24',
              borderRadius: 8,
              paddingHorizontal: 8,
              paddingVertical: 5,
              marginTop: idx === 0 ? 0 : 4,
              width: 'match_parent',
            }}
          >
            <TextWidget
              text={`• [${item.code || 'FON'}] `}
              style={{ fontSize: 10, fontWeight: 'bold', color: '#FB7185' }}
            />
            <TextWidget
              text={item.title || ''}
              style={{ fontSize: 10, color: '#F1F5F9', flex: 1 }}
              maxLines={1}
            />
          </FlexWidget>
        ))}
      </FlexWidget>

      {updatedAt ? (
        <TextWidget
          text={`Son güncelleme: ${updatedAt}`}
          style={{ fontSize: 9, color: '#64748B', marginTop: 3 }}
        />
      ) : null}
    </FlexWidget>
  );
}
