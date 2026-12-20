import { useState, useRef } from 'react'
import { Upload, Video, Image as ImageIcon, X, Check } from 'lucide-react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const UploadVideo = () => {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '' })
  const [videoFile, setVideoFile] = useState(null)
  const [thumbnail, setThumbnail] = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const videoRef = useRef(null)
  const thumbRef = useRef(null)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0]
    if (file) setVideoFile(file)
  }

  const handleThumbChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setThumbnail(file)
      setThumbnailPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!videoFile || !thumbnail || !form.title.trim() || !form.description.trim()) {
      toast.error('Title, description, video file, and thumbnail are required')
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('title', form.title.trim())
      formData.append('description', form.description.trim())
      // Backend multer expects field names 'video' and 'thumbnail'
      formData.append('video', videoFile)
      formData.append('thumbnail', thumbnail)

      await api.post('/videos/publishvideo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (ev) => {
          if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100))
        },
      })
      toast.success('Video published successfully')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Upload failed. Verify backend connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-8 pb-20 lg:pb-12">
      <div className="mb-7">
        <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[var(--fg)] flex items-center gap-2.5">
          <Upload size={22} className="text-[var(--highlight)]" aria-hidden="true" />
          Upload Video
        </h1>
        <p className="text-[14px] text-[var(--fg-muted)] mt-1">
          Publish a new video directly to your DDtube channel
        </p>
      </div>

      <form onSubmit={handleSubmit} className="studio-panel p-6 sm:p-8 space-y-5">
        <div>
          <span className="block text-[13px] font-semibold text-[var(--fg)] mb-2">Video File *</span>
          <div
            role="button"
            tabIndex={0}
            onClick={() => videoRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && videoRef.current?.click()}
            className="upload-zone"
          >
            {videoFile ? (
              <div className="flex items-center justify-center gap-3">
                <Check size={18} className="text-emerald-500" aria-hidden="true" />
                <span className="text-[14px] font-medium text-[var(--fg)] truncate max-w-[280px]">
                  {videoFile.name}
                </span>
                <button
                  type="button"
                  aria-label="Remove selected video"
                  onClick={(e) => {
                    e.stopPropagation()
                    setVideoFile(null)
                  }}
                  className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="text-[var(--fg-muted)]">
                <Video size={32} className="mx-auto mb-2.5 text-[var(--highlight)]" aria-hidden="true" />
                <p className="text-[14px] font-medium text-[var(--fg)]">Click to select video file</p>
                <p className="text-[12px] text-[var(--fg-subtle)] mt-1">MP4, WebM, MOV supported</p>
              </div>
            )}
          </div>
          <input ref={videoRef} type="file" accept="video/*" onChange={handleVideoChange} className="hidden" />
        </div>

        <div>
          <span className="block text-[13px] font-semibold text-[var(--fg)] mb-2">Thumbnail *</span>
          <div
            role="button"
            tabIndex={0}
            onClick={() => thumbRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && thumbRef.current?.click()}
            className="upload-zone h-44 !p-0 flex items-center justify-center overflow-hidden"
            style={
              thumbnailPreview
                ? { backgroundImage: `url(${thumbnailPreview})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                : undefined
            }
          >
            {thumbnailPreview ? (
              <span className="px-3.5 py-1.5 rounded-full bg-black/70 text-white text-[12px] font-medium backdrop-blur-md">
                Click to replace thumbnail
              </span>
            ) : (
              <div className="text-[var(--fg-muted)]">
                <ImageIcon size={28} className="mx-auto mb-2 text-[var(--highlight)]" aria-hidden="true" />
                <p className="text-[13px] font-medium text-[var(--fg)]">Upload cover thumbnail</p>
              </div>
            )}
          </div>
          <input ref={thumbRef} type="file" accept="image/*" onChange={handleThumbChange} className="hidden" />
        </div>

        <div>
          <label htmlFor="upload-title" className="block text-[13px] font-semibold text-[var(--fg)] mb-1.5">
            Title *
          </label>
          <input
            id="upload-title"
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Give your video a clear title…"
            className="input-studio"
            maxLength={100}
            required
          />
          <p className="text-[11px] text-[var(--fg-subtle)] mt-1 text-right tabular-nums">
            {form.title.length}/100
          </p>
        </div>

        <div>
          <label htmlFor="upload-description" className="block text-[13px] font-semibold text-[var(--fg)] mb-1.5">
            Description *
          </label>
          <textarea
            id="upload-description"
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Describe what viewers will see…"
            className="input-studio min-h-[110px] resize-y"
            maxLength={5000}
            required
          />
        </div>

        {loading && progress > 0 && (
          <div>
            <div className="flex justify-between text-[12px] text-[var(--fg-muted)] mb-1.5 tabular-nums">
              <span>Uploading media…</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
              <div
                className="h-full bg-[var(--highlight)] transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-studio w-full !py-3">
          {loading ? 'Publishing…' : 'Publish Video'}
        </button>
      </form>
    </div>
  )
}

export default UploadVideo
