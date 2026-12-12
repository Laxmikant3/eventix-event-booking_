import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, Sparkles, Ticket } from 'lucide-react'

import Logo from './Logo'

const BACKDROP =
  'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=2000&q=80'

const YEAR = new Date().getFullYear()

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-ink">
      <div className="absolute inset-0">
        <img src={BACKDROP} alt="" className="size-full object-cover object-center opacity-70" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,11,15,0.97)_0%,rgba(11,11,15,0.9)_38%,rgba(11,11,15,0.72)_65%,rgba(11,11,15,0.92)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/70" />
        <div className="absolute -left-40 top-1/3 size-[520px] rounded-full bg-brand/10 blur-[130px]" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1500px] flex-col px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/55 transition hover:text-brand-bright"
          >
            <ArrowLeft className="size-3.5" /> Back to browse
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="grid w-full max-w-5xl items-center gap-12 lg:grid-cols-[1fr_440px]">
            <div className="hidden lg:block">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.3em] text-brand-bright">
                <span className="h-3.5 w-1 rounded-full bg-brand" /> Eventix nights
              </p>
              <h2 className="font-display mt-5 text-[clamp(3rem,5.5vw,5.4rem)] uppercase leading-[0.92] tracking-wide text-white">
                Your next
                <br />
                great night
                <br />
                <span className="text-brand">starts here.</span>
              </h2>
              <p className="mt-6 max-w-md text-sm leading-relaxed text-white/60">
                From arena tours to centre-court finals — sign in to lock your seats in seconds and
                manage every ticket in one place.
              </p>

              <div className="mt-9 space-y-4">
                {[
                  { icon: Ticket, text: 'Live seat counts updated after every booking.' },
                  { icon: ShieldCheck, text: 'Secure JWT sessions protect your orders.' },
                  { icon: Sparkles, text: 'Free cancellation up until the event starts.' },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-3 text-sm text-white/70">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-brand ring-1 ring-white/10">
                      <item.icon className="size-4" />
                    </span>
                    {item.text}
                  </div>
                ))}
              </div>
            </div>

            <div className="mx-auto w-full max-w-md">
              <div className="rounded-2xl border border-white/10 bg-ink/85 p-6 shadow-[0_30px_100px_-25px_rgba(0,0,0,1)] backdrop-blur-xl sm:p-8">
                <h1 className="text-2xl font-bold text-white">{title}</h1>
                {subtitle && <p className="mt-1.5 text-sm text-smoke">{subtitle}</p>}
                <div className="mt-6">{children}</div>
              </div>
              {footer && <div className="mt-5 text-center text-sm text-white/45">{footer}</div>}
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-white/25">
          © {YEAR} Eventix · Built for the Incubyte TDD kata
        </p>
      </div>
    </div>
  )
}
