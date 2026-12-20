import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Eye, EyeOff, Upload, Camera } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const Register = () => {
  const { register, login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', username: '', email: '', password: '' })
  const [avatar, setAvatar] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [coverImage, setCoverImage] = useState(null)
  const [coverPreview, setCoverPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const avatarRef = useRef(null)
  const coverRef = useRef(null)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setAvatar(file)
      setAvatarPreview(URL.createObjectURL(file))
    }
  }

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setCoverImage(file)
      setCoverPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!avatar) {
      toast.error('Avatar image is required')
      return
    }
    if (!form.fullName || !form.username || !form.email || !form.password) {
      toast.error('Please fill in all fields')
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('fullName', form.fullName)
      formData.append('username', form.username)
      formData.append('email', form.email)
      formData.append('password', form.password)
      formData.append('avatar', avatar)
      if (coverImage) formData.append('coverImage', coverImage)

      await register(formData)
      try {
        await login(form.email, form.password)
        toast.success('Account created! Welcome to DDtube')
        navigate('/')
      } catch {
        toast.success('Account created! Sign in to continue')
        navigate('/login')
      }
    } catch (err) {
      const msg = !err?.response
        ? 'Cannot reach the backend server. Ensure the API is running on port 9000.'
        : err.response.data?.message ||
          'Registration failed. Check your details and try again.'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="studio-panel w-full max-w-[480px] p-7 sm:p-9 animate-slide-up">
        <div className="text-center mb-6">
          <h1 className="text-[24px] font-extrabold tracking-[-0.03em] text-[var(--fg)]">
            Create your DDtube Studio
          </h1>
          <p className="text-[14px] text-[var(--fg-muted)] mt-1">
            Upload videos, post video tweets, and build your channel
          </p>
        </div>

        {/* Cover & Avatar Picker */}
        <div className="mb-6">
          <button
            type="button"
            onClick={() => coverRef.current?.click()}
            aria-label="Upload cover image"
            className="w-full h-24 rounded-t-xl border border-[var(--hairline)] bg-[var(--field)] flex items-center justify-center overflow-hidden relative cursor-pointer"
            style={
              coverPreview
                ? { backgroundImage: `url(${coverPreview})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                : undefined
            }
          >
            {!coverPreview && (
              <span className="flex items-center gap-2 text-[12px] text-[var(--fg-muted)]">
                <Upload size={15} aria-hidden="true" />
                Cover Image (optional)
              </span>
            )}
          </button>
          <input ref={coverRef} type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />

          <div className="flex items-center gap-3 -mt-6 ml-4 relative z-10">
            <button
              type="button"
              onClick={() => avatarRef.current?.click()}
              aria-label="Upload required avatar image"
              className="w-16 h-16 rounded-full border-4 border-[var(--surface)] bg-[var(--track)] flex items-center justify-center overflow-hidden cursor-pointer shadow-md"
              style={
                avatarPreview
                  ? { backgroundImage: `url(${avatarPreview})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                  : undefined
              }
            >
              {!avatarPreview && <Camera size={20} className="text-[var(--highlight)]" aria-hidden="true" />}
            </button>
            <span className="text-[12px] text-[var(--fg-muted)] pt-5">* Avatar required</span>
          </div>
          <input ref={avatarRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-fullname" className="block text-[12px] font-medium text-[var(--fg-muted)] mb-1">
              Full Name
            </label>
            <div className="relative">
              <User size={15} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] pointer-events-none" />
              <input
                id="reg-fullname"
                type="text"
                name="fullName"
                autoComplete="name"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Alex Rivera…"
                className="input-studio !pl-10"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-username" className="block text-[12px] font-medium text-[var(--fg-muted)] mb-1">
              Username
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] text-[14px] font-semibold" aria-hidden="true">@</span>
              <input
                id="reg-username"
                type="text"
                name="username"
                autoComplete="username"
                spellCheck={false}
                value={form.username}
                onChange={handleChange}
                placeholder="alexrivera…"
                className="input-studio !pl-8"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-[12px] font-medium text-[var(--fg-muted)] mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail size={15} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] pointer-events-none" />
              <input
                id="reg-email"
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
            <label htmlFor="reg-password" className="block text-[12px] font-medium text-[var(--fg-muted)] mb-1">
              Password
            </label>
            <div className="relative">
              <Lock size={15} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] pointer-events-none" />
              <input
                id="reg-password"
                type={showPass ? 'text' : 'password'}
                name="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="At least 6 characters…"
                minLength={6}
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
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-center mt-5 text-[13px] text-[var(--fg-muted)]">
          Already have an account?{' '}
          <Link to="/login" className="text-[var(--highlight)] font-semibold no-underline hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Register
