import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Clock,
  TrendingUp,
  Package,
  CheckCircle2,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { KpiCard } from '../../components/common/KpiCard';
import { formatCurrency, formatDurationMinutes } from '../../utils/formatters';
import './KpiOverviewSection.css';

const STORAGE_KEY = 'arihant_hidden_analytics_kpis';

function readHiddenKeys() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function KpiOverviewSection({ dashboard }) {
  const [hiddenKeys, setHiddenKeys] = useState(readHiddenKeys);
  const [customizing, setCustomizing] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(hiddenKeys));
    } catch {
      // Ignore storage quota errors
    }
  }, [hiddenKeys]);

  const kpiItems = useMemo(() => {
    if (!dashboard) return [];
    const { leadDashboard, orderDashboard, kpis } = dashboard;
    return [
      {
        key: 'totalLeads',
        title: 'Total Leads',
        value: leadDashboard?.totalLeads || 0,
        subtitle: `Conversion: ${kpis?.leadConversionRatePercent || 0}%`,
        icon: Users,
        tone: 'primary',
      },
      {
        key: 'avgLeadResponse',
        title: 'Avg Lead Response',
        value: formatDurationMinutes(kpis?.averageLeadResponseMinutes || 0),
        subtitle: `Overdue follow-ups: ${leadDashboard?.overdueFollowUps || 0}`,
        icon: Clock,
        tone: 'warning',
      },
      {
        key: 'avgLeadTimeSpent',
        title: 'Avg Time Spent / Lead',
        value: formatDurationMinutes(kpis?.averageLeadTimeSpentMinutes || 0),
        subtitle: `Avg conversion: ${formatDurationMinutes(
          kpis?.averageLeadConversionMinutes || 0
        )}`,
        icon: TrendingUp,
        tone: 'success',
      },
      {
        key: 'totalOrders',
        title: 'Total Orders',
        value: orderDashboard?.totalOrders || 0,
        subtitle: `Completion: ${kpis?.orderCompletionRatePercent || 0}%`,
        icon: Package,
        tone: 'primary',
      },
      {
        key: 'pendingOrders',
        title: 'Pending Orders',
        value: `${kpis?.pendingOrderPercent || 0}%`,
        subtitle: `Delayed: ${orderDashboard?.delayedOrders || 0}`,
        icon: AlertTriangle,
        tone: orderDashboard?.delayedOrders > 0 ? 'danger' : 'warning',
      },
      {
        key: 'completedOrders',
        title: 'Completed Orders',
        value: orderDashboard?.completedOrders || 0,
        subtitle: `Pending: ${orderDashboard?.pendingOrders || 0}`,
        icon: CheckCircle2,
        tone: 'success',
      },
      {
        key: 'totalReceivables',
        title: 'Total Receivables',
        value: formatCurrency(kpis?.totalOutstandingReceivables || 0),
        icon: ArrowDownLeft,
        tone: 'success',
      },
      {
        key: 'totalPayables',
        title: 'Total Payables',
        value: formatCurrency(kpis?.totalOutstandingPayables || 0),
        icon: ArrowUpRight,
        tone: 'danger',
      },
    ];
  }, [dashboard]);

  if (!dashboard) return null;

  function toggleTile(key) {
    setHiddenKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  const visibleItems = kpiItems.filter((item) => !hiddenKeys.includes(item.key));

  return (
    <div className="kpi-section-wrap">
      <div className="kpi-toolbar">
        <div className="kpi-toolbar-actions">
          {hiddenKeys.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setHiddenKeys([])}
            >
              <RotateCcw size={13} /> Show All ({hiddenKeys.length} hidden)
            </button>
          )}
          <button
            type="button"
            className={`btn btn-sm ${customizing ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setCustomizing((prev) => !prev)}
          >
            <SlidersHorizontal size={13} /> {customizing ? 'Done Customizing' : 'Customize Tiles'}
          </button>
        </div>
      </div>

      {customizing && (
        <div className="card kpi-customizer-panel">
          <span className="kpi-customizer-label">Visible Metric Tiles:</span>
          <div className="kpi-customizer-chips">
            {kpiItems.map((item) => {
              const visible = !hiddenKeys.includes(item.key);
              return (
                <label key={item.key} className={`kpi-chip ${visible ? 'is-visible' : ''}`}>
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => toggleTile(item.key)}
                  />
                  <span>{item.title}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div className="kpi-overview-grid">
        {visibleItems.map((item) => (
          <div key={item.key} className="kpi-tile-wrap">
            <KpiCard
              title={item.title}
              value={item.value}
              subtitle={item.subtitle}
              icon={item.icon}
              tone={item.tone}
            />
            {customizing && (
              <button
                type="button"
                className="kpi-tile-hide-btn"
                title={`Hide ${item.title}`}
                aria-label={`Hide ${item.title}`}
                onClick={() => toggleTile(item.key)}
              >
                <EyeOff size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
