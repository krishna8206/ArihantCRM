import { useEffect, useState } from 'react';
import { Modal } from '../../components/common/Modal';
import { GlassSelect } from '../../components/common/GlassSelect';
import { ALL_PERMISSIONS, MODULES } from '../../config/constants';
import './UserFormModal.css';

export function UserFormModal({ isOpen, onClose, onSubmit, roles = [], initialUser = null }) {
  const isEdit = Boolean(initialUser);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [useCustomPerms, setUseCustomPerms] = useState(false);
  const [customPermissions, setCustomPermissions] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialUser) {
      setName(initialUser.name || '');
      setEmail(initialUser.email || '');
      setMobile(initialUser.mobile || '');
      setPassword('');
      setRoleId(initialUser.role?._id || initialUser.role || '');
      setIsActive(initialUser.isActive !== false);
      const hasCustom =
        initialUser.customPermissions && Object.keys(initialUser.customPermissions).length > 0;
      setUseCustomPerms(Boolean(hasCustom));
      setCustomPermissions(initialUser.customPermissions || {});
    } else {
      setName('');
      setEmail('');
      setMobile('');
      setPassword('');
      setRoleId(roles[0]?._id || '');
      setIsActive(true);
      setUseCustomPerms(false);
      setCustomPermissions({});
    }
  }, [isOpen, initialUser, roles]);

  function toggleCustomPerm(mod, perm) {
    setCustomPermissions((prev) => {
      const current = prev[mod] || [];
      const exists = current.includes(perm);
      return {
        ...prev,
        [mod]: exists ? current.filter((p) => p !== perm) : [...current, perm],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        name,
        mobile,
        roleId,
        isActive,
      };
      if (!isEdit) {
        payload.email = email;
        payload.password = password;
      } else if (password.trim()) {
        payload.password = password;
      }
      if (useCustomPerms) {
        payload.customPermissions = customPermissions;
      } else if (isEdit) {
        payload.customPermissions = null;
      }

      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save user.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit User — ${initialUser.name}` : 'Create New User'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            form="user-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create User'}
          </button>
        </>
      }
    >
      <form id="user-form" className="user-form" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="user-name">Full Name</label>
            <input
              id="user-name"
              name="name"
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="user-email">Email Address</label>
            <input
              id="user-email"
              name="email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isEdit}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="user-mobile">Mobile Number</label>
            <input
              id="user-mobile"
              name="mobile"
              type="text"
              className="form-input"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="user-password">
              {isEdit ? 'New Password (optional)' : 'Password'}
            </label>
            <input
              id="user-password"
              name="password"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required={!isEdit}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Assigned Role</span>
            <GlassSelect
              value={roleId}
              onChange={setRoleId}
              placeholder="Select Role"
              options={roles.map((r) => ({ value: r._id, label: r.name }))}
            />
          </div>

          <div className="form-field user-toggle-field">
            <span className="form-label">Account Status</span>
            <label className="user-checkbox-label" htmlFor="user-active">
              <input
                id="user-active"
                name="isActive"
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>Active Account</span>
            </label>
          </div>
        </div>

        <div className="user-custom-perms-box">
          <label className="user-checkbox-label" htmlFor="user-custom-perms">
            <input
              id="user-custom-perms"
              name="useCustomPerms"
              type="checkbox"
              checked={useCustomPerms}
              onChange={(e) => setUseCustomPerms(e.target.checked)}
            />
            <strong>Override Role with Custom Module Permissions</strong>
          </label>

          {useCustomPerms && (
            <div className="user-perms-matrix">
              {Object.values(MODULES).map((mod) => (
                <div key={mod} className="user-perms-row">
                  <span className="user-perms-mod">{mod}</span>
                  <div className="user-perms-checks">
                    {ALL_PERMISSIONS.map((perm) => (
                      <label key={perm} className="user-perm-chip">
                        <input
                          type="checkbox"
                          checked={(customPermissions[mod] || []).includes(perm)}
                          onChange={() => toggleCustomPerm(mod, perm)}
                        />
                        <span>{perm}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
