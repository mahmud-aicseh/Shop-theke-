import {useEffect, useState} from 'react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import firebaseConfig from '../../../firebase-applet-config.json';
import {ADMIN_EMAIL, createUserAccountWithoutLogout} from '../../lib/firebase';
import {
  deleteUserAccount,
  fetchUsersDirectory,
  saveUserAccount,
  syncAdminRegistry,
} from '../../lib/storeService';
import {UserAccount, UserRole, UserStatus} from '../../types';

const FIREBASE_AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

interface AdminUsersViewProps {
  currentAdminUid: string;
  onNotify: (msg: string) => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  administrator: 'Administrator',
  shop_manager: 'Shop Manager',
  editor: 'Editor',
  customer: 'Customer',
};

export function AdminUsersView({
  currentAdminUid,
  onNotify,
}: AdminUsersViewProps) {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  const [showAddForm, setShowAddForm] = useState(true);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('shop_manager');
  const [formError, setFormError] = useState('');
  const [needsProviderEnable, setNeedsProviderEnable] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const list = await fetchUsersDirectory();
      setUsers(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleGeneratePassword = () => {
    const chars =
      'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    const values = new Uint32Array(14);
    window.crypto.getRandomValues(values);
    const next = Array.from(values, (v) => chars[v % chars.length]).join('');
    setPassword(next);
    setShowPassword(true);
  };

  const saveDirectoryUser = async (
    uid: string,
    cleanEmail: string,
    cleanName: string,
    status: UserStatus,
    noticeMsg: string,
  ) => {
    await saveUserAccount(
      {
        id: uid,
        email: cleanEmail,
        displayName: cleanName,
        role,
        status,
      },
      true,
    );

    if (role === 'administrator' && !uid.startsWith('invited-')) {
      await syncAdminRegistry(uid, cleanEmail, true);
    }

    setEmail('');
    setDisplayName('');
    setPassword('');
    setShowPassword(false);
    setRole('shop_manager');
    setFormError('');
    setNeedsProviderEnable(false);
    await loadUsers();
    onNotify(noticeMsg);
  };

  const handleSaveInviteOnly = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    if (!cleanEmail || !cleanName) return;
    setSaving(true);
    try {
      await saveDirectoryUser(
        `invited-${Date.now().toString(36)}`,
        cleanEmail,
        cleanName,
        'invited',
        `Added "${cleanName}" to directory. Enable Email/Password in Firebase Console to create password logins.`,
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not save user invite.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setNeedsProviderEnable(false);
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    if (!cleanEmail || !cleanName) return;

    if (password && password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    setSaving(true);
    try {
      let uid = `invited-${Date.now().toString(36)}`;
      let status: UserStatus = 'invited';
      let noticeMsg = 'User invited to directory.';

      if (password.trim()) {
        const result = await createUserAccountWithoutLogout(
          cleanEmail,
          password,
        );
        uid = result.uid;
        status = 'active';
        noticeMsg = result.verificationSent
          ? `User "${cleanName}" created with login credentials. Verification email sent.`
          : `User "${cleanName}" created with login credentials.`;
      }

      await saveDirectoryUser(uid, cleanEmail, cleanName, status, noticeMsg);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as {code: unknown}).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setNeedsProviderEnable(true);
        setFormError(
          'Email/Password sign-in is currently turned off in your Firebase project. Enable it once in Firebase Console, then click Create User again.',
        );
      } else if (code === 'auth/email-already-in-use') {
        setFormError('An account with this email/Gmail already exists.');
      } else if (code === 'auth/invalid-email') {
        setFormError('Please enter a valid email or Gmail address.');
      } else if (code === 'auth/weak-password') {
        setFormError('Password is too weak. Use at least 6 characters.');
      } else {
        setFormError(
          err instanceof Error ? err.message : 'Could not create user account.',
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (user: UserAccount, nextRole: UserRole) => {
    await saveUserAccount({...user, role: nextRole}, false);
    if (!user.id.startsWith('invited-')) {
      await syncAdminRegistry(user.id, user.email, nextRole === 'administrator');
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? {...u, role: nextRole} : u)),
    );
    onNotify(`Updated ${user.displayName} role to ${ROLE_LABELS[nextRole]}.`);
  };

  const handleStatusChange = async (
    user: UserAccount,
    nextStatus: UserStatus,
  ) => {
    await saveUserAccount({...user, status: nextStatus}, false);
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? {...u, status: nextStatus} : u)),
    );
    onNotify(`Updated ${user.displayName} status to ${nextStatus}.`);
  };

  const handleDeleteUser = async (user: UserAccount) => {
    const isPrimary = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    if (user.id === currentAdminUid || isPrimary) return;
    await deleteUserAccount(user.id);
    if (user.role === 'administrator' && !user.id.startsWith('invited-')) {
      await syncAdminRegistry(user.id, user.email, false);
    }
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    onNotify(`Removed ${user.displayName}.`);
  };

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#141413]">
            Users & Roles
          </h1>
          <p className="mt-1 text-sm text-[#575753]">
            Manage team permissions, shop managers, editors, and registered
            customers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 bg-[#141413] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
        >
          {showAddForm ? (
            <>
              <X className="h-4 w-4" />
              Hide Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add New User
            </>
          )}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreateUser}
          className="space-y-4 border border-[#E5E5E2] bg-white p-6"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#141413]">
              Add New User
            </h2>
            <p className="mt-0.5 text-xs text-[#575753]">
              Create a user with username, Gmail / email, and password (like
              WordPress), or leave password blank to invite only.
            </p>
          </div>

          {formError && (
            <div className="space-y-3 border-l-2 border-red-700 bg-red-50 px-4 py-3 text-xs text-red-800">
              <p className="leading-relaxed">{formError}</p>
              {needsProviderEnable && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={FIREBASE_AUTH_PROVIDERS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[34px] items-center gap-1.5 bg-[#141413] px-3.5 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                  >
                    <span>Enable Email/Password in Firebase</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveInviteOnly}
                    className="min-h-[34px] cursor-pointer border border-[#141413] bg-white px-3.5 text-xs font-medium text-[#141413] hover:bg-[#141413] hover:text-white disabled:opacity-60"
                  >
                    Save User Without Password Instead
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="new-user-name"
                className="block text-xs font-medium text-[#141413]"
              >
                Username / Display Name
              </label>
              <input
                id="new-user-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. rahim_store"
                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-user-email"
                className="block text-xs font-medium text-[#141413]"
              >
                Gmail / Email Address
              </label>
              <input
                id="new-user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@gmail.com"
                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="new-user-password"
                  className="block text-xs font-medium text-[#141413]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#2C4A3E] hover:underline"
                >
                  <KeyRound className="h-3 w-3" />
                  Generate
                </button>
              </div>
              <div className="relative mt-1">
                <input
                  id="new-user-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] pr-9 pl-3 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#575753] hover:text-[#141413]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-user-role"
                className="block text-xs font-medium text-[#141413]"
              >
                Role
              </label>
              <select
                id="new-user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
              >
                <option value="shop_manager">Shop Manager</option>
                <option value="editor">Editor</option>
                <option value="administrator">Administrator</option>
                <option value="customer">Customer</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F0EC] pt-4">
            <p className="text-[11px] text-[#787872]">
              Passwords are handled directly by Firebase Authentication and are
              never stored in the database.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] cursor-pointer bg-[#141413] px-5 text-xs font-medium text-white hover:bg-[#2C4A3E] disabled:opacity-60"
            >
              {saving ? 'Creating User...' : 'Create User'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E5E2] bg-white p-4">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#575753]" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or email..."
            className="min-h-[38px] w-full border border-[#E5E5E2] bg-[#FAFAFA] pr-3 pl-9 text-xs text-[#141413]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            {id: 'all' as const, label: 'All Roles'},
            {id: 'administrator' as const, label: 'Administrators'},
            {id: 'shop_manager' as const, label: 'Shop Managers'},
            {id: 'editor' as const, label: 'Editors'},
            {id: 'customer' as const, label: 'Customers'},
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`min-h-[36px] cursor-pointer px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                roleFilter === tab.id
                  ? 'bg-[#141413] text-white'
                  : 'border border-[#E5E5E2] bg-white text-[#575753] hover:text-[#141413]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto border border-[#E5E5E2] bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E5E2] bg-[#FAFAFA] text-xs font-medium text-[#575753]">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Account Status</th>
              <th className="px-4 py-3">Last Active</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0EC]">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-xs text-[#575753]"
                >
                  Loading user directory...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-12 text-center text-sm text-[#575753]"
                >
                  No users match the selected filter.
                </td>
              </tr>
            ) : (
              filtered.map((account) => {
                const isSelf = account.id === currentAdminUid;
                const isPrimary =
                  account.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
                const isProtected = isSelf || isPrimary;
                return (
                  <tr key={account.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#141413]">
                        {account.displayName}{' '}
                        {isSelf && (
                          <span className="text-xs font-normal text-[#2C4A3E]">
                            (You)
                          </span>
                        )}
                        {isPrimary && (
                          <span className="ml-1 text-xs font-normal text-[#575753]">
                            · Primary Admin
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#575753]">{account.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Role for ${account.displayName}`}
                        value={account.role}
                        disabled={isProtected}
                        onChange={(e) =>
                          handleRoleChange(account, e.target.value as UserRole)
                        }
                        className="min-h-[34px] cursor-pointer border border-[#E5E5E2] bg-white px-2.5 text-xs text-[#141413] disabled:opacity-60"
                      >
                        <option value="administrator">Administrator</option>
                        <option value="shop_manager">Shop Manager</option>
                        <option value="editor">Editor</option>
                        <option value="customer">Customer</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${account.displayName}`}
                        value={account.status}
                        disabled={isProtected}
                        onChange={(e) =>
                          handleStatusChange(
                            account,
                            e.target.value as UserStatus,
                          )
                        }
                        className="min-h-[34px] cursor-pointer border border-[#E5E5E2] bg-white px-2.5 text-xs capitalize text-[#141413] disabled:opacity-60"
                      >
                        <option value="active">Active</option>
                        <option value="invited">Invited</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#575753] tabular-nums">
                      {account.lastLoginAt
                        ? new Date(account.lastLoginAt).toLocaleDateString(
                            'en-US',
                            {month: 'short', day: 'numeric', year: 'numeric'},
                          )
                        : 'Pending'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!isProtected && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(account)}
                          aria-label={`Remove ${account.displayName}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#575753] hover:border-red-700 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
