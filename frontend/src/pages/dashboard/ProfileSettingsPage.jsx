import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { userService } from '../../services/userService.js';
import Alert from '../../components/ui/Alert.jsx';

export default function ProfileSettingsPage() {
  const { user, refreshUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    company: user?.company || '',
    jobTitle: user?.jobTitle || '',
  });
  const [profileStatus, setProfileStatus] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setProfileForm({
      fullName: user?.fullName || '',
      company: user?.company || '',
      jobTitle: user?.jobTitle || '',
    });
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileStatus(null);
    if (profileForm.fullName.trim().length < 2) {
      setProfileStatus({ tone: 'error', message: 'Full name must be at least 2 characters.' });
      return;
    }

    setSavingProfile(true);
    try {
      await userService.updateProfile(profileForm);
      await refreshUser();
      setProfileStatus({ tone: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setProfileStatus({ tone: 'error', message: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (!passwordForm.currentPassword) {
      setPasswordStatus({ tone: 'error', message: 'Current password is required.' });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordStatus({
        tone: 'error',
        message: 'New password must be at least 8 characters long.',
      });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus({ tone: 'error', message: 'New passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      await userService.changePassword(passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordStatus({ tone: 'success', message: 'Password changed successfully.' });
    } catch (err) {
      setPasswordStatus({ tone: 'error', message: err.message });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6">
        <h1 className="text-2xl font-bold text-navy-950">Profile & Account Security</h1>
        <p className="text-sm text-navy-600 mt-1">
          Update your contact profile or change your workspace password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleProfileSubmit} className="surface-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-navy-950">Profile Details</h2>
          {profileStatus && (
            <Alert
              tone={profileStatus.tone}
              message={profileStatus.message}
              onClose={() => setProfileStatus(null)}
            />
          )}
          <div>
            <label htmlFor="profile-email" className="form-label">
              Email (read-only)
            </label>
            <input id="profile-email" type="email" className="form-input" value={user?.email || ''} disabled />
          </div>
          <div>
            <label htmlFor="profile-name" className="form-label">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              className="form-input"
              value={profileForm.fullName}
              onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="profile-company" className="form-label">
              Company
            </label>
            <input
              id="profile-company"
              type="text"
              className="form-input"
              value={profileForm.company}
              onChange={(e) => setProfileForm({ ...profileForm, company: e.target.value })}
              placeholder="Acme Technologies"
            />
          </div>
          <div>
            <label htmlFor="profile-title" className="form-label">
              Job Title
            </label>
            <input
              id="profile-title"
              type="text"
              className="form-input"
              value={profileForm.jobTitle}
              onChange={(e) => setProfileForm({ ...profileForm, jobTitle: e.target.value })}
              placeholder="Product Manager"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="btn btn-primary">
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form onSubmit={handlePasswordSubmit} className="surface-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-navy-950">Change Password</h2>
          {passwordStatus && (
            <Alert
              tone={passwordStatus.tone}
              message={passwordStatus.message}
              onClose={() => setPasswordStatus(null)}
            />
          )}
          <div>
            <label htmlFor="current-password" className="form-label">
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              className="form-input"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="new-password" className="form-label">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              className="form-input"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="confirm-new-password" className="form-label">
              Confirm New Password
            </label>
            <input
              id="confirm-new-password"
              type="password"
              className="form-input"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
              }
            />
          </div>
          <button type="submit" disabled={savingPassword} className="btn btn-secondary">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
