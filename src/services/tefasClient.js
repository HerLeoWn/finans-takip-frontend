import { Platform } from 'react-native';

export async function fetchTefasPriceFromDevice(fundCode) {
  if (Platform.OS === 'web') return null;

  const code = String(fundCode || '').trim().toUpperCase();
  if (!code) return null;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'tr-TR,tr;q=0.9',
  };

  // 1. Midas Fon Detay Sayfası (getmidas.com/fon/hvt/)
  try {
    const midasRes = await fetch(`https://www.getmidas.com/fon/${encodeURIComponent(code.toLowerCase())}/`, {
      headers,
    });
    if (midasRes.ok) {
      const html = await midasRes.text();
      const midasMatch =
        html.match(/Pay Fiyatı[\s\S]{0,300}?₺?\s*([0-9]+,[0-9]{2,6})/i) ||
        html.match(/Son Fiyat[\s\S]{0,300}?₺?\s*([0-9]+,[0-9]{2,6})/i) ||
        html.match(/₺\s*([0-9]+,[0-9]{2,6})/);
      if (midasMatch && midasMatch[1]) {
        const p = parseFloat(midasMatch[1].replace(/\./g, '').replace(',', '.'));
        if (p && !isNaN(p) && p > 0) return Number(p.toFixed(6));
      }
    }
  } catch (e) {}

  // 2. FVT Fon Analiz Sayfası
  try {
    const fvtRes = await fetch(`https://fvt.com.tr/fonlar/yatirim-fonlari/${encodeURIComponent(code)}/pozisyon`, {
      headers,
    });
    if (fvtRes.ok) {
      const html = await fvtRes.text();
      const fvtMatch =
        html.match(/son pay fiyatı\s*([0-9]+,[0-9]{2,6})\s*₺/i) ||
        html.match(/₺([0-9]+,[0-9]{2,6})/);
      if (fvtMatch && fvtMatch[1]) {
        const p = parseFloat(fvtMatch[1].replace(/\./g, '').replace(',', '.'));
        if (p && !isNaN(p) && p > 0) return Number(p.toFixed(6));
      }
    }
  } catch (e) {}

  // 3. Bigpara Fon Sayfası
  try {
    const bpRes = await fetch(`https://bigpara.hurriyet.com.tr/fon/${encodeURIComponent(code.toLowerCase())}/`, {
      headers,
    });
    if (bpRes.ok) {
      const html = await bpRes.text();
      const valMatch =
        html.match(/Son Fiyat[\s\S]{0,200}?>\s*([0-9]+,[0-9]{2,6})\s*</i) ||
        html.match(/class="value"[^>]*>\s*([0-9]+,[0-9]{2,6})\s*</i);
      if (valMatch && valMatch[1]) {
        const p = parseFloat(valMatch[1].replace(/\./g, '').replace(',', '.'));
        if (p && !isNaN(p) && p > 0) return Number(p.toFixed(6));
      }
    }
  } catch (e) {}

  return null;
}
