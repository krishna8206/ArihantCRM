import './KpiCard.css';

export function KpiCard({ title, value, subtitle, icon: Icon, tone = 'primary' }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card-body">
        <span className="kpi-card-title">{title}</span>
        <strong className="kpi-card-value">{value}</strong>
        {subtitle && <span className="kpi-card-sub">{subtitle}</span>}
      </div>
      {Icon && (
        <div className={`kpi-card-icon kpi-tone-${tone}`}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
