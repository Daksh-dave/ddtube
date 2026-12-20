import { useState, useEffect } from 'react'
import { Heart } from 'lucide-react'
import VideoCard from '../components/VideoCard'
import api from '../api/axios'

const LikedVideos = () => {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/likes/getlikedvideo')
      .then((res) => {
        const data = res.data?.data
        if (Array.isArray(data)) {
          setVideos(data.map((item) => item.video || item).filter(Boolean))
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 pb-20 lg:pb-12">
      <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[var(--fg)] flex items-center gap-2.5 mb-6">
        <Heart size={22} className="text-[var(--highlight)]" aria-hidden="true" />
        Liked Videos
      </h1>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="spinner" role="status" aria-label="Loading liked videos" />
        </div>
      ) : videos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {videos.map((v) => (
            <VideoCard key={v._id} video={v} />
          ))}
        </div>
      ) : (
        <div className="studio-panel p-14 text-center">
          <Heart size={42} className="mx-auto mb-3 text-[var(--fg-subtle)]" aria-hidden="true" />
          <p className="text-[17px] font-semibold text-[var(--fg)] mb-1">No liked videos yet</p>
          <p className="text-[14px] text-[var(--fg-muted)]">
            Videos you like while signed in will appear here.
          </p>
        </div>
      )}
    </div>
  )
}

export default LikedVideos
