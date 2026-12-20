import { useState, useRef, useEffect, useCallback, useId } from 'react'
import { Link } from 'react-router-dom'
import { Play, Volume2, VolumeX } from 'lucide-react'
import { formatDuration, resolveStreamUrl, syncMediaAudio } from '../utils/videoPlayback'
import { usePlayback } from '../context/PlaybackContext'

export { formatDuration }

const compactFormatter = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export const formatViews = (count) => {
  if (!count && count !== 0) return '0'
  return compactFormatter.format(count)
}

export const timeAgo = (dateStr) => {
  if (!dateStr) return ''
  const diffSec = Math.round((new Date(dateStr).getTime() - Date.now()) / 1000)
  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(diffSec, 'second')
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 2592000) return rtf.format(Math.round(diffSec / 86400), 'day')
  if (abs < 31536000) return rtf.format(Math.round(diffSec / 2592000), 'month')
  return rtf.format(Math.round(diffSec / 31536000), 'year')
}

const VideoCard = ({ video, isElevated = false, disableHoverLift = false }) => {
  const instanceId = useId()
  const audioId = `card-${instanceId}`
  const { activeAudioId, claimAudio, releaseAudio } = usePlayback()

  const [readySrc, setReadySrc] = useState(null)
  const [isHovered, setIsHovered] = useState(false)
  const [isMuted, setIsMuted] = useState(true)

  const videoRef = useRef(null)
  const audioRef = useRef(null)
  const hoverStoppedRef = useRef(false)
  const wasHoverStoppedRef = useRef(false)

  const streamUrl = resolveStreamUrl(video, '720p')
  const videoReady = Boolean(streamUrl && readySrc === streamUrl)
  const hasPairedAudio = Boolean(video.audioUrl)
  const isAudioLive = isHovered && !isMuted && activeAudioId === audioId

  const ensurePlaying = useCallback(() => {
    const el = videoRef.current
    if (!el || !el.isConnected || hoverStoppedRef.current) return
    if (document.visibilityState === 'hidden') return
    if (el.paused) {
      el.play().catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (!streamUrl) return
    ensurePlaying()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        ensurePlaying()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [streamUrl, ensurePlaying])

  useEffect(() => {
    syncMediaAudio({
      videoEl: videoRef.current,
      audioEl: audioRef.current,
      hasPairedAudio,
      shouldPlayAudio: isAudioLive,
    })
  }, [hasPairedAudio, isAudioLive])

  useEffect(() => {
    return () => {
      releaseAudio(audioId)
    }
  }, [audioId, releaseAudio])

  const handleVideoLoaded = () => {
    setReadySrc(streamUrl)
    ensurePlaying()
  }

  const handleVideoEnded = () => {
    const el = videoRef.current
    if (!el || hoverStoppedRef.current) return
    el.currentTime = 0
    el.play().catch(() => {})
  }

  const handleUnexpectedPause = () => {
    const el = videoRef.current
    if (!el || !el.isConnected || hoverStoppedRef.current) return
    if (document.visibilityState === 'visible' && el.readyState >= 2) {
      window.requestAnimationFrame(() => {
        if (
          !hoverStoppedRef.current &&
          videoRef.current?.paused &&
          document.visibilityState === 'visible'
        ) {
          videoRef.current.play().catch(() => {})
        }
      })
    }
  }

  const activateHover = () => {
    hoverStoppedRef.current = false
    setIsHovered(true)
    setIsMuted(true)
    const el = videoRef.current
    const aEl = audioRef.current
    if (el) {
      if (wasHoverStoppedRef.current) {
        el.currentTime = 0
        if (aEl) aEl.currentTime = 0
        wasHoverStoppedRef.current = false
      }
      el.muted = true
      if (el.paused) {
        el.play().catch(() => {})
      }
    }
  }

  const stopOnHoverLeave = () => {
    hoverStoppedRef.current = true
    wasHoverStoppedRef.current = true
    setIsHovered(false)
    setIsMuted(true)
    releaseAudio(audioId)
    syncMediaAudio({
      videoEl: videoRef.current,
      audioEl: audioRef.current,
      hasPairedAudio,
      shouldPlayAudio: false,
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
  }

  const handleFocus = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return
    activateHover()
  }

  const handleBlur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return
    stopOnHoverLeave()
  }

  const handleToggleMute = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const nextWantSound = !isAudioLive
    const videoEl = videoRef.current

    if (nextWantSound) {
      hoverStoppedRef.current = false
      claimAudio(audioId)
      setIsMuted(false)
      if (videoEl && videoEl.paused) {
        videoEl.play().catch(() => {})
      }
      syncMediaAudio({
        videoEl,
        audioEl: audioRef.current,
        hasPairedAudio,
        shouldPlayAudio: true,
      })
    } else {
      setIsMuted(true)
      releaseAudio(audioId)
      syncMediaAudio({
        videoEl,
        audioEl: audioRef.current,
        hasPairedAudio,
        shouldPlayAudio: false,
      })
    }
  }

  return (
    <div
      onMouseEnter={activateHover}
      onMouseLeave={stopOnHoverLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={`studio-card relative overflow-hidden group ${
        disableHoverLift ? 'studio-card-orbit' : ''
      } ${
        isElevated
          ? '!border-[var(--highlight-deep)] ring-2 ring-[var(--highlight)]/60 !shadow-[var(--card-shadow-hover)]'
          : ''
      }`}
    >
      {isHovered && video.audioUrl && (
        <audio
          ref={audioRef}
          src={video.audioUrl}
          loop
          preload="auto"
          muted={!isAudioLive}
        />
      )}

      {/* Hover-only Mute / Sound Toggle (never rendered when idle) */}
      {isHovered && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleToggleMute}
          aria-pressed={isAudioLive}
          aria-label={isAudioLive ? 'Mute video preview' : 'Unmute video preview'}
          title={isAudioLive ? 'Mute audio' : 'Unmute audio'}
          className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors shadow-md ${
            isAudioLive
              ? 'bg-[#adc178] text-[#2c221d] border-[#dde5b6]'
              : 'bg-[#231b16]/85 text-[#f0ead2] border-white/20 hover:text-[#adc178]'
          }`}
        >
          {isAudioLive ? (
            <Volume2 size={14} aria-hidden="true" />
          ) : (
            <VolumeX size={14} aria-hidden="true" />
          )}
        </button>
      )}

      <Link
        to={`/video/${video._id}`}
        className="block no-underline text-inherit"
      >
        {/* 16:9 Stage Frame */}
        <div className="relative aspect-video bg-[var(--stage)] overflow-hidden">
          <img
            src={video.thumbnail}
            alt={video.title}
            width={640}
            height={360}
            loading="eager"
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${
              videoReady ? 'opacity-0' : 'opacity-100'
            }`}
          />

          {streamUrl && (
            <video
              ref={videoRef}
              src={streamUrl}
              poster={video.thumbnail}
              autoPlay
              muted={!isAudioLive}
              loop
              playsInline
              preload={video.isLongVideo || video.hasOriginalAudio ? 'metadata' : 'auto'}
              aria-hidden="true"
              onLoadedData={handleVideoLoaded}
              onCanPlay={handleVideoLoaded}
              onPlaying={() => setReadySrc(streamUrl)}
              onEnded={handleVideoEnded}
              onPause={handleUnexpectedPause}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* Category + Original Audio Badges */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10 max-w-[calc(100%-3.5rem)]">
            {video.category && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#adc178] text-[#2c221d] shadow-sm shrink-0">
                {video.category}
              </span>
            )}
            {video.hasOriginalAudio && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#231b16]/85 text-[#dde5b6] border border-white/15 backdrop-blur-xs truncate">
                Original Audio
              </span>
            )}
          </div>

          {/* Modern Frosted Duration Pill */}
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[#1c1511]/85 text-[#f8f4e6] border border-white/15 backdrop-blur-md tabular-nums z-10 shadow-sm">
            {formatDuration(video.duration)}
          </span>

          {/* Subtle play indicator */}
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10"
          >
            <span className="w-11 h-11 rounded-full bg-[#adc178] text-[#2c221d] flex items-center justify-center shadow-lg">
              <Play size={16} fill="currentColor" className="ml-0.5" />
            </span>
          </span>
        </div>

        {/* Metadata */}
        <div className="p-4 flex gap-3">
          <img
            src={video.owner?.avatar || 'https://i.pravatar.cc/150?img=10'}
            alt={video.owner?.fullName || 'Creator'}
            width={36}
            height={36}
            loading="lazy"
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-[var(--terracotta)]/50"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-bold leading-snug text-[var(--fg-strong)] line-clamp-2 mb-1">
              {video.title}
            </h3>
            <p className="text-[12px] font-medium text-[var(--fg-muted)] truncate">
              {video.owner?.fullName || video.owner?.username}
            </p>
            <p className="text-[12px] text-[var(--fg-subtle)] tabular-nums mt-0.5">
              {formatViews(video.view ?? video.views ?? 0)} views · {timeAgo(video.createdAt)}
            </p>
          </div>
        </div>
      </Link>
    </div>
  )
}

export default VideoCard
