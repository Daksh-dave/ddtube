import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const Login = () => {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Welcome back to DDtube')
      navigate('/')
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        'Sign-in failed. Verify your email, password, and that the backend is running.'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="studio-panel w-full max-w-[420px] p-7 sm:p-9 animate-slide-up">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--stage)] text-white mb-4 border border-white/15">
            <svg viewBox="0 0 20 20" className="w-6 h-6" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.35" />
              <path d="M8.2 6.8L13.5 10L8.2 13.2V6.8Z" fill="currentColor" />
            </svg>
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[var(--fg)]">
            Sign in to DDtube
          </h1>
          <p className="text-[14px] text-[var(--fg-muted)] mt-1">
            Access your creator studio, playlists, and feed
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-[13px] font-medium text-[var(--fg-muted)] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail
                size={15}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] pointer-events-none"
              />
              <input
                id="login-email"
                type="email"
                name="email"
                autoComplete="email"
                spellCheck={false}
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com…"
                className="input-studio !pl-10"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-[13px] font-medium text-[var(--fg-muted)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock
                size={15}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] pointer-events-none"
              />
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password…"
                className="input-studio !pl-10 !pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] hover:text-[var(--fg)] cursor-pointer p-1"
              >
                {showPass ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-studio w-full !py-3 mt-2">
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="text-center mt-6 text-[13px] text-[var(--fg-muted)]">
          Don’t have an account?{' '}
          <Link to="/register" className="text-[var(--highlight)] font-semibold no-underline hover:underline">
            Create studio account
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Login
