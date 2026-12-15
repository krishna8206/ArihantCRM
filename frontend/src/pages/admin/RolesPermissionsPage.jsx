import { useCallback, useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { AdminLayoutTabs } from './AdminLayoutTabs';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/common/Loader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { ALL_PERMISSIONS, MODULES, PERMISSIONS } from '../../config/constants';
import { createRole, listRoles, updateRole } from '../../services/adminService';
import './RolesPermissionsPage.css';

function buildEmptyPermissionMap() {
  return Object.values(MODULES).reduce((acc, mod) => {
    acc[mod] = [];
    return acc;
  }, {});
}

export function RolesPermissionsPage() {
  const { can } = useAuth();
  const canManage = can(MODULES.ADMIN, PERMISSIONS.MANAGE);

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [permissionsDraft, setPermissionsDraft] = useState(buildEmptyPermissionMap());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [newRoleOpen, setNewRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listRoles();
      setRoles(data || []);
      if (data?.length) {
        setSelectedRole((prev) => {
          const match = prev ? data.find((r) => r._id === prev._id) : null;
          const active = match || data[0];
          setPermissionsDraft({ ...buildEmptyPermissionMap(), ...(active.permissions || {}) });
          return active;
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load roles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  function handleSelectRole(role) {
    setSelectedRole(role);
    setPermissionsDraft({ ...buildEmptyPermissionMap(), ...(role.permissions || {}) });
    setMessage('');
    setError('');
  }

  function togglePermission(mod, perm) {
    if (!canManage) return;
    setPermissionsDraft((prev) => {
      const curr = prev[mod] || [];
      const exists = curr.includes(perm);
      return {
        ...prev,
        [mod]: exists ? curr.filter((p) => p !== perm) : [...curr, perm],
      };
    });
  }

  async function handleSaveMatrix() {
    if (!selectedRole) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await updateRole(selectedRole._id, { permissions: permissionsDraft });
      setMessage(`Permissions updated for '${selectedRole.name}'.`);
      await fetchRoles();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save role permissions.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRole(e) {
    e.preventDefault();
    setError('');
    try {
      const created = await createRole({
        name: newRoleName,
        description: newRoleDesc,
        permissions: buildEmptyPermissionMap(),
      });
      setNewRoleOpen(false);
      setNewRoleName('');
      setNewRoleDesc('');
      await fetchRoles();
      handleSelectRole(created);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create role.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Roles &amp; Permissions Matrix</h1>
          <p className="page-subtitle">
            Configure module-level View, Add, Edit, Delete, Export, and Manage permissions.
          </p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setNewRoleOpen(true)}>
            <Plus size={16} /> Create Custom Role
          </button>
        )}
      </div>

      <AdminLayoutTabs />

      {loading ? (
        <div className="card">
          <Loader />
        </div>
      ) : (
        <div className="roles-grid">
          <div className="card roles-list-card">
            <h3 className="roles-section-title">Available Roles ({roles.length})</h3>
            <div className="roles-list">
              {roles.map((r) => (
                <button
                  key={r._id}
                  type="button"
                  className={`role-item-btn ${
                    selectedRole?._id === r._id ? 'role-item-active' : ''
                  }`}
                  onClick={() => handleSelectRole(r)}
                >
                  <div className="role-item-top">
                    <strong>{r.name}</strong>
                    <StatusBadge label={r.isSystemRole ? 'System' : 'Custom'} />
                  </div>
                  <p>{r.description || 'No description'}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="card roles-matrix-card">
            {selectedRole && (
              <>
                <div className="roles-matrix-header">
                  <div>
                    <h3 className="roles-section-title">{selectedRole.name}</h3>
                    <p className="page-subtitle">{selectedRole.description}</p>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleSaveMatrix}
                      disabled={saving}
                    >
                      <Save size={15} /> {saving ? 'Saving...' : 'Save Permissions'}
                    </button>
                  )}
                </div>

                {message && <div className="alert-success roles-feedback">{message}</div>}
                {error && <div className="alert-error roles-feedback">{error}</div>}

                <div className="roles-table-scroll">
                  <table className="roles-matrix-table">
                    <thead>
                      <tr>
                        <th>Module</th>
                        {ALL_PERMISSIONS.map((perm) => (
                          <th key={perm}>{perm}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.values(MODULES).map((mod) => (
                        <tr key={mod}>
                          <td className="roles-mod-name">{mod}</td>
                          {ALL_PERMISSIONS.map((perm) => (
                            <td key={perm} className="roles-check-cell">
                              <input
                                type="checkbox"
                                checked={(permissionsDraft[mod] || []).includes(perm)}
                                onChange={() => togglePermission(mod, perm)}
                                disabled={!canManage}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={newRoleOpen}
        onClose={() => setNewRoleOpen(false)}
        title="Create Custom Role"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setNewRoleOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="create-role-form" className="btn btn-primary">
              Create Role
            </button>
          </>
        }
      >
        <form id="create-role-form" className="role-create-form" onSubmit={handleCreateRole}>
          <div className="form-field">
            <label className="form-label">Role Name</label>
            <input
              type="text"
              className="form-input"
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={newRoleDesc}
              onChange={(e) => setNewRoleDesc(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
