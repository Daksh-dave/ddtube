import { useState, useRef, useEffect, useId, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MessageCircle, Share2, Video as VideoIcon } from 'lucide-react'
import { timeAgo } from './VideoCard'
import VideoStageOverlay from './VideoStageOverlay'
import {
  clampPlaybackRate,
  resolveStreamUrl,
  seekMediaBy,
  seekMediaTo,
  syncMediaAudio,
} from '../utils/videoPlayback'
import { usePlayback } from '../context/PlaybackContext'
import toast from 'react-hot-toast'

const compactFmt = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

const TweetCard = ({ tweet }) => {
  const instanceId = useId()
  const audioId = `tweet-${instanceId}`
  const { activeAudioId, claimAudio, releaseAudio } = usePlayback()

  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(tweet.likes || 0)
  const [playing, setPlaying] = useState(Boolean(tweet.videoUrl))
  const [pausedByUser, setPausedByUser] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [muted, setMuted] = useState(true)
  const [playbackRate, setPlaybackRateState] = useState(1)
  const [isLooping, setIsLooping] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(tweet.duration || 0)
  const [bufferedEnd, setBufferedEnd] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const [showReply, setShowReply] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [replies, setReplies] = useState([])

  const stageContainerRef = useRef(null)
  const videoRef = useRef(null)
  const audioRef = useRef(null)
  const userPausedRef = useRef(false)
  const hoverStoppedRef = useRef(false)
  const wasHoverStoppedRef = useRef(false)

  const hasPairedAudio = Boolean(tweet.audioUrl)
  const isAudioLive = (isHovered || pausedByUser) && !muted && activeAudioId === audioId

  useEffect(() => {
    syncMediaAudio({
      videoEl: videoRef.current,
      audioEl: audioRef.current,
      hasPairedAudio,
      shouldPlayAudio: isAudioLive,
      playbackRate,
    })
  }, [hasPairedAudio, isAudioLive, playbackRate])

  useEffect(() => {
    return () => {
      releaseAudio(audioId)
    }
  }, [audioId, releaseAudio])

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(stageContainerRef.current && document.fullscreenElement === stageContainerRef.current))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  const handleLike = () => {
    setLikeCount((c) => (liked ? c - 1 : c + 1))
    setLiked((l) => !l)
  }

  const handleVideoHoverEnter = () => {
    hoverStoppedRef.current = false
    userPausedRef.current = false
    setPausedByUser(false)
    setIsHovered(true)
    setMuted(true)
    const el = videoRef.current
    const aEl = audioRef.current
    if (el) {
      if (wasHoverStoppedRef.current) {
        el.currentTime = 0
        if (aEl) aEl.currentTime = 0
        setCurrentTime(0)
        wasHoverStoppedRef.current = false
      }
      el.muted = true
      if (el.paused) {
        el.play().catch(() => {})
        setPlaying(true)
      }
    }
  }

  const handleVideoHoverLeave = () => {
    hoverStoppedRef.current = true
    userPausedRef.current = false
    wasHoverStoppedRef.current = true
    setPausedByUser(false)
    setIsHovered(false)
    setMuted(true)
    releaseAudio(audioId)
    syncMediaAudio({
      videoEl: videoRef.current,
      audioEl: audioRef.current,
      hasPairedAudio,
      shouldPlayAudio: false,
      playbackRate,
    })
    if (videoRef.current) {
      if (!videoRef.current.paused) {
        videoRef.current.pause()
      }
      videoRef.current.currentTime = 0
    }
    if (audioRef.current) {
      audioRef.current.currentTime = 0
    }
    setCurrentTime(0)
    setPlaying(false)
  }

  const handleVideoFocus = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return
    setIsHovered(true)
  }

  const handleVideoBlur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return
    handleVideoHoverLeave()
  }

  const togglePlay = useCallback(() => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      userPausedRef.current = false
      hoverStoppedRef.current = false
      wasHoverStoppedRef.current = false
      setPausedByUser(false)
      el.play().catch(() => {})
      if (!muted && activeAudioId === audioId) {
        syncMediaAudio({
          videoEl: el,
          audioEl: audioRef.current,
          hasPairedAudio,
          shouldPlayAudio: true,
          playbackRate,
        })
      }
      setPlaying(true)
    } else {
      userPausedRef.current = true
      setPausedByUser(true)
      el.pause()
      if (audioRef.current) audioRef.current.pause()
      setPlaying(false)
    }
  }, [activeAudioId, audioId, hasPairedAudio, muted, playbackRate])

  const toggleMute = useCallback(
    (e) => {
      e?.stopPropagation?.()
      const nextWantSound = !isAudioLive
      const el = videoRef.current

      if (nextWantSound) {
        hoverStoppedRef.current = false
        claimAudio(audioId)
        setMuted(false)
        syncMediaAudio({
          videoEl: el,
          audioEl: audioRef.current,
          hasPairedAudio,
          shouldPlayAudio: true,
          playbackRate,
        })
      } else {
        setMuted(true)
        releaseAudio(audioId)
        syncMediaAudio({
          videoEl: el,
          audioEl: audioRef.current,
          hasPairedAudio,
          shouldPlayAudio: false,
          playbackRate,
        })
      }
    },
    [audioId, claimAudio, hasPairedAudio, isAudioLive, playbackRate, releaseAudio]
  )

  const handleSeekBy = useCallback(
    (delta) => {
      const next = seekMediaBy(videoRef.current, audioRef.current, delta, { hasPairedAudio })
      setCurrentTime(next)
    },
    [hasPairedAudio]
  )

  const handleSeekTo = useCallback(
    (target) => {
      const next = seekMediaTo(videoRef.current, audioRef.current, target, { hasPairedAudio })
      setCurrentTime(next)
    },
    [hasPairedAudio]
  )

  const handlePlaybackRateChange = useCallback((nextRate) => {
    const clamped = clampPlaybackRate(nextRate)
    setPlaybackRateState(clamped)
    if (videoRef.current) videoRef.current.playbackRate = clamped
    if (audioRef.current) audioRef.current.playbackRate = clamped
  }, [])

  const handleToggleFullscreen = useCallback(() => {
    const container = stageContainerRef.current
    if (!container) return
    if (document.fullscreenElement === container) {
      document.exitFullscreen?.().catch(() => {})
    } else {
      container.requestFullscreen?.().catch(() => {})
    }
  }, [])

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.origin + '/tweets')
    toast.success('Tweet link copied')
  }

  const handleReplySubmit = (e) => {
    e.preventDefault()
    if (!replyText.trim()) return
    setReplies((prev) => [...prev, { id: Date.now(), text: replyText.trim() }])
    setReplyText('')
    toast.success('Reply posted')
  }

  const hasVideo = Boolean(tweet.videoUrl)

  return (
    <article className="studio-card p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <Link
          to={`/channel/${tweet.owner?.username || 'creator'}`}
          className="flex items-center gap-3 no-underline text-inherit min-w-0"
        >
          <img
            src={tweet.owner?.avatar || 'https://i.pravatar.cc/150?img=10'}
            alt={tweet.owner?.fullName || 'Creator'}
            width={42}
            height={42}
            loading="lazy"
            className="w-[42px] h-[42px] rounded-full object-cover border border-[var(--terracotta)]/50 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-[var(--fg-strong)] truncate">
              {tweet.owner?.fullName}
            </p>
            <p className="text-[13px] text-[var(--fg-subtle)] truncate">
              @{tweet.owner?.username} · {timeAgo(tweet.createdAt)}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasVideo && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-fg)]">
              <VideoIcon size={11} aria-hidden="true" />
              {tweet.hasOriginalAudio ? 'Original Audio' : 'Video'}
            </span>
          )}
          {tweet.category && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-sage)] text-[var(--fg-strong)] border border-[var(--hairline)]">
              {tweet.category}
            </span>
          )}
        </div>
      </div>

      {/* Body text */}
      <p className="text-[15px] leading-relaxed text-[var(--fg)] mb-3.5 break-words">
        {tweet.content}
      </p>

      {/* Video Tweet Player */}
      {hasVideo ? (
        <div
          ref={stageContainerRef}
          onMouseEnter={handleVideoHoverEnter}
          onMouseLeave={handleVideoHoverLeave}
          onFocus={handleVideoFocus}
          onBlur={handleVideoBlur}
          className="relative aspect-video rounded-xl overflow-hidden bg-[var(--stage)] border border-[var(--hairline)] mb-3.5 group shadow-md"
        >
          {tweet.audioUrl && (
            <audio
              ref={audioRef}
              src={tweet.audioUrl}
              loop={isLooping}
              preload={isHovered ? 'auto' : 'none'}
              muted={!isAudioLive}
            />
          )}

          <video
            ref={videoRef}
            src={resolveStreamUrl(tweet, '720p')}
            poster={tweet.coverPhoto}
            autoPlay
            muted={!isAudioLive}
            loop={isLooping}
            playsInline
            preload={tweet.isLongVideo || tweet.hasOriginalAudio ? 'metadata' : 'auto'}
            onLoadedMetadata={(e) => {
              const el = e.currentTarget
              el.playbackRate = playbackRate
              if (Number.isFinite(el.duration) && el.duration > 0) {
                setDuration(el.duration)
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
            onProgress={(e) => {
              const el = e.currentTarget
              if (el.buffered?.length > 0) {
                setBufferedEnd(el.buffered.end(el.buffered.length - 1))
              }
            }}
            onCanPlay={(e) => {
              if (!hoverStoppedRef.current && !userPausedRef.current && e.currentTarget.paused) {
                e.currentTarget.play().catch(() => {})
              }
            }}
            onEnded={(e) => {
              if (isLooping && !hoverStoppedRef.current && !userPausedRef.current) {
                e.currentTarget.currentTime = 0
                e.currentTarget.play().catch(() => {})
              } else {
                setPlaying(false)
              }
            }}
            onPlay={() => setPlaying(true)}
            onPause={(e) => {
              setPlaying(false)
              if (
                !hoverStoppedRef.current &&
                !userPausedRef.current &&
                document.visibilityState === 'visible' &&
                e.currentTarget.isConnected
              ) {
                window.requestAnimationFrame(() => {
                  if (!hoverStoppedRef.current && !userPausedRef.current) {
                    e.currentTarget.play().catch(() => {})
                  }
                })
              }
            }}
            className="w-full h-full object-cover"
          />

          <VideoStageOverlay
            variant="tweet"
            playing={playing}
            pausedByUser={pausedByUser}
            currentTime={currentTime}
            duration={duration}
            bufferedEnd={bufferedEnd}
            isHovered={isHovered}
            isAudioLive={isAudioLive}
            playbackRate={playbackRate}
            onPlaybackRateChange={handlePlaybackRateChange}
            isLooping={isLooping}
            onToggleLoop={() => setIsLooping((l) => !l)}
            onTogglePlay={togglePlay}
            onToggleMute={toggleMute}
            onSeekBy={handleSeekBy}
            onSeekTo={handleSeekTo}
            onToggleFullscreen={handleToggleFullscreen}
            isFullscreen={isFullscreen}
          />
        </div>
      ) : tweet.coverPhoto ? (
        <div className="rounded-xl overflow-hidden border border-[var(--hairline)] mb-3.5 bg-[var(--track)] shadow-sm">
          <img
            src={tweet.coverPhoto}
            alt="Tweet attachment"
            width={800}
            height={450}
            loading="lazy"
            className="w-full max-h-[360px] object-cover block"
          />
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex items-center gap-4 sm:gap-5 pt-3 border-t border-[var(--hairline)]">
        <button
          type="button"
          onClick={handleLike}
          aria-pressed={liked}
          className={`inline-flex items-center gap-1.5 text-[13px] font-semibold px-3 py-1 rounded-full transition-colors cursor-pointer ${
            liked
              ? 'bg-[var(--highlight)] text-[#2c221d]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-strong)] hover:bg-[var(--surface-sage)]'
          }`}
        >
          <Heart size={15} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
          <span className="tabular-nums">{compactFmt.format(likeCount)}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowReply((s) => !s)}
          aria-expanded={showReply}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg-strong)] hover:bg-[var(--surface-sage)] px-3 py-1 rounded-full transition-colors cursor-pointer"
        >
          <MessageCircle size={15} aria-hidden="true" />
          <span className="tabular-nums">{(tweet.replies || 0) + replies.length}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg-strong)] hover:bg-[var(--surface-sage)] px-3 py-1 rounded-full transition-colors cursor-pointer ml-auto"
        >
          <Share2 size={15} aria-hidden="true" />
          <span>Share</span>
        </button>
      </div>

      {/* Inline Reply Drawer */}
      {showReply && (
        <div className="mt-3 pt-3 border-t border-[var(--hairline)] space-y-2.5">
          {replies.map((r) => (
            <div key={r.id} className="text-[13px] px-3 py-2 rounded-lg bg-[var(--field)] text-[var(--fg)]">
              <span className="font-semibold mr-2">You:</span>
              {r.text}
            </div>
          ))}
          <form onSubmit={handleReplySubmit} className="flex gap-2">
            <input
              type="text"
              aria-label="Write a reply"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a reply…"
              className="input-studio !py-2 text-[13px]"
            />
            <button type="submit" className="btn-studio !py-2 !px-4 text-[13px] shrink-0">
              Reply
            </button>
          </form>
        </div>
      )}
    </article>
  )
}

export default TweetCard
