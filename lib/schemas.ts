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

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Organization name is required').max(120, 'Name is too long'),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, 'Enter a valid phone number'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  logoUrl: imageUrlSchema.default(''),
  description: z.string().trim().max(1000, 'Description is too long').default(''),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Invalid email or password'),
});
