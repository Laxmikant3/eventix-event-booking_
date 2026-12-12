import { Link } from 'react-router-dom'
import { ArrowLeft, Clapperboard } from 'lucide-react'

import Logo from '../components/Logo'

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 pt-20">
      <div className="max-w-lg text-center">
        <div className="mx-auto mb-8 w-fit">
          <Logo />
        </div>
        <p className="font-display text-[110px] leading-none text-brand/25">404</p>
        <div className="mx-auto -mt-2 grid size-14 place-items-center rounded-full bg-brand/10 text-brand ring-1 ring-brand/20">
          <Clapperboard className="size-6" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">This scene doesn&apos;t exist</h1>
        <p className="mt-2 text-sm leading-relaxed text-smoke">
          The page you were looking for has left the building. The good news: there are plenty of
          great nights still on the schedule.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex items-center gap-2 rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright"
        >
          <ArrowLeft className="size-4" /> Back to browse
        </Link>
      </div>
    </div>
  )
}
