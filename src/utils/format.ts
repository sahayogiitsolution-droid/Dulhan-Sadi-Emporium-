import { GstSlab, MembershipTier } from '../types/erp';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatMeters(meters: number): string {
  const safe = Number.isFinite(meters) ? meters : 0;
  return `${safe.toFixed(2)} m`;
}

export function formatDateShort(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function todayYMD(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthYM(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function calculateGstRate(
  unitPrice: number,
  category: 'readymade' | 'fabric' | 'combo',
  slabs: GstSlab[]
): number {
  const effectiveCategory = category === 'combo' ? 'readymade' : category;
  // First check category-specific slabs, then 'all'
  const matched =
    slabs.find(
      (s) =>
        s.appliesTo === effectiveCategory &&
        unitPrice >= s.minPrice &&
        (s.maxPrice === null || unitPrice <= s.maxPrice)
    ) ||
    slabs.find(
      (s) =>
        s.appliesTo === 'all' &&
        unitPrice >= s.minPrice &&
        (s.maxPrice === null || unitPrice <= s.maxPrice)
    );
  return matched ? matched.ratePercent : unitPrice <= 1000 ? 5 : 12;
}

export function determineTier(
  totalSpend: number,
  tiers: MembershipTier[]
): 'Silver' | 'Gold' | 'Platinum' {
  const sorted = [...tiers].sort((a, b) => b.minSpend - a.minSpend);
  const found = sorted.find((t) => totalSpend >= t.minSpend);
  return found ? found.name : 'Silver';
}

export function generateBarcode(prefix: string): string {
  const num = Math.floor(10000000 + Math.random() * 89999999);
  return `${prefix}${num}`;
}

export function encodeSecretCost(cost: number): string {
  // Traditional garment merchant cipher: V A S T R A L O M X -> 1 2 3 4 5 6 7 8 9 0
  const map: Record<string, string> = {
    '1': 'V',
    '2': 'A',
    '3': 'S',
    '4': 'T',
    '5': 'R',
    '6': 'K',
    '7': 'L',
    '8': 'O',
    '9': 'M',
    '0': 'X',
  };
  return String(Math.round(cost))
    .split('')
    .map((ch) => map[ch] || ch)
    .join('');
}

export function generateOTP(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function daysSince(isoDate: string): number {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)));
}
