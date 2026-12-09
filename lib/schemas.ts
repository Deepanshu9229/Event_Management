import { z } from 'zod';

export const imageUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (val === '') return true;
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    return Boolean(cloudName) && val.startsWith(`https://res.cloudinary.com/${cloudName}/`);
  }, 'Invalid image URL');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[0-9+\-\s()]{7,20}$/, 'Enter a valid phone number');

const boolField = z.preprocess((val) => val === true || val === 'true' || val === 'on', z.boolean());

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Organization name is required').max(120, 'Name is too long'),
  email: emailSchema,
  phone: phoneSchema,
  password: z.string().min(8, 'Password must be at least 8 characters'),
  logoUrl: imageUrlSchema.default(''),
  description: z.string().trim().max(1000, 'Description is too long').default(''),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Invalid email or password'),
});

export const EVENT_CATEGORIES = [
  'Conference',
  'Workshop',
  'Meetup',
  'Concert',
  'Comedy',
  'Sports',
  'Other',
] as const;

export const eventSchema = z
  .object({
    name: z.string().trim().min(1, 'Event name is required').max(150, 'Event name is too long'),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug must use lowercase letters, numbers, and hyphens only'),
    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .max(5000, 'Description is too long'),
    category: z.enum(EVENT_CATEGORIES, { message: 'Choose a valid category' }),
    isOnline: boolField,
    location: z
      .string()
      .trim()
      .min(1, 'Location or meeting link is required')
      .max(300, 'Location is too long'),
    startsAt: z.coerce.date({ message: 'Valid start date and time is required' }),
    endsAt: z.coerce.date({ message: 'Valid end date and time is required' }),
    contactEmail: emailSchema,
    contactPhone: phoneSchema,
    bannerUrl: imageUrlSchema.default(''),
    logoUrl: imageUrlSchema.default(''),
  })
  .refine((d) => d.endsAt > d.startsAt, {
    message: 'End date and time must be after start date and time',
    path: ['endsAt'],
  });

const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'Invalid hex color');

export const pageSchema = z.object({
  template: z.enum(['classic', 'modern']),
  primaryColor: hexColor,
  backgroundColor: hexColor,
  font: z.enum(['sans', 'serif']),
  heading: z.string().trim().min(1, 'Heading is required'),
  subheading: z.string().trim(),
  highlights: z.array(z.string().trim()),
  sections: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum(['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact']),
      title: z.string().trim().min(1, 'Section title is required'),
      text: z.string().trim(),
      items: z.array(
        z.object({
          title: z.string().trim(),
          subtitle: z.string().trim(),
          text: z.string().trim(),
          imageUrl: imageUrlSchema,
        }),
      ),
    }),
  ),
});

export type PageData = z.infer<typeof pageSchema>;

export const FORM_FIELD_TYPES = [
  'text',
  'textarea',
  'email',
  'phone',
  'number',
  'select',
  'radio',
  'checkbox',
  'date',
] as const;

const CHOICE_TYPES = new Set<string>(['select', 'radio', 'checkbox']);

export const formFieldSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().trim().min(1, 'Field label is required').max(120, 'Label is too long'),
    type: z.enum(FORM_FIELD_TYPES),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1, 'Options cannot be empty')),
  })
  .refine((f) => !CHOICE_TYPES.has(f.type) || f.options.length > 0, {
    message: 'Select, radio, and checkbox fields must have at least one option',
    path: ['options'],
  });

export const formSchema = z
  .array(formFieldSchema)
  .refine(
    (fields) => new Set(fields.map((f) => f.label.toLowerCase())).size === fields.length,
    'Field labels must be unique',
  );

export type FormField = z.infer<typeof formFieldSchema>;

export const eventStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'CANCELLED']);

export const registrationSchema = z.object({
  ticketCategoryId: z.string().trim().min(1, 'Please select a ticket category'),
  fullName: z.string().trim().min(1, 'Full name is required').max(120, 'Full name is too long'),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  answers: z
    .record(z.string(), z.union([z.string(), z.array(z.string())]))
    .default({}),
});

export const ticketsSchema = z
  .object({
    capacity: z.coerce
      .number()
      .int('Event capacity must be a whole number')
      .min(1, 'Event capacity must be at least 1'),
    registrationStartsAt: z.coerce.date({ message: 'Valid registration start time is required' }),
    registrationEndsAt: z.coerce.date({ message: 'Valid registration end time is required' }),
    categories: z.array(
      z.object({
        id: z.string().optional(),
        name: z
          .string()
          .trim()
          .min(1, 'Ticket category name is required')
          .max(80, 'Ticket category name is too long'),
        quantity: z.coerce
          .number()
          .int('Ticket quantity must be a whole number')
          .min(1, 'Ticket quantity must be at least 1'),
      }),
    ),
  })
  .refine((d) => d.registrationEndsAt > d.registrationStartsAt, {
    message: 'Registration end time must be after start time',
    path: ['registrationEndsAt'],
  })
  .refine(
    (d) =>
      new Set(d.categories.map((c) => c.name.toLowerCase())).size === d.categories.length,
    {
      message: 'Ticket category names must be unique',
      path: ['categories'],
    },
  );

export function defaultPage(event: { name: string; description: string }): PageData {
  return {
    template: 'classic',
    primaryColor: '#4f46e5',
    backgroundColor: '#ffffff',
    font: 'sans',
    heading: event.name,
    subheading: '',
    highlights: [],
    sections: [
      {
        id: 'about',
        type: 'about',
        title: 'About the Event',
        text: event.description,
        items: [],
      },
      {
        id: 'venue',
        type: 'venue',
        title: 'Venue Details',
        text: '',
        items: [],
      },
      {
        id: 'contact',
        type: 'contact',
        title: 'Contact Information',
        text: '',
        items: [],
      },
    ],
  };
}
