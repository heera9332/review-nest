'use client'

import React, { useState } from 'react'
import { ShieldCheck, Palette, QrCode, Star, ArrowRight, Lock, Sparkles } from 'lucide-react'
import { VALUE_BENEFITS } from './data'
import { Reveal } from './Reveal'

const ICONS = {
  ShieldCheck,
  Palette,
  QrCode,
}

const LANG_SAMPLES = [
  { code: 'en', label: 'EN', sample: '"Super friendly team and spotless clinic!"' },
  { code: 'hi', label: 'हिन्दी', sample: '"स्टाफ का व्यवहार और सर्विस बहुत बढ़िया रही!"' },
  { code: 'gu', label: 'ગુજરાતી', sample: '"ખૂબ સરસ સેવા અને ઝડપી કામગીરી!"' },
  { code: 'es', label: 'ES', sample: '"Atención rápida, amable y muy profesional."' },
]

const CHANNEL_SAMPLES = [
  { label: 'QR Standee', path: '/apex-physio?source=qr' },
  { label: 'Web Link', path: '/apex-physio' },
  { label: 'Embed', path: '/embed/apex-physio' },
]

export function ValueProposition() {
  const [routingPreview, setRoutingPreview] = useState<'high' | 'low'>('high')
  const [langIndex, setLangIndex] = useState(0)
  const [channelIndex, setChannelIndex] = useState(0)

  return (
    <section className="border-t border-neutral-200/70 bg-neutral-50/70 py-16 sm:py-22">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-white px-3 py-1 text-xs font-semibold text-indigo-700 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5" />
            Built for Real Review Conversion
          </span>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
            Why Businesses Switch from Raw Google Links to ReviewNest
          </h2>
          <p className="mt-3 text-sm text-neutral-600 sm:text-base">
            Sending a bare Google Maps link leaves customers staring at an empty text box—and sends
            frustrated visitors straight to your public profile.
          </p>
        </Reveal>

        {/* 3 Interactive Value Pillars */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {VALUE_BENEFITS.map((item, idx) => {
            const Icon = ICONS[item.iconName]
            return (
              <Reveal key={item.id} delayMs={idx * 90} className="h-full">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors duration-200 group-hover:bg-indigo-600 group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
                        {item.metric}
                      </span>
                    </div>

                    <h3 className="mt-4 text-base font-semibold text-neutral-900">{item.title}</h3>
                    <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Interactive Micro-Preview per Pillar */}
                  <div className="mt-5 rounded-xl border border-neutral-200/80 bg-neutral-50/80 p-3">
                    {item.id === 'routing' && (
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setRoutingPreview('high')}
                            className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                              routingPreview === 'high'
                                ? 'bg-white text-emerald-700 shadow-2xs ring-1 ring-emerald-200'
                                : 'text-neutral-500 hover:text-neutral-800'
                            }`}
                          >
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span>4–5 Stars</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRoutingPreview('low')}
                            className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                              routingPreview === 'low'
                                ? 'bg-white text-amber-700 shadow-2xs ring-1 ring-amber-200'
                                : 'text-neutral-500 hover:text-neutral-800'
                            }`}
                          >
                            <Star className="h-3 w-3 fill-neutral-300 text-neutral-400" />
                            <span>1–3 Stars</span>
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium">
                          {routingPreview === 'high' ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-700 animate-panel-enter">
                              <ArrowRight className="h-3.5 w-3.5" />
                              Copies prompt &amp; opens Google Reviews
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-amber-700 animate-panel-enter">
                              <Lock className="h-3.5 w-3.5" />
                              Routes to Private Resolution Inbox
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {item.id === 'branding' && (
                      <div>
                        <div className="flex flex-wrap gap-1">
                          {LANG_SAMPLES.map((lang, lIdx) => (
                            <button
                              key={lang.code}
                              type="button"
                              onClick={() => setLangIndex(lIdx)}
                              className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                lIdx === langIndex
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-100'
                              }`}
                            >
                              {lang.label}
                            </button>
                          ))}
                        </div>
                        <p
                          key={LANG_SAMPLES[langIndex].code}
                          className="animate-panel-enter mt-2 truncate text-[11px] italic text-neutral-700"
                        >
                          {LANG_SAMPLES[langIndex].sample}
                        </p>
                      </div>
                    )}

                    {item.id === 'multichannel' && (
                      <div>
                        <div className="flex gap-1">
                          {CHANNEL_SAMPLES.map((ch, cIdx) => (
                            <button
                              key={ch.label}
                              type="button"
                              onClick={() => setChannelIndex(cIdx)}
                              className={`flex-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                                cIdx === channelIndex
                                  ? 'bg-neutral-900 text-white'
                                  : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-100'
                              }`}
                            >
                              {ch.label}
                            </button>
                          ))}
                        </div>
                        <p
                          key={CHANNEL_SAMPLES[channelIndex].path}
                          className="animate-panel-enter mt-2 truncate rounded bg-white px-2 py-1 font-mono text-[11px] text-indigo-700 ring-1 ring-neutral-200/80"
                        >
                          reviewnest.app{CHANNEL_SAMPLES[channelIndex].path}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
