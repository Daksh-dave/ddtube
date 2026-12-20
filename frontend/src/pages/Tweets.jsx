import { useState, useMemo, useEffect } from 'react'
import TweetCard from '../components/TweetCard'
import ScrollReveal from '../components/ScrollReveal'
import { MessageSquare, PenSquare, X, Video as VideoIcon, Image as ImageIcon } from 'lucide-react'
import { MOCK_TWEETS } from '../data/mockData'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import toast from 'react-hot-toast'

const TWEET_FILTERS = ['All', 'Video Tweets', 'Long Videos', 'Food', 'Places', 'Animals', 'Cars']

const Tweets = () => {
  const { isAuthenticated, currentUser } = useAuth()
  const [tweets, setTweets] = useState(MOCK_TWEETS)
  const [filter, setFilter] = useState('All')
  const [composerOpen, setComposerOpen] = useState(false)
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('Food')
  const [coverPhoto, setCoverPhoto] = useState(null)
  const [posting, setPosting] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) return
    api
      .get('/tweets/getusertweets')
      .then((res) => {
        const userTweets = res.data?.data?.tweets
        if (Array.isArray(userTweets) && userTweets.length > 0) {
          const normalized = userTweets.map((t) => ({
            ...t,
            owner: t.users?.[0] || currentUser || { username: 'you', fullName: 'You' },
            type: t.coverPhoto ? 'image' : 'text',
          }))
          setTweets([...normalized, ...MOCK_TWEETS])
        }
      })
      .catch(() => {})
  }, [isAuthenticated, currentUser])

  const filteredTweets = useMemo(() => {
    if (filter === 'All') return tweets
    if (filter === 'Video Tweets') return tweets.filter((t) => t.type === 'video' || Boolean(t.videoUrl))
    if (filter === 'Long Videos') {
      return tweets.filter((t) => Boolean(t.isLongVideo || (t.duration && t.duration >= 480)))
    }
    return tweets.filter((t) => t.category === filter)
  }, [tweets, filter])

  const handlePostTweet = async (e) => {
    e.preventDefault()
    if (!content.trim()) {
      toast.error('Write something before posting')
      return
    }
    setPosting(true)

    if (isAuthenticated) {
      try {
        const formData = new FormData()
        formData.append('content', content.trim())
        if (coverPhoto) formData.append('coverPhoto', coverPhoto)
        const res = await api.post('/tweets/createtweet', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        const created = res.data?.data
        if (created) {
          setTweets((prev) => [
            {
              ...created,
              category,
              type: created.coverPhoto ? 'image' : 'text',
              owner: currentUser,
              likes: 0,
              replies: 0,
            },
            ...prev,
          ])
          setContent('')
          setCoverPhoto(null)
          setComposerOpen(false)
          setPosting(false)
          toast.success('Tweet published')
          return
        }
      } catch {
        // Fallback to local preview if backend unavailable
      }
    }

    const previewUrl = coverPhoto ? URL.createObjectURL(coverPhoto) : undefined
    setTweets((prev) => [
      {
        _id: `local-tweet-${Date.now()}`,
        category,
        type: previewUrl ? 'image' : 'text',
        content: content.trim(),
        coverPhoto: previewUrl,
        owner: currentUser || {
          username: 'studioGuest',
          fullName: 'Studio Creator',
          avatar: 'https://i.pravatar.cc/150?img=12',
        },
        createdAt: new Date().toISOString(),
        likes: 0,
        replies: 0,
      },
      ...prev,
    ])
    setContent('')
    setCoverPhoto(null)
    setComposerOpen(false)
    setPosting(false)
    toast.success(isAuthenticated ? 'Tweet added to feed' : 'Posted in preview feed')
  }

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 py-8 pb-24 lg:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[24px] sm:text-[30px] font-extrabold tracking-[-0.03em] text-[var(--fg-strong)] flex items-center gap-2.5">
            <MessageSquare size={24} className="text-[var(--highlight-deep)]" aria-hidden="true" />
            Community & Video Tweets
          </h1>
          <p className="text-[14px] text-[var(--fg-muted)] mt-1">
            Short-form video clips and creator updates across Food, Places, Animals, and Cars.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen((o) => !o)}
          className="btn-studio"
        >
          {composerOpen ? <X size={15} aria-hidden="true" /> : <PenSquare size={15} aria-hidden="true" />}
          {composerOpen ? 'Close' : 'Post Tweet'}
        </button>
      </div>

      {composerOpen && (
        <form onSubmit={handlePostTweet} className="studio-panel p-5 mb-6 animate-slide-up">
          <label htmlFor="tweet-content" className="block text-[13px] font-semibold text-[var(--fg-strong)] mb-2">
            Share an update or photo
          </label>
          <textarea
            id="tweet-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What’s happening in food, travel, wildlife, or cars?…"
            rows={3}
            className="input-studio resize-y mb-3"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="btn-studio-outline !py-1.5 !px-3.5 text-[12px] cursor-pointer">
                <ImageIcon size={14} aria-hidden="true" />
                <span>{coverPhoto ? coverPhoto.name : 'Attach photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setCoverPhoto(e.target.files?.[0] || null)}
                />
              </label>

              <select
                aria-label="Select tweet category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-studio !w-auto !py-1.5 !px-3 text-[12px] bg-[var(--field)] text-[var(--fg)]"
              >
                <option value="Food">Food</option>
                <option value="Places">Places</option>
                <option value="Animals">Animals</option>
                <option value="Cars">Cars</option>
              </select>
            </div>

            <button type="submit" disabled={posting} className="btn-studio !py-2 !px-5 text-[13px]">
              {posting ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
        {TWEET_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`chip-studio ${filter === f ? 'active' : ''}`}
          >
            {f === 'Video Tweets' && <VideoIcon size={13} aria-hidden="true" />}
            <span>{f}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-5">
        {filteredTweets.map((tweet, idx) => (
          <ScrollReveal key={tweet._id} delay={(idx % 3) * 60}>
            <TweetCard tweet={tweet} />
          </ScrollReveal>
        ))}
      </div>
    </div>
  )
}

export default Tweets
