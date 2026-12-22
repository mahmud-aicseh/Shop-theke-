import {useEffect, useState} from 'react';
import {Plus, Search, Trash2, X} from 'lucide-react';
import {
  deleteUserAccount,
  fetchUsersDirectory,
  saveUserAccount,
} from '../../lib/storeService';
import {UserAccount, UserRole, UserStatus} from '../../types';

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

  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('shop_manager');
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

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !displayName.trim()) return;
    setSaving(true);
    try {
      const id = `invited-${Date.now().toString(36)}`;
      await saveUserAccount(
        {
          id,
          email: email.trim().toLowerCase(),
          displayName: displayName.trim(),
          role,
          status: 'invited',
        },
        true,
      );
      setEmail('');
      setDisplayName('');
      setRole('shop_manager');
      setInviteOpen(false);
      await loadUsers();
      onNotify('User added to directory.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (user: UserAccount, nextRole: UserRole) => {
    await saveUserAccount({...user, role: nextRole}, false);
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
    if (user.id === currentAdminUid) return;
    await deleteUserAccount(user.id);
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
          onClick={() => setInviteOpen(true)}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 bg-[#141413] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C4A3E]"
        >
          <Plus className="h-4 w-4" />
          Add New User
        </button>
      </div>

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
                      </p>
                      <p className="text-xs text-[#575753]">{account.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Role for ${account.displayName}`}
                        value={account.role}
                        disabled={isSelf}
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
                        disabled={isSelf}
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
                      {!isSelf && (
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

      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setInviteOpen(false)}
        >
          <div
            className="w-full max-w-md border border-[#E5E5E2] bg-[#FAFAFA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E2] bg-white px-6 py-4">
              <h2 className="text-base font-semibold text-[#141413]">
                Add New User
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#E5E5E2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleInviteSubmit} className="space-y-4 p-6">
              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Elena Rostova"
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="elena@studio.com"
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#141413]">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                >
                  <option value="shop_manager">Shop Manager</option>
                  <option value="editor">Editor</option>
                  <option value="administrator">Administrator</option>
                  <option value="customer">Customer</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 border-t border-[#E5E5E2] pt-4">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="min-h-[40px] cursor-pointer border border-[#E5E5E2] bg-white px-4 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] cursor-pointer bg-[#141413] px-5 text-xs font-medium text-white hover:bg-[#2C4A3E]"
                >
                  {saving ? 'Adding...' : 'Add User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
