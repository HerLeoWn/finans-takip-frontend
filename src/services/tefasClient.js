import { Platform } from 'react-native';

export function deriveCategoryFromLiveTitle(rawTitle = '', rawCategory = '', assetType = 'Fon') {
  const type = String(assetType || '').trim();
  const combined = `${rawCategory} ${rawTitle}`.toLocaleLowerCase('tr-TR').trim();

  if (type === 'Altın') return 'Altın & Kıymetli Madenler';
  if (type === 'Döviz') return 'Döviz & Nakit Benzeri';
  if (type === 'Eurobond') return 'Eurobond & Döviz Borçlanma';
  if (type === 'Hisse') return 'Yerli Hisse Senedi';
  if (type === 'Kripto') return 'Dijital Varlıklar';

  if (combined) {
    if (combined.includes('para piyasası')) return 'Para Piyasası Fonu';
    if (combined.includes('kısa vadeli borçlanma')) return 'Kısa Vadeli Borçlanma Araçları Fonu';
    if (combined.includes('borçlanma araçları') || combined.includes('özel sektör borçlanma')) {
      return 'Borçlanma Araçları Fonu';
    }
    if (combined.includes('kira sertifikası') || combined.includes('sukuk')) {
      return 'Kira Sertifikası (Sukuk) Fonu';
    }
    if (combined.includes('altın') || combined.includes('kıymetli maden') || combined.includes('gümüş')) {
      return 'Altın & Kıymetli Madenler Fonu';
    }
    if (
      combined.includes('yabancı') ||
      combined.includes('amerika') ||
      combined.includes('avrupa') ||
      combined.includes('teknoloji') ||
      combined.includes('nasdaq') ||
      combined.includes('yarı iletken') ||
      combined.includes('sağlık') ||
      combined.includes('temiz enerji')
    ) {
      return 'Yabancı Hisse & Tematik Fon';
    }
    if (combined.includes('hisse senedi')) return 'Yerli Hisse Senedi Fonu';
    if (combined.includes('katılım')) return 'Katılım Fonu';
    if (combined.includes('fon sepeti')) return 'Fon Sepeti Fonu';
    if (combined.includes('değişken')) return 'Değişken Fon';
    if (combined.includes('karma')) return 'Karma Fon';
    if (combined.includes('serbest')) return 'Serbest Fon';
    if (combined.includes('eurobond')) return 'Eurobond Fonu';
  }

  return type === 'Fon' ? 'Yatırım Fonu (Türü Yükleniyor)' : type || 'Diğer Varlık';
}

function cleanHtmlText(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchTefasMetadataFromDevice(fundCode) {
  if (Platform.OS === 'web') return null;
  const code = String(fundCode || '').trim().toUpperCase();
  if (!code || code.length < 2) return null;

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'tr-TR,tr;q=0.9',
  };

  // 1. Midas Canlı Fon Detay Sayfası (getmidas.com/fon/<kod>/)
  try {
    const midasRes = await fetch(`https://www.getmidas.com/fon/${encodeURIComponent(code.toLowerCase())}/`, {
      headers,
    });
    if (midasRes.ok) {
      const html = await midasRes.text();

      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      let rawName = cleanHtmlText(h1Match ? h1Match[1] : titleMatch ? titleMatch[1] : '');
      rawName = rawName
        .replace(new RegExp(`^${code}\\s*[-–:]?\\s*`, 'i'), '')
        .replace(/Fiyatı.*$/i, '')
        .replace(/\|\s*Midas.*$/i, '')
        .trim();

      const typeMatch =
        html.match(/Fon Türü[\s\S]{0,250}?>\s*([^<]{3,80})\s*</i) ||
        html.match(/Şemsiye Fon Türü[\s\S]{0,250}?>\s*([^<]{3,80})\s*</i) ||
        html.match(/Kategori[\s\S]{0,250}?>\s*([^<]{3,80})\s*</i);
      const rawType = typeMatch ? cleanHtmlText(typeMatch[1]) : '';

      const priceMatch =
        html.match(/Pay Fiyatı[\s\S]{0,300}?₺?\s*([0-9]+,[0-9]{2,6})/i) ||
        html.match(/Son Fiyat[\s\S]{0,300}?₺?\s*([0-9]+,[0-9]{2,6})/i) ||
        html.match(/₺\s*([0-9]+,[0-9]{2,6})/);
      const parsedPrice =
        priceMatch && priceMatch[1]
          ? Number(parseFloat(priceMatch[1].replace(/\./g, '').replace(',', '.')).toFixed(6))
          : null;

      if (rawName || rawType || parsedPrice) {
        return {
          code,
          source: 'Midas',
          title: rawName || code,
          rawCategory: rawType,
          category: deriveCategoryFromLiveTitle(rawName, rawType, 'Fon'),
          price: parsedPrice && !isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
        };
      }
    }
  } catch (e) {}

  // 2. Yedek Canlı Kaynak: FVT Fon Analiz Sayfası
  try {
    const fvtRes = await fetch(`https://fvt.com.tr/fonlar/yatirim-fonlari/${encodeURIComponent(code)}/pozisyon`, {
      headers,
    });
    if (fvtRes.ok) {
      const html = await fvtRes.text();
      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const rawName = cleanHtmlText(h1Match ? h1Match[1] : '').replace(new RegExp(`^${code}\\s*[-–:]?\\s*`, 'i'), '');
      const fvtMatch =
        html.match(/son pay fiyatı\s*([0-9]+,[0-9]{2,6})\s*₺/i) ||
        html.match(/₺([0-9]+,[0-9]{2,6})/);
      const parsedPrice =
        fvtMatch && fvtMatch[1]
          ? Number(parseFloat(fvtMatch[1].replace(/\./g, '').replace(',', '.')).toFixed(6))
          : null;

      if (rawName || parsedPrice) {
        return {
          code,
          source: 'FVT',
          title: rawName || code,
          rawCategory: '',
          category: deriveCategoryFromLiveTitle(rawName, '', 'Fon'),
          price: parsedPrice && !isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
        };
      }
    }
  } catch (e) {}

  // 3. Yedek Canlı Kaynak: Bigpara Fon Sayfası
  try {
    const bpRes = await fetch(`https://bigpara.hurriyet.com.tr/fon/${encodeURIComponent(code.toLowerCase())}/`, {
      headers,
    });
    if (bpRes.ok) {
      const html = await bpRes.text();
      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const rawName = cleanHtmlText(h1Match ? h1Match[1] : '').replace(new RegExp(`^${code}\\s*[-–:]?\\s*`, 'i'), '');
      const valMatch =
        html.match(/Son Fiyat[\s\S]{0,200}?>\s*([0-9]+,[0-9]{2,6})\s*</i) ||
        html.match(/class="value"[^>]*>\s*([0-9]+,[0-9]{2,6})\s*</i);
      const parsedPrice =
        valMatch && valMatch[1]
          ? Number(parseFloat(valMatch[1].replace(/\./g, '').replace(',', '.')).toFixed(6))
          : null;

      if (rawName || parsedPrice) {
        return {
          code,
          source: 'Bigpara',
          title: rawName || code,
          rawCategory: '',
          category: deriveCategoryFromLiveTitle(rawName, '', 'Fon'),
          price: parsedPrice && !isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
        };
      }
    }
  } catch (e) {}

  return null;
}

export async function fetchTefasPriceFromDevice(fundCode) {
  const meta = await fetchTefasMetadataFromDevice(fundCode);
  return meta?.price ?? null;
}
