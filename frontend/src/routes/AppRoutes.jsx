import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { MainLayout } from '../layouts/MainLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoginPage } from '../pages/auth/LoginPage';
import { UsersManagementPage } from '../pages/admin/UsersManagementPage';
import { RolesPermissionsPage } from '../pages/admin/RolesPermissionsPage';
import { SystemSettingsPage } from '../pages/admin/SystemSettingsPage';
import { AuditLogsPage } from '../pages/admin/AuditLogsPage';
import { LeadsListPage } from '../pages/leads/LeadsListPage';
import { LeadPipelinePage } from '../pages/leads/LeadPipelinePage';
import { LeadDetailPage } from '../pages/leads/LeadDetailPage';
import { FollowUpManagerPage } from '../pages/leads/FollowUpManagerPage';
import { CustomersPage } from '../pages/customers/CustomersPage';
import { OrdersListPage } from '../pages/orders/OrdersListPage';
import { OrderDetailPage } from '../pages/orders/OrderDetailPage';
import { VendorsPage } from '../pages/orders/VendorsPage';
import { LedgerOverviewPage } from '../pages/ledger/LedgerOverviewPage';
import { LedgerAccountDetailPage } from '../pages/ledger/LedgerAccountDetailPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { ReportsPage } from '../pages/reports/ReportsPage';
import { NotificationsPage } from '../pages/notifications/NotificationsPage';
import { MODULES, PERMISSIONS } from '../config/constants';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route element={<ProtectedRoute module={MODULES.DASHBOARD} permission={PERMISSIONS.VIEW} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.LEADS} permission={PERMISSIONS.VIEW} />}>
            <Route path="/leads" element={<LeadsListPage />} />
            <Route path="/leads/pipeline" element={<LeadPipelinePage />} />
            <Route path="/leads/:id" element={<LeadDetailPage />} />
            <Route path="/follow-ups" element={<FollowUpManagerPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.CUSTOMERS} permission={PERMISSIONS.VIEW} />}>
            <Route path="/customers" element={<CustomersPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.ORDERS} permission={PERMISSIONS.VIEW} />}>
            <Route path="/orders" element={<OrdersListPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.VENDORS} permission={PERMISSIONS.VIEW} />}>
            <Route path="/vendors" element={<VendorsPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.LEDGER} permission={PERMISSIONS.VIEW} />}>
            <Route path="/ledger" element={<LedgerOverviewPage />} />
            <Route path="/ledger/accounts/:id" element={<LedgerAccountDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.REPORTS} permission={PERMISSIONS.VIEW} />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.NOTIFICATIONS} permission={PERMISSIONS.VIEW} />}>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>

          <Route element={<ProtectedRoute module={MODULES.ADMIN} permission={PERMISSIONS.VIEW} />}>
            <Route path="/admin/users" element={<UsersManagementPage />} />
            <Route path="/admin/roles" element={<RolesPermissionsPage />} />
            <Route path="/admin/settings" element={<SystemSettingsPage />} />
            <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
