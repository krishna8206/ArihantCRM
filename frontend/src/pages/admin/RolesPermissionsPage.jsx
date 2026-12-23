import { useCallback, useEffect, useRef, useState } from 'react';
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

function buildFullPermissionMap() {
  return Object.values(MODULES).reduce((acc, mod) => {
    acc[mod] = [...ALL_PERMISSIONS];
    return acc;
  }, {});
}

export function RolesPermissionsPage() {
  const { can } = useAuth();
  const canManage = can(MODULES.ADMIN, PERMISSIONS.MANAGE);

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const selectedRoleIdRef = useRef(null);
  const [permissionsDraft, setPermissionsDraft] = useState(buildEmptyPermissionMap());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [newRoleOpen, setNewRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const fetchRoles = useCallback(async (preferredRoleId = null) => {
    setLoading(true);
    try {
      const data = await listRoles();
      const list = data || [];
      setRoles(list);
      if (list.length) {
        const targetId = preferredRoleId || selectedRoleIdRef.current;
        const active = (targetId ? list.find((r) => r._id === targetId) : null) || list[0];
        selectedRoleIdRef.current = active._id;
        setSelectedRole(active);
        setPermissionsDraft({ ...buildEmptyPermissionMap(), ...(active.permissions || {}) });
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
    selectedRoleIdRef.current = role._id;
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
    setMessage('');
    try {
      const created = await createRole({
        name: newRoleName,
        description: newRoleDesc,
        permissions: buildEmptyPermissionMap(),
      });
      setNewRoleOpen(false);
      setNewRoleName('');
      setNewRoleDesc('');
      await fetchRoles(created._id);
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
                    <div className="roles-matrix-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setPermissionsDraft(buildFullPermissionMap())}
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setPermissionsDraft(buildEmptyPermissionMap())}
                      >
                        Clear All
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleSaveMatrix}
                        disabled={saving}
                      >
                        <Save size={15} /> {saving ? 'Saving...' : 'Save Permissions'}
                      </button>
                    </div>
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
                                aria-label={`${mod} ${perm}`}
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
            <label className="form-label" htmlFor="role-name-input">Role Name</label>
            <input
              id="role-name-input"
              name="name"
              type="text"
              className="form-input"
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="role-desc-input">Description</label>
            <textarea
              id="role-desc-input"
              name="description"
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
