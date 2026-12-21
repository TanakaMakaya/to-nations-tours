/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * One-off import of the original hard-coded journal articles
 * (src/data/journeys/journal/*) into the Payload `journal` collection.
 *
 *   npx tsx scripts/migrate-journal.ts --dry-run   # convert only, no DB / network
 *   npx tsx scripts/migrate-journal.ts             # import (skips slugs that already exist)
 *
 * Imported articles are created as drafts so you can review them in /admin
 * before publishing. Run with --publish to publish immediately.
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { JSDOM } from 'jsdom'
import { getPayload, type Payload } from 'payload'
import {
  convertHTMLToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'

import config from '../src/payload.config'
import { journalEditor } from '../src/collections/Journal'
import { journalArticles } from '../src/data/journeys/journal/journal'

const DRY_RUN = process.argv.includes('--dry-run')
const PUBLISH = process.argv.includes('--publish')

type LexicalNode = Record<string, any>

const IMG_MARK = '@@IMG:'

/** next/image renders /_next/image?url=<encoded>&w=..; recover the original URL. */
function originalSrc(src: string): string {
  if (src.startsWith('/_next/image')) {
    const url = new URL(src, 'http://localhost').searchParams.get('url')
    if (url) return url
  }
  return src
}

const ARTICLE_FILES: Record<string, string> = {
  'ultimate-first-time-guide-to-cape-town': 'cape-town.tsx',
  'what-to-pack-for-an-african-safari': 'packing.tsx',
  'hidden-gems-of-zimbabwe': 'zimbabwe.tsx',
  'luxury-safaris-in-botswana': 'botswana.tsx',
}

/**
 * The old articles use next/image and next/link, which can't render outside
 * Next.js. Copy each one to a temp dir with plain <img>/<a> stand-ins instead.
 */
async function loadArticle(slug: string): Promise<ComponentType> {
  const file = ARTICLE_FILES[slug]
  if (!file) throw new Error(`No article source for "${slug}"`)

  const source = fs.readFileSync(
    path.resolve(process.cwd(), 'src/data/journeys/journal', file),
    'utf8',
  )

  const patched =
    `import * as React from 'react'\n` +
    `const Image = (p: any) => React.createElement('img', { src: p.src, alt: p.alt })\n` +
    `const Link = (p: any) => React.createElement('a', { href: p.href }, p.children)\n` +
    source
      .replace(/^import Image from ["']next\/image["'];?$/m, '')
      .replace(/^import Link from ["']next\/link["'];?$/m, '')

  // Must live inside the project so `react` resolves from node_modules.
  const cacheRoot = path.join(process.cwd(), 'node_modules', '.cache')
  fs.mkdirSync(cacheRoot, { recursive: true })
  const dir = fs.mkdtempSync(path.join(cacheRoot, 'journal-'))
  const target = path.join(dir, file)
  fs.writeFileSync(target, patched)

  return (await import(pathToFileURL(target).href)).default
}

async function articleToHtml(slug: string) {
  const Component = await loadArticle(slug)

  const dom = new JSDOM(renderToStaticMarkup(createElement(Component)))
  const doc = dom.window.document
  const images: { src: string; alt: string }[] = []

  doc.querySelectorAll('img').forEach((img) => {
    const index = images.push({
      src: originalSrc(img.getAttribute('src') || ''),
      alt: img.getAttribute('alt') || '',
    }) - 1

    const marker = doc.createElement('p')
    marker.textContent = `${IMG_MARK}${index}@@`
    img.replaceWith(marker)
  })

  // Drop empty spacer paragraphs / <br> used for layout in the old components.
  doc.querySelectorAll('br').forEach((br) => br.remove())
  doc.querySelectorAll('p').forEach((p) => {
    if (!p.textContent?.trim()) p.remove()
  })

  return { html: doc.body.innerHTML, images }
}

function textOf(node: LexicalNode): string {
  if (typeof node.text === 'string') return node.text
  return (node.children ?? []).map(textOf).join('')
}

/** Walk the Lexical tree and swap image marker paragraphs for upload nodes. */
function replaceMarkers(
  nodes: LexicalNode[],
  toUpload: (index: number) => LexicalNode,
): LexicalNode[] {
  return nodes.map((node) => {
    if (node.type === 'paragraph') {
      const match = textOf(node).trim().match(/^@@IMG:(\d+)@@$/)
      if (match) return toUpload(Number(match[1]))
    }
    if (node.children) {
      return { ...node, children: replaceMarkers(node.children, toUpload) }
    }
    return node
  })
}

async function uploadMedia(
  payload: Payload,
  src: string,
  alt: string,
): Promise<number | string> {
  const filename = decodeURIComponent(src.split('?')[0].split('/').pop() || 'image')

  const existing = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
  })
  if (existing.docs[0]) return existing.docs[0].id

  const res = await fetch(src)
  if (!res.ok) throw new Error(`Could not download ${src} (${res.status})`)

  const data = Buffer.from(await res.arrayBuffer())
  const mimetype = res.headers.get('content-type')?.split(';')[0] || 'image/jpeg'
  const ext = mimetype.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg'
  const name = /\.[a-z0-9]+$/i.test(filename) ? filename : `${filename}.${ext}`

  const doc = await payload.create({
    collection: 'media',
    data: { alt: alt || filename },
    file: { data, mimetype, name, size: data.length },
  })
  return doc.id
}

/** "July 2026" -> 2026-07-01 */
function parseDate(value: string): string {
  const parsed = new Date(`1 ${value} UTC`)
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString()
}

async function main() {
  const resolvedConfig = await config
  const editorConfig = await editorConfigFactory.fromEditor({
    config: resolvedConfig,
    editor: journalEditor,
  })

  const payload = DRY_RUN ? null : await getPayload({ config })

  for (const article of journalArticles) {
    console.log(`\n• ${article.title}`)

    if (payload) {
      const existing = await payload.find({
        collection: 'journal',
        where: { slug: { equals: article.slug } },
        limit: 1,
        draft: false,
      })
      if (existing.docs[0]) {
        console.log('  already exists, skipping')
        continue
      }
    }

    const { html, images } = await articleToHtml(article.slug)
    const lexical = convertHTMLToLexical({ editorConfig, html, JSDOM })

    if (!payload) {
      const types = new Set<string>()
      const walk = (n: LexicalNode) => {
        types.add(n.type)
        n.children?.forEach(walk)
      }
      lexical.root.children.forEach(walk as any)
      console.log(`  ${images.length} images, node types: ${[...types].join(', ')}`)
      continue
    }

    const mediaIds = await Promise.all(
      images.map((img) => uploadMedia(payload, img.src, img.alt)),
    )

    const content = {
      ...lexical,
      root: {
        ...lexical.root,
        children: replaceMarkers(lexical.root.children as LexicalNode[], (i) => ({
          type: 'upload',
          version: 3,
          format: '',
          relationTo: 'media',
          value: mediaIds[i],
          fields: null,
        })),
      },
    }

    const heroImage = await uploadMedia(payload, article.heroImage, article.title)

    await payload.create({
      collection: 'journal',
      data: {
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt,
        category: article.category,
        readTimeMinutes: parseInt(article.readTime, 10) || 4,
        publishedDate: parseDate(article.date),
        heroImage: heroImage as number,
        content: content as any,
        cta: {
          heading: 'Ready to experience it for yourself?',
          text: 'Let our team design a journey around what you love most.',
          primaryButtonLabel: 'View Tours',
          primaryButtonLink: '/packages',
          secondaryButtonLabel: 'Plan Your Journey',
          secondaryButtonLink: '/contact',
        },
        status: PUBLISH ? 'published' : 'draft',
      },
    })

    console.log(`  imported as ${PUBLISH ? 'published' : 'draft'}`)
  }

  console.log('\nDone.\n')
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
