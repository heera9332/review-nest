import { headers as getHeaders } from 'next/headers.js'
import Image from 'next/image'
import { getPayload } from 'payload'
import React from 'react'
import { fileURLToPath } from 'url'

import config from '@/payload.config'
import './styles.css'

export default async function HomePage() {
  const headers = await getHeaders()
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers })

  const fileURL = `vscode://file/${fileURLToPath(import.meta.url)}`

  return (
    <div className="home min-h-screen bg-neutral-900 text-white flex flex-col items-center justify-between p-8">
      <div className="content flex flex-col items-center justify-center flex-grow">
        <picture>
          <source srcSet="https://raw.githubusercontent.com/payloadcms/payload/3.x/packages/ui/src/assets/payload-favicon.svg" />
          <Image
            alt="Payload Logo"
            height={65}
            src="https://raw.githubusercontent.com/payloadcms/payload/3.x/packages/ui/src/assets/payload-favicon.svg"
            width={65}
          />
        </picture>
        {!user && <h1 className="text-4xl font-bold my-6 text-center">Welcome to your new project.</h1>}
        {user && <h1 className="text-4xl font-bold my-6 text-center">Welcome back, {user.email}</h1>}
        <div className="links flex items-center gap-3">
          <a
            className="admin px-3 py-1 bg-white text-black rounded font-medium hover:bg-neutral-200 transition"
            href={payloadConfig.routes.admin}
            rel="noopener noreferrer"
            target="_blank"
          >
            Go to admin panel
          </a>
          <a
            className="docs px-3 py-1 bg-transparent text-white border border-white rounded font-medium hover:bg-white/10 transition"
            href="https://payloadcms.com/docs"
            rel="noopener noreferrer"
            target="_blank"
          >
            Documentation
          </a>
        </div>
      </div>
      <div className="footer flex items-center gap-2 text-sm text-neutral-400">
        <p>Update this page by editing</p>
        <a className="codeLink bg-neutral-800 text-white px-2 py-0.5 rounded font-mono" href={fileURL}>
          <code>app/(frontend)/page.tsx</code>
        </a>
      </div>
    </div>
  )
}
