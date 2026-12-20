import { useState, useEffect } from 'react'
import { ListVideo, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import toast from 'react-hot-toast'

const Playlists = () => {
  const { currentUser } = useAuth()
  const [playlists, setPlaylists] = useState([])
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  useEffect(() => {
    if (!currentUser?._id) return
    api
      .get(`/playlists/${currentUser._id}/getuserplaylists`)
      .then((res) => {
        const data = res.data?.data
        if (Array.isArray(data)) setPlaylists(data)
      })
      .catch(() => {})
  }, [currentUser?._id])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!name.trim() || !description.trim()) {
      toast.error('Name and description are required')
      return
    }
    try {
      const res = await api.post('/playlists/createplaylist', {
        name: name.trim(),
        description: description.trim(),
      })
      const created = res.data?.data
      if (created) setPlaylists((prev) => [created, ...prev])
      setName('')
      setDescription('')
      setCreating(false)
      toast.success('Playlist created')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not create playlist')
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 pb-20 lg:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[var(--fg)] flex items-center gap-2.5">
          <ListVideo size={22} className="text-[var(--highlight)]" aria-hidden="true" />
          My Playlists
        </h1>
        <button type="button" onClick={() => setCreating((c) => !c)} className="btn-studio">
          <Plus size={15} aria-hidden="true" />
          {creating ? 'Cancel' : 'New Playlist'}
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="studio-panel p-5 mb-6 space-y-3 max-w-[520px]">
          <input
            type="text"
            aria-label="Playlist name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Playlist name…"
            className="input-studio"
            required
          />
          <input
            type="text"
            aria-label="Playlist description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description…"
            className="input-studio"
            required
          />
          <button type="submit" className="btn-studio">
            Save Playlist
          </button>
        </form>
      )}

      {playlists.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {playlists.map((pl) => (
            <div key={pl._id} className="studio-card p-5">
              <h2 className="text-[17px] font-bold text-[var(--fg)] mb-1">{pl.name}</h2>
              <p className="text-[13px] text-[var(--fg-muted)] line-clamp-2 mb-3">{pl.description}</p>
              <span className="text-[12px] font-semibold text-[var(--highlight)] tabular-nums">
                {pl.videos?.length || 0} videos
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="studio-panel p-14 text-center">
          <ListVideo size={42} className="mx-auto mb-3 text-[var(--fg-subtle)]" aria-hidden="true" />
          <p className="text-[17px] font-semibold text-[var(--fg)] mb-1">No playlists yet</p>
          <p className="text-[14px] text-[var(--fg-muted)]">
            Create a playlist to organize your favorite videos.
          </p>
        </div>
      )}
    </div>
  )
}

export default Playlists
