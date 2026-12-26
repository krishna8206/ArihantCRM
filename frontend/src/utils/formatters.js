export function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDurationMinutes(totalMinutes) {
  const minsVal = Math.round(Number(totalMinutes || 0));
  if (minsVal <= 0) return '0m';
  const days = Math.floor(minsVal / 1440);
  const hours = Math.floor((minsVal % 1440) / 60);
  const mins = minsVal % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins || !parts.length) parts.push(`${mins}m`);
  return parts.join(' ');
}

export function getFollowUpScheduleState(scheduledDate, status = 'Pending') {
  if (status !== 'Pending' || !scheduledDate) return 'normal';
  const d = new Date(scheduledDate);
  if (Number.isNaN(d.getTime())) return 'normal';

  const scheduledKey = d.toISOString().slice(0, 10);
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  if (scheduledKey < todayKey) return 'overdue';
  if (scheduledKey === todayKey) return 'today';
  return 'upcoming';
}

export function buildWhatsAppUrl(mobileNumber, defaultCountryCode = '91') {
  const digits = String(mobileNumber || '').replace(/\D/g, '');
  if (!digits) return null;
  const fullNumber = digits.length === 10 ? `${defaultCountryCode}${digits}` : digits;
  return `https://wa.me/${fullNumber}`;
}
