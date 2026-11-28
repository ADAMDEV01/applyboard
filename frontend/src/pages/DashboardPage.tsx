import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { ApplicationForm } from '../components/ApplicationForm'
import { ApplicationTable } from '../components/ApplicationTable'
import { Modal } from '../components/Modal'
import type { Application, ApplicationInput } from '../types'

const statusColors: Record<string, string> = { applied: '#5268d8', replied: '#43a58e', interview: '#be71bc', offer: '#23866b', rejected: '#e26e73', ghosted: '#e8a447' }

type MetricIconName = 'applications' | 'responses' | 'time' | 'followups'
function MetricGlyph({ name }: { name: MetricIconName }) {
  const paths: Record<MetricIconName, string> = {
    applications: 'M4 5h16v15H4z M8 9h8 M8 13h5',
    responses: 'M4 5h16v11H9l-5 4z M8 9h8',
    time: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2',
    followups: 'M7 3v4 M17 3v4 M4 6h16v15H4z M8 12h8 M8 16h5',
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

function MetricCard({
  label,
  value,
  detail,
  accent,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  accent: string
  icon: MetricIconName
}) {
  return (
    <article className="metric-card">
      <span className={`metric-icon ${accent}`}><MetricGlyph name={icon} /></span>
      <p className="metric-label">{label}</p>
      <strong className="metric-value">{value}</strong>
      <span className="metric-detail">{detail}</span>
    </article>
  )
}

export function DashboardPage() {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<Application | 'new' | null>(null)
  const summaryQuery = useQuery({ queryKey: ['stats', 'summary'], queryFn: api.summary })
  const platformQuery = useQuery({ queryKey: ['stats', 'platforms'], queryFn: api.platforms })
  const applicationsQuery = useQuery({
    queryKey: ['applications', 'dashboard'],
    queryFn: () => api.applications(new URLSearchParams({ page_size: '5', sort_by: 'applied_at' })),
  })
  const saveMutation = useMutation({
    mutationFn: (data: ApplicationInput) =>
      editing && editing !== 'new'
        ? api.updateApplication(editing.id, data)
        : api.createApplication(data),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      setEditing(null)
    },
  })
  const deleteMutation = useMutation({
    mutationFn: api.deleteApplication,
    onSuccess: () => queryClient.invalidateQueries(),
  })

  const error = summaryQuery.error ?? platformQuery.error ?? applicationsQuery.error ?? deleteMutation.error
  const summary = summaryQuery.data
  const applications = applicationsQuery.data?.items ?? []
  const hasData = summary && summary.total_applications > 0

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR SEARCH OVERVIEW</p>
          <h1>Hi Adam, you have {summary?.total_applications ?? 0} applications.</h1>
          <p className="muted">Keep every opportunity moving with a clear view of responses and next steps.</p>
        </div>
        {!api.isDemo() && <button className="button button-primary" onClick={() => setEditing('new')} type="button">
          <span aria-hidden="true">＋</span> Add application
        </button>}
      </section>

      {error && <div className="error-banner" role="alert">{error.message}</div>}
      {!summary && (summaryQuery.isLoading || platformQuery.isLoading || applicationsQuery.isLoading) && (
        <div className="dashboard-skeleton" role="status" aria-label="Loading dashboard"><span /><span /><span /><span /></div>
      )}

      {summary && (
        <>
          <section className="metric-grid" aria-label="Application summary">
            <MetricCard accent="icon-blue" icon="applications" label="Applications" value={String(summary.total_applications)} detail="Total tracked" />
            <MetricCard accent="icon-green" icon="responses" label="Response rate" value={`${Math.round(summary.response_rate * 100)}%`} detail={`${summary.responded_applications} with a recorded response`} />
            <MetricCard accent="icon-amber" icon="time" label="First response" value={summary.average_time_to_first_response_days === null ? 'N/A' : `${Number(summary.average_time_to_first_response_days).toFixed(1)} days`} detail={summary.average_time_to_first_response_days === null ? "No recorded responses yet" : "Average time to respond"} />
            <MetricCard accent="icon-purple" icon="followups" label="Follow-ups" value={String(summary.upcoming_followups.length)} detail="Scheduled in the next 30 days" />
          </section>

          {!hasData ? (
            <section className="panel welcome-panel">
              <p className="eyebrow">READY WHEN YOU ARE</p>
              <h2>Turn your job search into a plan.</h2>
              <p className="muted">Add an application to see your progress, response patterns, and upcoming follow-ups here.</p>
              {!api.isDemo() && <button className="button button-primary" onClick={() => setEditing('new')} type="button">Add your first application</button>}
            </section>
          ) : (
            <>
              <section className="chart-grid">
                <article className="panel chart-panel">
                  <div className="panel-heading">
                    <div><h2>Application outcomes</h2><p className="muted">Current status across your search</p></div>
                  </div>
                  <div className="chart-area">
                    <div className="donut-wrap"><ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={summary.by_status.filter((item) => item.count > 0)} dataKey="count" nameKey="status" innerRadius={58} outerRadius={92} paddingAngle={4}>
                          {summary.by_status.filter((item) => item.count > 0).map((item) => (
                            <Cell key={item.status} fill={statusColors[item.status] ?? "#8b97aa"} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [value, name]} />
                      </PieChart>
                    </ResponsiveContainer><div className="donut-center"><strong>{summary.total_applications}</strong><span>Total</span></div></div>
                    <div className="chart-legend">
                      {summary.by_status.filter((item) => item.count > 0).map((item) => (
                        <span key={item.status}><i style={{ background: statusColors[item.status] ?? "#8b97aa" }} />{item.status}<b>{item.count}</b></span>
                      ))}
                    </div>
                  </div>
                </article>
                <article className="panel chart-panel">
                  <div className="panel-heading">
                    <div><h2>Response by platform</h2><p className="muted">Recorded response rate per source</p></div>
                  </div>
                  <div className="chart-area bar-area">
                    {(platformQuery.data?.length ?? 0) > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={platformQuery.data} margin={{ top: 12, right: 12, left: -16, bottom: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                          <XAxis dataKey="platform" axisLine={false} tickLine={false} tick={{ fill: '#768096', fontSize: 12 }} />
                          <YAxis domain={[0, 1]} tickFormatter={(value: number) => `${Math.round(value * 100)}%`} axisLine={false} tickLine={false} tick={{ fill: '#768096', fontSize: 12 }} />
                          <Tooltip formatter={(value) => [`${Math.round(Number(value) * 100)}%`, 'Response rate']} />
                          <Bar dataKey="response_rate" fill="#5268d8" radius={[6, 6, 0, 0]} maxBarSize={42} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <p className="chart-empty">You have {summary.total_applications} applications, but no platform details are recorded yet. Add the source platform when creating or editing an application to compare response rates here.</p>}
                  </div>
                </article>
              </section>

              <section className="two-column-panels">
                <article className="panel followup-panel">
                  <div className="panel-heading">
                    <div><h2>Coming up</h2><p className="muted">Follow-ups scheduled within 30 days</p></div>
                    <span className="count-pill">{summary.upcoming_followups.length}</span>
                  </div>
                  {summary.upcoming_followups.length ? summary.upcoming_followups.map(({ application }) => (
                    <div className="followup-row" key={application.id}>
                      <span className="followup-dot" />
                      <div><Link to={`/applications/${application.id}`}>{application.company}</Link><p>{application.role}</p></div>
                      <time>{application.follow_up_at ? new Date(application.follow_up_at).toLocaleDateString() : ''}</time>
                    </div>
                  )) : <div className="empty-copy">No upcoming follow-ups. Schedule a reminder on an application to keep it moving.<br /><Link className="text-button" to="/applications">Add a follow-up</Link></div>}
                </article>
                <article className="panel ghost-panel">
                  <div className="panel-heading">
                    <div><h2>Needs a check-in?</h2><p className="muted">No response after 14 days</p></div>
                    <span className="count-pill count-warm">{summary.may_be_ghosted.length}</span>
                  </div>
                  {summary.may_be_ghosted.length ? summary.may_be_ghosted.map(({ application, days_since_applied }) => (
                    <div className="followup-row" key={application.id}>
                      <span className="followup-dot dot-warm" />
                      <div><Link to={`/applications/${application.id}`}>{application.company}</Link><p>{application.role}</p></div>
                      <time>{days_since_applied} days</time>
                    </div>
                  )) : <p className="empty-copy">Nothing waiting on a response for more than 14 days.</p>}
                  <p className="fine-print">Suggestions only — no application is automatically marked ghosted.</p>
                </article>
              </section>
            </>
          )}

          <section className="panel table-panel">
            <div className="panel-heading">
              <div><h2>Recent applications</h2><p className="muted">Your latest opportunities</p></div>
              <Link className="text-button" to="/applications">View all</Link>
            </div>
            <ApplicationTable
              applications={applications}
              onEdit={api.isDemo() ? undefined : setEditing}
              onDelete={api.isDemo() ? undefined : (application) => {
                if (window.confirm(`Delete the ${application.role} application at ${application.company}? This cannot be undone.`)) {
                  deleteMutation.mutate(application.id)
                }
              }}
            />
          </section>
        </>
      )}

      {editing && (
        <Modal onClose={() => setEditing(null)} title={editing === 'new' ? 'Add an application' : 'Edit application'}>
          <ApplicationForm
            initial={editing === 'new' ? undefined : editing}
            onCancel={() => setEditing(null)}
            onSubmit={async (data) => { await saveMutation.mutateAsync(data) }}
          />
        </Modal>
      )}
    </div>
  )
}
