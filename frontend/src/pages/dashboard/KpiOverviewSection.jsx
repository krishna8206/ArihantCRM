import {
  Users,
  Clock,
  TrendingUp,
  Package,
  CheckCircle2,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { KpiCard } from '../../components/common/KpiCard';
import { formatCurrency, formatDurationMinutes } from '../../utils/formatters';
import './KpiOverviewSection.css';

export function KpiOverviewSection({ dashboard }) {
  if (!dashboard) return null;
  const { leadDashboard, orderDashboard, kpis } = dashboard;

  return (
    <div className="kpi-overview-grid">
      <KpiCard
        title="Total Leads"
        value={leadDashboard?.totalLeads || 0}
        subtitle={`Conversion: ${kpis?.leadConversionRatePercent || 0}%`}
        icon={Users}
        tone="primary"
      />
      <KpiCard
        title="Avg Lead Response"
        value={formatDurationMinutes(kpis?.averageLeadResponseMinutes || 0)}
        subtitle={`Overdue follow-ups: ${leadDashboard?.overdueFollowUps || 0}`}
        icon={Clock}
        tone="warning"
      />
      <KpiCard
        title="Avg Time Spent / Lead"
        value={formatDurationMinutes(kpis?.averageLeadTimeSpentMinutes || 0)}
        subtitle={`Avg conversion: ${formatDurationMinutes(
          kpis?.averageLeadConversionMinutes || 0
        )}`}
        icon={TrendingUp}
        tone="success"
      />
      <KpiCard
        title="Total Orders"
        value={orderDashboard?.totalOrders || 0}
        subtitle={`Completion: ${kpis?.orderCompletionRatePercent || 0}%`}
        icon={Package}
        tone="primary"
      />
      <KpiCard
        title="Pending Orders"
        value={`${kpis?.pendingOrderPercent || 0}%`}
        subtitle={`Delayed: ${orderDashboard?.delayedOrders || 0}`}
        icon={AlertTriangle}
        tone={orderDashboard?.delayedOrders > 0 ? 'danger' : 'warning'}
      />
      <KpiCard
        title="Completed Orders"
        value={orderDashboard?.completedOrders || 0}
        subtitle={`Pending: ${orderDashboard?.pendingOrders || 0}`}
        icon={CheckCircle2}
        tone="success"
      />
      <KpiCard
        title="Total Receivables"
        value={formatCurrency(kpis?.totalOutstandingReceivables || 0)}
        icon={ArrowDownLeft}
        tone="success"
      />
      <KpiCard
        title="Total Payables"
        value={formatCurrency(kpis?.totalOutstandingPayables || 0)}
        icon={ArrowUpRight}
        tone="danger"
      />
    </div>
  );
}
