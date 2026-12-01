import { z } from 'zod'

export const createSchoolClassSchema = z.object({
  name: z.string().trim().min(2, 'Enter a class name').max(60, 'Class name must be 60 characters or fewer'),
  section: z
    .string()
    .trim()
    .min(1, 'Enter a section')
    .max(20, 'Section must be 20 characters or fewer')
    .transform((value) => value.toUpperCase()),
})

export type CreateSchoolClassFormInput = z.input<typeof createSchoolClassSchema>
