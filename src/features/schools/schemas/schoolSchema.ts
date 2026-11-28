import { z } from 'zod'

const indianPhone = z
  .string()
  .trim()
  .regex(/^(\+91[-\s]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')

export const BOARDS = ['CBSE', 'ICSE', 'BSEB', 'State Board', 'Other'] as const

export const schoolDetailsSchema = z.object({
  name: z.string().trim().min(3, 'School name is required').max(120),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,12}$/, 'Use 3–12 letters, numbers or dashes'),
  board: z.enum(BOARDS, { error: 'Select a board' }),
  city: z.string().trim().min(2, 'City is required').max(60),
  district: z.string().trim().min(2, 'District is required').max(60),
  state: z.string().trim().min(2, 'State is required').max(60),
  phone: indianPhone,
  email: z.email('Enter a valid email'),
})

export const schoolAdminSchema = z.object({
  adminName: z.string().trim().min(3, 'Admin name is required').max(80),
  adminEmail: z.email('Enter a valid email'),
  adminPhone: indianPhone,
})

export const createSchoolSchema = schoolDetailsSchema.extend(schoolAdminSchema.shape)

export type CreateSchoolInput = z.infer<typeof createSchoolSchema>

/** Field names per wizard step, so each step validates only its own fields. */
export const CREATE_SCHOOL_STEPS = [
  { title: 'School details', fields: Object.keys(schoolDetailsSchema.shape) as (keyof CreateSchoolInput)[] },
  { title: 'School admin', fields: Object.keys(schoolAdminSchema.shape) as (keyof CreateSchoolInput)[] },
  { title: 'Review', fields: [] as (keyof CreateSchoolInput)[] },
] as const

export const suspendSchema = z.object({
  reason: z.string().trim().min(10, 'Give a reason of at least 10 characters').max(500),
})
