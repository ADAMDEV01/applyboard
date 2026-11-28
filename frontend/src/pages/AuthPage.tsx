import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'

interface Props {
  mode: 'login' | 'register'
}

export function AuthPage({ mode }: Props) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordHelp, setPasswordHelp] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [demoSubmitting, setDemoSubmitting] = useState(false)

  if (mode === 'login' && api.hasToken()) return <Navigate to="/" replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'register') {
        await api.register(email, password)
        navigate('/login?registered=1', { replace: true })
      } else {
        await api.login(email, password)
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function tryDemo() {
    setError('')
    setDemoSubmitting(true)
    try {
      await api.demoLogin()
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.')
    } finally {
      setDemoSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/">
          <span className="brand-mark">A</span><span>Applyboard</span>
        </Link>
        <p className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'START ORGANIZING'}</p>
        <h1>{mode === 'login' ? 'Sign in to your tracker' : 'Create your account'}</h1>
        <p className="muted">
          {mode === 'login'
            ? 'Keep every opportunity moving forward.'
            : 'A clear view of every application and next step.'}
        </p>
        {searchParams.has('registered') && <p className="success-message">Account created. Sign in to continue.</p>}
        {searchParams.has('expired') && <p className="form-error">Your session expired. Please sign in again.</p>}
        <form className="auth-form" onSubmit={submit}>
          <label>Email address
            <input autoComplete="email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>Password
            <span className="password-field"><input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} /><button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{showPassword ? <><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 9 4.6 10 7-.3.7-1 1.8-2.1 2.9" /><path d="M6.2 6.2C4 7.6 2.6 9.6 2 12c1 2.4 4.8 7 10 7 1.2 0 2.3-.2 3.3-.7" /></> : <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></>}</svg></button></span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {mode === "login" && <button className="forgot-password" type="button" onClick={() => setPasswordHelp((visible) => !visible)}>Forgot password?</button>}
          {passwordHelp && <p className="password-help" role="status">Password recovery is not configured for this self-hosted instance. Contact your workspace administrator.</p>}
          <button className="button button-primary button-wide" disabled={submitting} type="submit">
            {submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        {mode === 'login' && (
          <button className="button button-quiet button-wide demo-button" disabled={demoSubmitting || submitting} onClick={tryDemo} type="button">
            {demoSubmitting ? 'Opening demo…' : 'Try the demo workspace'}
          </button>
        )}
        <p className="auth-switch">
          {mode === 'login' ? 'New to Applyboard?' : 'Already have an account?'}{' '}
          <Link to={mode === 'login' ? '/register' : '/login'}>
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </Link>
        </p>
      </section>
      <aside className="auth-aside">
        <p className="eyebrow">YOUR SEARCH, IN FOCUS</p>
        <h2>Make the next move with confidence.</h2>
        <p>One thoughtful workspace for applications, follow-ups, and the signals that matter.</p>
      </aside>
    </main>
  )
}
