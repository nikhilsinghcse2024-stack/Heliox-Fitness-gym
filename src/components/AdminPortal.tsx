import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Lock, LogOut, Save, ShieldCheck, Users } from 'lucide-react';
import { BRANCHES, BranchId, SiteContentOverrides } from '../data/site';
import { safeJsonFetch } from '../lib/api';

interface LeadRecord {
  id: string;
  name: string;
  mobile: string;
  branch: BranchId;
  goal: string;
  timeSlot: string;
  status: 'New' | 'Contacted' | 'Trial Booked' | 'Joined';
  createdAt: string;
}

interface AdminPortalProps {
  overrides: SiteContentOverrides;
  onOverridesSaved: (next: SiteContentOverrides) => void;
  onExitAdmin: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  overrides,
  onOverridesSaved,
  onExitAdmin,
}) => {
  const [token, setToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [claimed, setClaimed] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);

  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'leads' | 'content'>('leads');
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [branchFilter, setBranchFilter] = useState<'all' | BranchId>('all');

  const [draftOverrides, setDraftOverrides] = useState<SiteContentOverrides>(overrides);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraftOverrides(overrides);
  }, [overrides]);

  useEffect(() => {
    safeJsonFetch<{ claimed?: boolean; envConfigured?: boolean }>('/api/admin/status')
      .then((result) => {
        if (!result.isJson || !result.data) {
          setAuthError('Admin API requires the Node server (npm start) to manage leads and content.');
        } else {
          setClaimed(Boolean(result.data.claimed));
          setEnvConfigured(Boolean(result.data.envConfigured));
        }
        setStatusLoading(false);
      })
      .catch(() => {
        setAuthError('Unable to reach the Admin server.');
        setStatusLoading(false);
      });
  }, []);

  const fetchLeads = useCallback(async (authToken: string) => {
    setLeadsLoading(true);
    try {
      const result = await safeJsonFetch<{ leads?: LeadRecord[] }>('/api/leads', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (result.status === 401) {
        setToken(null);
        return;
      }
      if (result.isJson && result.ok && result.data) {
        setLeads(result.data.leads || []);
      }
    } finally {
      setLeadsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchLeads(token);
    }
  }, [token, fetchLeads]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);

    try {
      const endpoint = claimed ? '/api/admin/login' : '/api/admin/claim';
      const result = await safeJsonFetch<{ token?: string; error?: string }>(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!result.isJson || !result.ok || !result.data?.token) {
        setAuthError(result.data?.error || 'Authentication failed or Admin API unavailable.');
        return;
      }
      setToken(result.data.token);
      setClaimed(true);
      setPassword('');
    } catch {
      setAuthError('Network error signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleStatusChange = async (leadId: string, nextStatus: LeadRecord['status']) => {
    if (!token) return;
    const result = await safeJsonFetch<{ lead?: LeadRecord }>(
      `/api/leads/${encodeURIComponent(leadId)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      }
    );
    if (result.ok) {
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: nextStatus } : l)));
    }
  };

  const filteredLeads = useMemo(
    () => leads.filter((l) => (branchFilter === 'all' ? true : l.branch === branchFilter)),
    [leads, branchFilter]
  );

  const exportCsv = () => {
    const header = ['ID', 'Name', 'Mobile', 'Branch', 'Goal', 'Time Slot', 'Status', 'Created At'];
    const rows = filteredLeads.map((l) => [
      l.id,
      `"${l.name.replace(/"/g, '""')}"`,
      l.mobile,
      BRANCHES[l.branch]?.shortName || l.branch,
      `"${l.goal.replace(/"/g, '""')}"`,
      `"${l.timeSlot.replace(/"/g, '""')}"`,
      l.status,
      l.createdAt,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heliox-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveOverrides = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaveMessage(null);
    const result = await safeJsonFetch<SiteContentOverrides>('/api/content', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(draftOverrides),
    });
    if (result.isJson && result.ok && result.data) {
      onOverridesSaved(result.data);
      setSaveMessage('Site overrides saved and applied live.');
    } else {
      setSaveMessage('Could not save changes. Please check your session.');
    }
  };

  if (statusLoading) {
    return (
      <main className="min-h-[75vh] flex items-center justify-center bg-[#0B0B0D] px-4">
        <p className="text-sm text-[#9A9AA0]">Checking admin workspace...</p>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="min-h-[75vh] flex items-center justify-center bg-[#0B0B0D] px-4 py-16">
        <div className="max-w-md w-full bg-[#17181C] border border-[#C9A86A]/30 rounded p-8">
          <div className="flex items-center gap-2.5 mb-3">
            <Lock className="w-5 h-5 text-[#C9A86A]" aria-hidden="true" />
            <h1 className="font-display text-3xl text-[#F4F1EA] leading-none">
              {claimed ? 'Heliox Staff Sign In' : 'First-Run Admin Setup'}
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-[#9A9AA0] mb-6 leading-relaxed">
            {claimed
              ? envConfigured
                ? 'Enter the ADMIN_PASSCODE configured in your server environment.'
                : 'Enter your claimed admin passcode to manage leads and site content.'
              : 'No ADMIN_PASSCODE secret is set yet. Create an admin passcode (min. 8 characters) to claim access for this server.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-pass" className="block text-xs text-[#9A9AA0] mb-1.5">
                {claimed ? 'Admin Passcode' : 'New Admin Passcode'}
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                minLength={claimed ? 1 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={claimed ? 'Enter passcode' : 'Minimum 8 characters'}
                className="w-full bg-[#0B0B0D] border border-[#C9A86A]/30 rounded px-3.5 py-3 text-sm text-[#F4F1EA]"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs text-red-300 bg-red-950/40 border border-red-500/40 rounded px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] transition-colors cursor-pointer"
            >
              {authSubmitting
                ? 'Verifying...'
                : claimed
                  ? 'Sign In to Admin Portal'
                  : 'Create Admin Passcode & Enter'}
            </button>
          </form>

          <button
            type="button"
            onClick={onExitAdmin}
            className="mt-5 text-xs text-[#9A9AA0] hover:text-[#F4F1EA] cursor-pointer"
          >
            Return to Heliox public website
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[80vh] bg-[#0B0B0D] py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 mb-8 border-b border-[#C9A86A]/20">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A86A] mb-1">
              Heliox Fitness Gym · Operations
            </p>
            <h1 className="font-display text-4xl text-[#F4F1EA] leading-none">
              Leads &amp; Live Content Portal
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex bg-[#17181C] border border-[#C9A86A]/25 p-1 rounded">
              <button
                type="button"
                onClick={() => setActiveTab('leads')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                  activeTab === 'leads' ? 'bg-[#C9A86A] text-[#0B0B0D]' : 'text-[#9A9AA0]'
                }`}
              >
                Leads ({leads.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('content')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-[3px] cursor-pointer ${
                  activeTab === 'content' ? 'bg-[#C9A86A] text-[#0B0B0D]' : 'text-[#9A9AA0]'
                }`}
              >
                Editable Content
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setToken(null);
                onExitAdmin();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#C9A86A]/30 rounded text-[#F4F1EA] hover:border-[#C9A86A] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {activeTab === 'leads' ? (
          <div className="bg-[#17181C] border border-[#C9A86A]/20 rounded p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#C9A86A]" aria-hidden="true" />
                <h2 className="font-display text-2xl text-[#F4F1EA]">Free Trial Leads</h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter leads by branch"
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value as 'all' | BranchId)}
                  className="bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3 py-2 text-xs text-[#F4F1EA]"
                >
                  <option value="all">All Branches</option>
                  <option value="kamla-nagar">Kamla Nagar</option>
                  <option value="khandari">Khandari</option>
                </select>

                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={filteredLeads.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {leadsLoading ? (
              <p className="text-sm text-[#9A9AA0] py-8">Loading leads...</p>
            ) : filteredLeads.length === 0 ? (
              <p className="text-sm text-[#9A9AA0] py-8">
                No trial leads recorded yet. Submit the Free Trial form on the public page to test.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-[#C9A86A]/20 text-xs text-[#9A9AA0] uppercase">
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Mobile</th>
                      <th className="py-3 pr-4">Branch</th>
                      <th className="py-3 pr-4">Goal &amp; Slot</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C9A86A]/15 text-sm">
                    {filteredLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="py-3.5 pr-4 font-medium text-[#F4F1EA]">{lead.name}</td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-[#C9A86A] tabular-nums">
                          +91 {lead.mobile}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#F4F1EA]">
                          {BRANCHES[lead.branch]?.shortName || lead.branch}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#9A9AA0]">
                          <p className="text-[#F4F1EA]">{lead.goal}</p>
                          <p>{lead.timeSlot}</p>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#9A9AA0] tabular-nums">
                          {new Date(lead.createdAt).toLocaleDateString('en-IN')}
                        </td>
                        <td className="py-3.5">
                          <select
                            aria-label={`Status for ${lead.name}`}
                            value={lead.status}
                            onChange={(e) =>
                              handleStatusChange(lead.id, e.target.value as LeadRecord['status'])
                            }
                            className="bg-[#0B0B0D] border border-[#C9A86A]/30 rounded px-2.5 py-1.5 text-xs text-[#F4F1EA]"
                          >
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Trial Booked">Trial Booked</option>
                            <option value="Joined">Joined</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleSaveOverrides}
            className="bg-[#17181C] border border-[#C9A86A]/20 rounded p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-5 h-5 text-[#C9A86A]" aria-hidden="true" />
              <h2 className="font-display text-2xl text-[#F4F1EA]">
                Edit Placeholders &amp; Live Offers
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-xs text-[#9A9AA0] mb-1.5">Active Offer Banner</label>
                <input
                  type="text"
                  value={draftOverrides.activeOfferBannerPlaceholder}
                  onChange={(e) =>
                    setDraftOverrides({ ...draftOverrides, activeOfferBannerPlaceholder: e.target.value })
                  }
                  className="w-full bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9A9AA0] mb-1.5">
                  Kamla Nagar Sunday Hours
                </label>
                <input
                  type="text"
                  value={draftOverrides.kamlaSundayHoursPlaceholder}
                  onChange={(e) =>
                    setDraftOverrides({ ...draftOverrides, kamlaSundayHoursPlaceholder: e.target.value })
                  }
                  className="w-full bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9A9AA0] mb-1.5">
                  Khandari Sunday Hours
                </label>
                <input
                  type="text"
                  value={draftOverrides.khandariSundayHoursPlaceholder}
                  onChange={(e) =>
                    setDraftOverrides({ ...draftOverrides, khandariSundayHoursPlaceholder: e.target.value })
                  }
                  className="w-full bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9A9AA0] mb-1.5">
                  Floor Access Monthly Price
                </label>
                <input
                  type="text"
                  value={draftOverrides.monthlyStarterPricePlaceholder}
                  onChange={(e) =>
                    setDraftOverrides({ ...draftOverrides, monthlyStarterPricePlaceholder: e.target.value })
                  }
                  className="w-full bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9A9AA0] mb-1.5">
                  Floor Access Yearly Price
                </label>
                <input
                  type="text"
                  value={draftOverrides.yearlyStarterPricePlaceholder}
                  onChange={(e) =>
                    setDraftOverrides({ ...draftOverrides, yearlyStarterPricePlaceholder: e.target.value })
                  }
                  className="w-full bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9A9AA0] mb-1.5">
                  All-Access + Classes Monthly Price
                </label>
                <input
                  type="text"
                  value={draftOverrides.monthlyProPricePlaceholder}
                  onChange={(e) =>
                    setDraftOverrides({ ...draftOverrides, monthlyProPricePlaceholder: e.target.value })
                  }
                  className="w-full bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9A9AA0] mb-1.5">
                  All-Access + Classes Yearly Price
                </label>
                <input
                  type="text"
                  value={draftOverrides.yearlyProPricePlaceholder}
                  onChange={(e) =>
                    setDraftOverrides({ ...draftOverrides, yearlyProPricePlaceholder: e.target.value })
                  }
                  className="w-full bg-[#0B0B0D] border border-[#C9A86A]/25 rounded px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div className="md:col-span-2 flex items-center gap-3 pt-2">
                <input
                  id="toggle-transformations"
                  type="checkbox"
                  checked={draftOverrides.transformationsEnabled}
                  onChange={(e) =>
                    setDraftOverrides({
                      ...draftOverrides,
                      transformationsEnabled: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#C9A86A]"
                />
                <label htmlFor="toggle-transformations" className="text-sm text-[#F4F1EA]">
                  Enable Member Transformations Slider (keep unchecked until consented photos exist in{' '}
                  <code className="text-[#C9A86A]">/src/data/site.ts</code>)
                </label>
              </div>
            </div>

            {saveMessage && <p className="text-xs text-[#C9A86A]">{saveMessage}</p>}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Live Content</span>
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
