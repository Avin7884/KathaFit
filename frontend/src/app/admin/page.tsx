'use client';

import axios from 'axios';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, type SessionUser } from '../../lib/api';

type Overview = {
  customers: number;
  products: number;
  orders: number;
  bodyProfiles: number;
  latestUsers: SessionUser[];
};

export default function AdminPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.get<Overview>('/admin/overview')
      .then(({ data }) => { if (active) setOverview(data); })
      .catch((err: unknown) => {
        if (!active) return;
        const code = axios.isAxiosError(err) ? err.response?.status ?? 0 : 0;
        setStatus(code);
        setError(code === 401 ? 'Please log in to access the dashboard.' :
          code === 403 ? 'This dashboard is restricted to administrators.' :
          'Unable to load dashboard data. Check that the backend and database are running.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  if (!overview) {
    return <section className="admin-page">
      <p className="eyebrow">Administration</p>
      <h1>Admin dashboard.</h1>
      <div className="empty-state">
        <h2>{loading ? 'Loading overview...' : 'Dashboard unavailable'}</h2>
        <p role={error ? 'alert' : 'status'}>{loading ? 'Checking your session and loading data.' : error}</p>
        {!loading && (status === 401 ? <Link className="button" href="/login">Log in</Link> :
          status === 403 ? <Link className="button" href="/catalogue">Back to catalogue</Link> :
          <button className="button" onClick={() => { setLoading(true); setError(''); setAttempt(n => n + 1); }}>Retry</button>)}
      </div>
    </section>;
  }

  const metrics = [
    { label: 'Customers', value: overview.customers, detail: 'Registered customer accounts' },
    { label: 'Products', value: overview.products, detail: 'Catalogue items' },
    { label: 'Orders', value: overview.orders, detail: 'All order records' },
    { label: 'Body profiles', value: overview.bodyProfiles, detail: 'Saved sizing profiles' }
  ];
  return <section className="admin-page">
    <div className="admin-heading">
      <div><p className="eyebrow">Administration</p><h1>At a glance.</h1>
        <p className="lead">Overview of your KathaFit store and registered accounts.</p></div>
      <button className="button" type="button" onClick={() => { setOverview(null); setLoading(true); setError(''); setAttempt(n => n + 1); }}>Refresh</button>
    </div>
    <div className="metric-grid admin-metrics">
      {metrics.map(metric => <article key={metric.label}><span>{metric.label}</span>
        <strong>{metric.value.toLocaleString()}</strong><small>{metric.detail}</small></article>)}
    </div>
    <article className="activity-panel admin-users">
      <h2>Recent accounts</h2>
      {overview.latestUsers.length === 0 ? <p>No registered accounts yet.</p> :
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
            <tbody>{overview.latestUsers.map(user => <tr key={user.id}>
              <td>{user.name || 'Unnamed'}</td><td>{user.email}</td>
              <td><span className={`role-pill ${user.role === 'ADMIN' ? 'role-admin' : ''}`}>{user.role.toLowerCase()}</span></td>
              <td>{new Date(user.createdAt).toLocaleDateString('en-GB')}</td>
            </tr>)}</tbody>
          </table>
        </div>}
    </article>
  </section>;
}
