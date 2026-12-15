import './StatusBadge.css';

function resolveBadgeVariant(value) {
  const v = String(value || '').toLowerCase();
  if (v.includes('hot') || v.includes('lost') || v.includes('cancel') || v.includes('overdue')) {
    return 'badge-hot';
  }
  if (v.includes('warm') || v.includes('pending') || v.includes('negotiation')) {
    return 'badge-warm';
  }
  if (v.includes('convert') || v.includes('complete') || v.includes('deliver') || v === 'active') {
    return 'badge-success';
  }
  if (v.includes('new') || v.includes('processing') || v.includes('sent')) {
    return 'badge-new';
  }
  if (v.includes('cold') || v === 'inactive') {
    return 'badge-cold';
  }
  return 'badge-neutral';
}

export function StatusBadge({ label, variant }) {
  const cls = variant || resolveBadgeVariant(label);
  return <span className={`status-badge ${cls}`}>{label || '-'}</span>;
}
