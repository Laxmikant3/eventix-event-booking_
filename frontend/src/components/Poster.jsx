import { useState } from 'react'

import { categoryTheme } from '../utils/format'

export default function Poster({ event, className = '', children }) {
  const [failed, setFailed] = useState(false)
  const theme = categoryTheme(event?.category)
  const showImage = event?.image_url && !failed

  return (
    <div className={`relative overflow-hidden bg-ink-raised ${className}`}>
      {showImage ? (
        <img
          src={event.image_url}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div
          className={`absolute inset-0 bg-gradient-to-br ${theme.gradient} grid place-items-center`}
        >
          <span className="text-6xl opacity-30">{theme.emoji}</span>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_45%)]" />
        </div>
      )}
      {children}
    </div>
  )
}
