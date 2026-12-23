export function formatRupiah(amount) {
  const num = Math.round(Number(amount) || 0);
  return `Rp ${num.toLocaleString('id-ID')}`;
}

export function calcFinalPrice(price, discount) {
  const base = Math.max(0, Number(price) || 0);
  const pct = Math.min(Math.max(Number(discount) || 0, 0), 90);
  return Math.round(base * (1 - pct / 100));
}

export function formatDateId(dateInput) {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function orderStatusMeta(status) {
  switch (status) {
    case 'order placed':
      return { label: 'Menunggu Diproses', badge: 'badge-warning' };
    case 'in-transit':
      return { label: 'Sedang Dikirim', badge: 'badge-info' };
    case 'delivered':
      return { label: 'Selesai Diterima', badge: 'badge-success' };
    case 'cancelled':
      return { label: 'Dibatalkan', badge: 'badge-danger' };
    default:
      return { label: status || 'Tidak diketahui', badge: 'badge-neutral' };
  }
}

export function paymentStatusMeta(status) {
  switch (status) {
    case 'paid':
      return { label: 'Lunas', badge: 'badge-success' };
    case 'refunded':
      return { label: 'Dana Dikembalikan', badge: 'badge-info' };
    default:
      return { label: 'Menunggu Pembayaran', badge: 'badge-warning' };
  }
}

export function validatePasswordRule(password) {
  return /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/.test(String(password || ''));
}
