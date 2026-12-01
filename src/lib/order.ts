/**
 * Quote / order requests: the shared shape and the answer lists (VI / EN).
 * Used by the form (browser), the API and the email templates (server).
 */
import type { Locale } from '@/i18n';

export type OrderItem = { slug: string; name: string; finish: string; fabric: string; qty: number };

export type OrderRequest = {
  ref: string;
  locale: Locale;
  createdAt: string;
  customerType: string;
  company: string;
  name: string;
  email: string;
  phone: string;
  projectType: string;
  projectLocation: string;
  items: OrderItem[];
  delivery: string; // "2027-03" (month) or ""
  address: string;
  budget: string;
  drawings: 'yes' | 'no';
  notes: string;
};

type Choice = { key: string; vi: string; en: string };

export const CUSTOMER_TYPES: Choice[] = [
  { key: 'investor', vi: 'Chủ đầu tư / dự án', en: 'Developer / project owner' },
  { key: 'distributor', vi: 'Nhà phân phối / đại lý', en: 'Distributor / dealer' },
  { key: 'designer', vi: 'Kiến trúc sư / đơn vị thiết kế', en: 'Architect / designer' },
  { key: 'retail', vi: 'Khách hàng cá nhân', en: 'Private client' },
];

export const PROJECT_TYPES: Choice[] = [
  { key: 'hospitality', vi: 'Khách sạn / resort', en: 'Hotel / resort' },
  { key: 'fnb', vi: 'Nhà hàng / café', en: 'Restaurant / café' },
  { key: 'residential', vi: 'Nhà ở / biệt thự', en: 'Home / villa' },
  { key: 'commercial', vi: 'Văn phòng / thương mại', en: 'Office / commercial' },
  { key: 'stock', vi: 'Nhập hàng để bán lại', en: 'Stock for resale' },
  { key: 'other', vi: 'Khác', en: 'Other' },
];

export const BUDGETS: Choice[] = [
  { key: 'lt100', vi: 'Dưới 100 triệu ₫', en: 'Under 100 million VND' },
  { key: '100-500', vi: '100 – 500 triệu ₫', en: '100 – 500 million VND' },
  { key: '500-2000', vi: '500 triệu – 2 tỷ ₫', en: '500 million – 2 billion VND' },
  { key: 'gt2000', vi: 'Trên 2 tỷ ₫', en: 'Over 2 billion VND' },
  { key: 'open', vi: 'Chưa xác định', en: 'Not decided yet' },
];

export const label = (list: Choice[], key: string, locale: Locale) => {
  const c = list.find((x) => x.key === key);
  return c ? c[locale] : key;
};

/** "2027-03" → "03/2027" (vi) or "March 2027" (en). */
export const monthLabel = (ym: string, locale: Locale) => {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return locale === 'vi' ? `${String(m).padStart(2, '0')}/${y}` : new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};
