import 'dotenv/config'

import path from 'path'
import { fileURLToPath } from 'url'

import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Destinations } from './collections/Destinations'
import { Activities } from './collections/Activities'
import { Packages } from './collections/Packages'
import { Journal } from './collections/Journal'

import { HomePage } from './globals/HomePage'
import { AboutPage } from './globals/AboutPage'
import { SiteSettings } from './globals/SiteSettings'

// ❌ 2. We completely removed the import for the old custom adapter

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,

    // Live Preview: edit on the left, see the real site page on the right.
    livePreview: {
      url: ({ data, collectionConfig, globalConfig }) => {
        const base = process.env.NEXT_PUBLIC_SERVER_URL || ''
        const slug = typeof data?.slug === 'string' ? data.slug : ''

        const detailPaths: Record<string, string> = {
          packages: '/packages',
          destinations: '/destinations',
          journal: '/journal',
        }
        const globalPaths: Record<string, string> = {
          'home-page': '/',
          'about-page': '/about',
          'site-settings': '/',
        }

        if (collectionConfig) {
          const root = detailPaths[collectionConfig.slug]
          if (!root) return `${base}/`
          // New, unsaved documents have no slug yet: show the list page.
          return `${base}${root}${slug ? `/${slug}` : ''}`
        }

        return `${base}${globalPaths[globalConfig?.slug ?? ''] ?? '/'}`
      },
      collections: ['packages', 'destinations', 'journal'],
      globals: ['home-page', 'about-page', 'site-settings'],
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 375, height: 667 },
        { label: 'Tablet', name: 'tablet', width: 768, height: 1024 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },

  collections: [
    Users,
    Media,
    Destinations,
    Activities,
    Packages,
    Journal,
  ],

  globals: [
    HomePage,
    AboutPage,
    SiteSettings,
  ],

  editor: lexicalEditor(),

  secret: process.env.PAYLOAD_SECRET || '',

  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
  }),

  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },

  // 👇 3. Replace the old cloudStoragePlugin with the official vercelBlobStorage
  plugins: [
    vercelBlobStorage({
      enabled: true,
      collections: {
        media: {
          prefix: 'media',
          disablePayloadAccessControl: true,
        },
      },
      token: process.env.BLOB_READ_WRITE_TOKEN,
      clientUploads: true, // Bypasses Vercel's 4.5MB upload limit
    }),
  ],
})