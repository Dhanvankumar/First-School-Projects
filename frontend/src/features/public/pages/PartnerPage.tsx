import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Send } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '@/services/http/apiError'
import { PageIntro } from '../components/PageIntro'
import { publicApi } from '../api/publicApi'

const mobile = /^(\+91[-\s]?)?[6-9]\d{9}$/
const schema = z.object({
  schoolName: z.string().trim().min(3, 'School name is required').max(120),
  principalName: z.string().trim().min(2, 'Principal name is required').max(80),
  phone: z.string().trim().regex(mobile, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address').max(254),
  city: z.string().trim().min(2, 'City is required').max(60),
  district: z.string().trim().min(2, 'District is required').max(60),
  state: z.string().trim().min(2, 'State is required').max(60),
  studentCount: z.coerce.number({ message: 'Enter the number of students' }).int().min(1, 'Enter the number of students').max(100000),
  infrastructure: z.string().trim().max(500).optional(),
  message: z.string().trim().max(1000).optional(),
})
type FormValues = z.input<typeof schema>

export function PartnerPage() {
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      await publicApi.submitEnquiry(schema.parse(values))
      setSent(true)
      reset()
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          setError(field as keyof FormValues, { message: messages[0] })
        }
      } else {
        setFormError(error instanceof Error ? error.message : 'Something went wrong.')
      }
    }
  }

  const field = (name: keyof FormValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <>
      <label htmlFor={`p-${name}`}>{label}</label>
      <input id={`p-${name}`} aria-invalid={!!errors[name]} {...props} {...register(name)} />
      {errors[name] && <small role="alert" style={{ color: '#b3261e' }}>{errors[name]?.message as string}</small>}
    </>
  )

  return (
    <section className="public-section public-page public-contact">
      <div className="public-contact-copy">
        <PageIntro eyebrow="Partner with us" title="Bring your school" accent="into the network." />
        <p>
          Share a few details about your school. The institution team reviews every enquiry and gets in touch if your
          school can join. Approval is manual; sending this form does not create an account.
        </p>
      </div>
      <form className="public-contact-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="public-form-heading">
          <span className="public-form-icon"><Send size={19} aria-hidden /></span>
          <div><h3>Partnership enquiry</h3><p>All fields marked are required.</p></div>
        </div>
        {field('schoolName', 'School name')}
        {field('principalName', 'Principal name')}
        {field('phone', 'Mobile number', { type: 'tel', autoComplete: 'tel' })}
        {field('email', 'Email address', { type: 'email', autoComplete: 'email' })}
        {field('city', 'City')}
        {field('district', 'District')}
        {field('state', 'State')}
        {field('studentCount', 'Number of students', { type: 'number', min: 1 })}
        <label htmlFor="p-infrastructure">Existing infrastructure (optional)</label>
        <textarea id="p-infrastructure" rows={2} placeholder="Classrooms, computer lab, internet…" {...register('infrastructure')} />
        <label htmlFor="p-message">Message (optional)</label>
        <textarea id="p-message" rows={3} {...register('message')} />
        <button type="submit" disabled={isSubmitting} className="public-button public-button-primary">
          {isSubmitting ? 'Sending…' : 'Send enquiry'}
        </button>
        {formError && <p role="alert" className="public-form-notice">{formError}</p>}
        {sent && (
          <p role="status" className="public-form-notice">
            <CheckCircle2 size={17} aria-hidden /> Thank you. Your enquiry has been received and will be reviewed.
          </p>
        )}
      </form>
    </section>
  )
}
