import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Package, BookOpen, ArrowRight } from 'lucide-react';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { BarChartWidget } from '../../components/charts/BarChartWidget';
import { PieChartWidget } from '../../components/charts/PieChartWidget';
import { LineTrendWidget } from '../../components/charts/LineTrendWidget';
import { KpiOverviewSection } from './KpiOverviewSection';
import { useAuth } from '../../hooks/useAuth';
import { MODULES, PERMISSIONS } from '../../config/constants';
import { getDashboard, getRecentActivity } from '../../services/dashboardService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import './DashboardPage.css';

export function DashboardPage() {
  const navigate = useNavigate();
  const { can } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [recent, setRecent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [dashData, recentData] = await Promise.all([
          getDashboard(),
          getRecentActivity().catch(() => null),
        ]);
        setDashboard(dashData);
        setRecent(recentData);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="card">
        <Loader text="Loading centralised dashboard..." />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Centralised Business Dashboard</h1>
          <p className="page-subtitle">
            Real-time operational overview across Lead, Order, and Ledger modules.
          </p>
        </div>
      </div>

      {error && <div className="alert-error dash-error">{error}</div>}

      {/* Module Quick Navigation Cards */}
      <div className="dash-module-nav-grid">
        {can(MODULES.LEADS, PERMISSIONS.VIEW) && (
          <button type="button" className="card dash-nav-card" onClick={() => navigate('/leads')}>
            <div className="dash-nav-top">
              <div className="dash-nav-icon">
                <Users size={18} />
              </div>
              <ArrowRight size={16} />
            </div>
            <h3>Lead Management</h3>
            <p>
              {dashboard?.leadDashboard?.totalLeads || 0} leads •{' '}
              {dashboard?.leadDashboard?.pendingFollowUps || 0} upcoming follow-ups
            </p>
          </button>
        )}

        {can(MODULES.ORDERS, PERMISSIONS.VIEW) && (
          <button type="button" className="card dash-nav-card" onClick={() => navigate('/orders')}>
            <div className="dash-nav-top">
              <div className="dash-nav-icon">
                <Package size={18} />
              </div>
              <ArrowRight size={16} />
            </div>
            <h3>Order Management</h3>
            <p>
              {dashboard?.orderDashboard?.totalOrders || 0} orders •{' '}
              {dashboard?.orderDashboard?.delayedOrders || 0} delayed
            </p>
          </button>
        )}

        {can(MODULES.LEDGER, PERMISSIONS.VIEW) && (
          <button type="button" className="card dash-nav-card" onClick={() => navigate('/ledger')}>
            <div className="dash-nav-top">
              <div className="dash-nav-icon">
                <BookOpen size={18} />
              </div>
              <ArrowRight size={16} />
            </div>
            <h3>Ledger Management</h3>
            <p>
              Receivables: {formatCurrency(dashboard?.ledgerDashboard?.totalReceivables || 0)}
            </p>
          </button>
        )}
      </div>

      <KpiOverviewSection dashboard={dashboard} />

      <div className="dash-charts-grid">
        <PieChartWidget
          title="Lead Category Distribution"
          data={dashboard?.leadDashboard?.categoryDistribution || []}
        />
        <BarChartWidget
          title="Stage-Wise Lead Distribution"
          data={dashboard?.leadDashboard?.stageDistribution || []}
          color="#2563eb"
        />
        <BarChartWidget
          title="Stage-Wise Pending Duration (Hours)"
          data={dashboard?.leadDashboard?.stagePendingDuration || []}
          dataKey="avgPendingHours"
          color="#d97706"
        />
        <PieChartWidget
          title="Order Status Distribution"
          data={dashboard?.orderDashboard?.statusDistribution || []}
        />
        <BarChartWidget
          title="Vendor-Wise Order Distribution"
          data={dashboard?.orderDashboard?.vendorOrderDistribution || []}
          nameKey="vendorName"
          color="#1d428a"
        />
        <LineTrendWidget
          title="Monthly Lead Activity Trend"
          data={dashboard?.charts?.monthlyLeadTrend || []}
          color="#2563eb"
        />
        <LineTrendWidget
          title="Monthly Order Activity Trend"
          data={dashboard?.charts?.monthlyOrderTrend || []}
          color="#16a34a"
        />
      </div>

      {recent && (
        <div className="dash-recent-grid">
          <div className="card">
            <h3 className="dash-recent-title">Recent Leads</h3>
            <div className="dash-recent-list">
              {(recent.recentLeads || []).map((l) => (
                <button
                  key={l._id}
                  type="button"
                  className="dash-recent-item"
                  onClick={() => navigate(`/leads/${l._id}`)}
                >
                  <div>
                    <strong>{l.leadName}</strong>
                    <span>{l.companyName || formatDate(l.leadCreationDate)}</span>
                  </div>
                  <StatusBadge label={l.category} />
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="dash-recent-title">Recent Orders</h3>
            <div className="dash-recent-list">
              {(recent.recentOrders || []).map((o) => (
                <button
                  key={o._id}
                  type="button"
                  className="dash-recent-item"
                  onClick={() => navigate(`/orders/${o._id}`)}
                >
                  <div>
                    <strong>{o.orderNumber}</strong>
                    <span>{o.customerName}</span>
                  </div>
                  <StatusBadge label={o.currentStatus} />
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="dash-recent-title">Recent Ledger Entries</h3>
            <div className="dash-recent-list">
              {(recent.recentTransactions || []).map((t) => (
                <div key={t._id} className="dash-recent-item">
                  <div>
                    <strong>{t.ledgerAccount?.accountName || '-'}</strong>
                    <span>{t.description}</span>
                  </div>
                  <strong>
                    {t.debitAmount
                      ? `+${formatCurrency(t.debitAmount)}`
                      : `-${formatCurrency(t.creditAmount)}`}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
