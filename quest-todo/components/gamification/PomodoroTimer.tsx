'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'

interface PomodoroProps {
  onComplete: (minutes: number) => void
}

const PRESETS = [
  { label: '25 min', minutes: 25 },
  { label: '15 min', minutes: 15 },
  { label: '5 min', minutes: 5 },
]

export function PomodoroTimer({ onComplete }: PomodoroProps) {
  const [duration, setDuration] = useState(25)
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number>(0)
  // Keep latest onComplete in a ref so the interval closure never goes stale
  const onCompleteRef = useRef(onComplete)
  useEffect(() => { onCompleteRef.current = onComplete }, [onComplete])

  const reset = useCallback((mins: number) => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setDuration(mins)
    setSecondsLeft(mins * 60)
    setRunning(false)
    setFinished(false)
  }, [])

  // Keep duration in a ref so the interval closure sees the latest value
  const durationRef = useRef(duration)
  useEffect(() => { durationRef.current = duration }, [duration])

  useEffect(() => {
    if (running) {
      startTimeRef.current = Date.now() - (durationRef.current * 60 - secondsLeft) * 1000
      intervalRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
        const remaining = durationRef.current * 60 - elapsed
        if (remaining <= 0) {
          clearInterval(intervalRef.current!)
          setSecondsLeft(0)
          setRunning(false)
          setFinished(true)
          onCompleteRef.current(durationRef.current)
        } else {
          setSecondsLeft(remaining)
        }
      }, 500)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [running]) // eslint-disable-line react-hooks/exhaustive-deps

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const progress = 1 - secondsLeft / (duration * 60)
  const circumference = 2 * Math.PI * 54

  return (
    <div className="flex flex-col items-center gap-6 py-4">
      {/* SVG circular timer */}
      <div className="relative w-36 h-36">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#1a1a2e" strokeWidth="8" />
          <circle
            cx="60" cy="60" r="54" fill="none"
            stroke={finished ? '#34d399' : '#f59e0b'}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono font-black text-3xl text-white">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          {running && <span className="text-xs text-xp-400 animate-pulse">FOCUS</span>}
          {finished && <span className="text-xs text-done-400">DONE!</span>}
        </div>
      </div>

      {/* Preset buttons */}
      <div className="flex gap-2">
        {PRESETS.map(p => (
          <button
            key={p.minutes}
            onClick={() => reset(p.minutes)}
            className={clsx(
              'text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all',
              duration === p.minutes && !running
                ? 'border-xp-500/50 text-xp-400 bg-xp-400/10'
                : 'border-bg-border text-slate-400 hover:text-white hover:border-bg-border/80'
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex gap-3">
        <button
          onClick={() => setRunning(r => !r)}
          disabled={finished}
          className={clsx(
            'px-6 py-2.5 rounded-xl font-display font-bold text-sm transition-all',
            running
              ? 'bg-slate-700 text-white hover:bg-slate-600'
              : 'bg-xp-500 text-bg-deep hover:bg-xp-600',
            'disabled:opacity-40 disabled:pointer-events-none'
          )}
        >
          {running ? '⏸ Pause' : finished ? '✅ Done' : '▶ Start'}
        </button>
        <button
          onClick={() => reset(duration)}
          className="px-4 py-2.5 rounded-xl font-display font-bold text-sm text-slate-400 hover:text-white border border-bg-border hover:border-bg-border/80 transition-all"
        >
          ↺ Reset
        </button>
      </div>

      {finished && (
        <div className="text-center animate-scale-in">
          <p className="text-done-400 font-display font-bold">Session complete! 🎉</p>
          <p className="text-xs text-slate-400 mt-1">+{duration} XP awarded</p>
        </div>
      )}
    </div>
  )
}
