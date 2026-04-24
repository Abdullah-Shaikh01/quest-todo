'use client'

import { useEffect, useState } from 'react'
import { useToast } from '@/hooks/useToast'
import type { ToastMessage } from '@/types'
import { clsx } from 'clsx'

const icons: Record<ToastMessage['type'], string> = {
  success: '✅',
  info: 'ℹ️',
  warning: '⚠️',
  levelup: '⬆️',
  achievement: '🏆',
}

const styles: Record<ToastMessage['type'], string> = {
  success: 'border-done-500/50 bg-done-500/10',
  info: 'border-lvl-400/50 bg-lvl-400/10',
  warning: 'border-streak-400/50 bg-streak-400/10',
  levelup: 'border-xp-400/50 bg-xp-400/10',
  achievement: 'border-achieve-400/50 bg-achieve-400/10',
}

function Toast({ toast, onDismiss }: { toast: ToastMessage; onDismiss: () => void }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))
  }, [])

  return (
    <div
      onClick={onDismiss}
      className={clsx(
        'flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-sm cursor-pointer',
        'transition-all duration-300 select-none',
        styles[toast.type],
        visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
      )}
    >
      <span className="text-xl leading-none mt-0.5">{icons[toast.type]}</span>
      <div className="flex-1 min-w-0">
        <p className="font-display font-semibold text-sm text-white">{toast.title}</p>
        {toast.message && (
          <p className="text-xs text-slate-400 mt-0.5">{toast.message}</p>
        )}
      </div>
    </div>
  )
}

export function ToastContainer() {
  const { toasts, dismiss } = useToast()

  return (
    <div className="fixed bottom-6 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map(t => (
        <Toast key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  )
}
