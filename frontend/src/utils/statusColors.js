export const STATUS_COLOR_MAP = {
  success: { key: 'success', hex: '#16a34a', ring: 'rgba(22, 163, 74, 0.22)', label: 'Confirmed / Ready / Done' },
  info: { key: 'info', hex: '#2563eb', ring: 'rgba(37, 99, 235, 0.22)', label: 'In Progress / Sent' },
  warning: { key: 'warning', hex: '#d97706', ring: 'rgba(217, 119, 6, 0.22)', label: 'Pending / Purchase / Half' },
  danger: { key: 'danger', hex: '#dc2626', ring: 'rgba(220, 38, 38, 0.22)', label: 'Critical / Delayed / Lost' },
  neutral: { key: 'neutral', hex: '#64748b', ring: 'rgba(100, 116, 139, 0.22)', label: 'Enquiry / Not Started' },
};

/**
 * Resolves a semantic color token for Lead Stages, Order Statuses,
 * Purchase Statuses, and general CRM states.
 */
export function resolveStatusColor(status, overrideKey = null) {
  if (overrideKey && STATUS_COLOR_MAP[overrideKey]) {
    return STATUS_COLOR_MAP[overrideKey];
  }

  const v = String(status || '').trim().toLowerCase();
  if (!v) return STATUS_COLOR_MAP.neutral;

  if (
    v.includes('critical') ||
    v.includes('issue') ||
    v.includes('delay') ||
    v.includes('overdue') ||
    v.includes('cancel') ||
    v.includes('lost') ||
    v.includes('hot')
  ) {
    return STATUS_COLOR_MAP.danger;
  }

  if (
    v.includes('order confirm') ||
    v.includes('ready for dispatch') ||
    v.includes('dispatch') ||
    v.includes('deliver') ||
    v.includes('complete') ||
    v.includes('convert') ||
    v === 'received' ||
    v === 'active'
  ) {
    return STATUS_COLOR_MAP.success;
  }

  if (
    v.includes('vendor') ||
    v.includes('under purchase') ||
    v.includes('not purchased') ||
    v.includes('half') ||
    v.includes('negotiation') ||
    v.includes('pending order') ||
    v.includes('quotation preparation') ||
    v.includes('warm')
  ) {
    return STATUS_COLOR_MAP.warning;
  }

  if (
    v.includes('quotation sent') ||
    v.includes('quotation wip') ||
    v.includes('wip') ||
    v.includes('processing') ||
    v.includes('ordered') ||
    v.includes('initial discussion') ||
    v.includes('requirement') ||
    v.includes('new lead') ||
    v.includes('new order')
  ) {
    return STATUS_COLOR_MAP.info;
  }

  return STATUS_COLOR_MAP.neutral;
}
