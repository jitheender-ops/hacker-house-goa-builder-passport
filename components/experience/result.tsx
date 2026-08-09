'use client'

import confetti from 'canvas-confetti'
import { AnimatePresence, motion } from 'framer-motion'
import { toPng } from 'html-to-image'
import { ArrowLeft, Check, Download, Loader2, Share2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { BuilderProfile } from '@/lib/builder'
import { Passport } from './passport'

const ease = [0.22, 1, 0.36, 1] as const

const EXPORT_STEPS = [
  'Preparing High Resolution Export',
  'Packaging Builder Passport',
  'Optimizing for X',
]

export function ResultScreen({
  profile,
  onRestart,
}: {
  profile: BuilderProfile
  onRestart: () => void
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [flipped, setFlipped] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [exporting, setExporting] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setRevealed(true), 350)
    return () => clearTimeout(t)
  }, [])

  // This URL doesn't depend on the exported image at all, so it can be
  // computed up front and used as a real <a href> — a genuine anchor click
  // is essentially never blocked by popup blockers (unlike a script-invoked
  // window.open()), including when a browser has pop-ups explicitly blocked
  // at the settings level for a site.
  //
  // The url param points back at "/" with ?name=&title= (not the bare
  // origin) so X's crawler sees dynamic OG metadata for THIS person's card
  // (see generateMetadata in app/page.tsx) instead of the generic site
  // default — otherwise every shared link shows the same placeholder image
  // regardless of who generated it.
  const tweetUrl = useMemo(() => {
    const text = `Just got my Builder Passport for Hacker House Goa 2026 🌴🚀\n\nReady to build with amazing people.\n\n#FrameInGoa`
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://hackerhouse.goa'
    const cardUrl = `${origin}/?name=${encodeURIComponent(profile.name)}&title=${encodeURIComponent(profile.title)}`
    return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(cardUrl)}`
  }, [profile.name, profile.title])

  const runExport = async () => {
    const node = cardRef.current
    if (!node) return
    if (flipped) setFlipped(false)

    for (const step of EXPORT_STEPS) {
      setExporting(step)
      await new Promise((r) => setTimeout(r, 450))
    }

    try {
      const dataUrl = await toPng(node, {
        pixelRatio: 3,
        cacheBust: true,
        backgroundColor: undefined,
      })

      const link = document.createElement('a')
      link.download = `${profile.builderId}-hh-goa-passport.png`
      link.href = dataUrl
      link.click()

      setExporting(null)
      setDone(true)
      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#f5c445', '#ff4d8d', '#2fd0a0', '#f4ecd8'],
      })
      setTimeout(() => setDone(false), 2200)
      return dataUrl
    } catch (e) {
      console.log('[v0] export error', e)
      setExporting(null)
      return null
    }
  }

  // Fires the image export/download in the background. Does NOT preventDefault
  // on the anchor's click — the browser's normal <a href target="_blank">
  // navigation to X happens at the same time, independent of this promise.
  const handleShareClick = () => {
    void (async () => {
      const dataUrl = await runExport()
      if (!dataUrl) return
      // On platforms that support attaching a real file (mostly mobile),
      // offer the native share sheet as a bonus — this is best-effort and
      // never blocks or replaces the <a href> tab that already opened.
      if (typeof navigator !== 'undefined' && navigator.canShare) {
        try {
          const res = await fetch(dataUrl)
          const blob = await res.blob()
          const file = new File([blob], `${profile.builderId}-hh-goa-passport.png`, { type: 'image/png' })
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              text: 'Just got my Builder Passport for Hacker House Goa 2026 🌴🚀',
              files: [file],
            })
          }
        } catch {
          // native share unavailable/cancelled — the downloaded PNG + the
          // already-open X tab from the <a href> are the reliable fallback
        }
      }
    })()
  }

  return (
    <motion.div
      key="result"
      className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-6 py-16"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease }}
    >
      <button
        onClick={onRestart}
        className="absolute left-6 top-6 inline-flex items-center gap-1.5 text-sm text-sand/70 transition-colors hover:text-sand"
      >
        <ArrowLeft className="h-4 w-4" /> New passport
      </button>

      <motion.p
        className="mb-8 text-center font-display text-sm uppercase tracking-[0.3em] text-gold/90"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.8, ease }}
      >
        You&apos;re officially in
      </motion.p>

      {/* card rises from below */}
      <motion.div
        initial={{ opacity: 0, y: 160, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 1.1, ease, delay: 0.15 }}
      >
        <Passport
          ref={cardRef}
          profile={profile}
          flipped={flipped}
          onFlip={() => setFlipped((f) => !f)}
          revealed={revealed}
        />
      </motion.div>

      {/* actions */}
      <motion.div
        className="mt-8 flex flex-wrap items-center justify-center gap-3"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.8, ease }}
      >
        <button
          onClick={() => runExport()}
          disabled={!!exporting}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-medium text-accent-foreground transition-transform duration-300 enabled:hover:scale-[1.03] enabled:active:scale-95 disabled:opacity-60"
        >
          {done ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
          {done ? 'Done' : 'Download'}
        </button>
        <a
          href={tweetUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleShareClick}
          aria-disabled={!!exporting}
          className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 font-medium text-sand transition-colors duration-300 hover:bg-secondary glass"
        >
          <Share2 className="h-4 w-4" />
          Share to X
        </a>
      </motion.div>

      {/* export overlay */}
      <AnimatePresence>
        {exporting && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-forest/70 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Loader2 className="mb-4 h-6 w-6 animate-spin text-gold" />
            <AnimatePresence mode="wait">
              <motion.p
                key={exporting}
                className="font-display text-lg font-semibold"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
              >
                {exporting}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
