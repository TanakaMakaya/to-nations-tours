import type { CollectionConfig } from 'payload'
import {
  EXPERIMENTAL_TableFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

/** Shared with scripts/migrate-journal.ts so imported content matches the editor. */
export const journalEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures,
    EXPERIMENTAL_TableFeature(),
  ],
})

export const Journal: CollectionConfig = {
  slug: 'journal',

  labels: {
    singular: 'Journal Article',
    plural: 'Journal Articles',
  },

  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'publishedDate', 'status'],
    description:
      'Travel guides and stories shown in the Travel Journal. Only published articles appear on the website.',
  },

  access: {
    read: ({ req }) => {
      if (req.user) return true

      return {
        status: {
          equals: 'published',
        },
      }
    },
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },

  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description:
          'Used in the article web address, e.g. "hidden-gems-of-zimbabwe". Lowercase letters, numbers and dashes only.',
      },
      validate: (value: string | null | undefined) =>
        !value || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
          ? true
          : 'Use lowercase letters, numbers and single dashes only (no spaces).',
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      admin: {
        description: 'One or two sentences shown on article cards.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'category',
          type: 'text',
          required: true,
          admin: {
            description: 'e.g. Travel Guide, Safari Tips, Botswana.',
            width: '50%',
          },
        },
        {
          name: 'readTimeMinutes',
          type: 'number',
          required: true,
          min: 1,
          defaultValue: 4,
          admin: {
            description: 'Shown as "4 min read".',
            width: '25%',
          },
        },
        {
          name: 'publishedDate',
          type: 'date',
          required: true,
          defaultValue: () => new Date().toISOString(),
          admin: {
            date: { pickerAppearance: 'dayOnly' },
            description: 'Newest articles are shown first.',
            width: '25%',
          },
        },
      ],
    },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
      editor: journalEditor,
      admin: {
        description:
          'Use Heading 2 for section titles. Type "/" to insert images, lists, quotes and tables.',
      },
    },
    {
      name: 'cta',
      label: 'Call-to-action box (bottom of article)',
      type: 'group',
      admin: {
        description:
          'Optional dark box shown at the end of the article. Leave the heading empty to hide it.',
      },
      fields: [
        { name: 'heading', type: 'text' },
        { name: 'text', type: 'textarea' },
        {
          type: 'row',
          fields: [
            { name: 'primaryButtonLabel', type: 'text', defaultValue: 'View Tours' },
            { name: 'primaryButtonLink', type: 'text', defaultValue: '/packages' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'secondaryButtonLabel', type: 'text', defaultValue: 'Plan Your Journey' },
            { name: 'secondaryButtonLink', type: 'text', defaultValue: '/contact' },
          ],
        },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
