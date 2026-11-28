import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Check } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError } from '@/services/http/apiError'
import { cn } from '@/utils/cn'
import { useCreateSchool } from '../hooks/useSchools'
import { BOARDS, CREATE_SCHOOL_STEPS, createSchoolSchema, type CreateSchoolInput } from '../schemas/schoolSchema'

const EMPTY: CreateSchoolInput = {
  name: '',
  code: '',
  board: 'CBSE',
  city: '',
  district: '',
  state: 'Bihar',
  phone: '',
  email: '',
  adminName: '',
  adminEmail: '',
  adminPhone: '',
}

/** Three-step registration: school details → admin account → review & submit. */
export function CreateSchoolDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [step, setStep] = useState(0)
  const create = useCreateSchool()
  const form = useForm<CreateSchoolInput>({
    resolver: zodResolver(createSchoolSchema),
    defaultValues: EMPTY,
    mode: 'onTouched',
  })
  const { errors } = form.formState

  const close = () => {
    onOpenChange(false)
    setStep(0)
    form.reset(EMPTY)
    create.reset()
  }

  const next = async () => {
    const valid = await form.trigger(CREATE_SCHOOL_STEPS[step]?.fields ?? [], { shouldFocus: true })
    if (valid) setStep((s) => s + 1)
  }

  const submit = form.handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: close,
      onError: (error) => {
        // Map Spring validation errors back onto fields, then jump to their step.
        if (error instanceof ApiError) {
          const fields = Object.entries(error.fieldErrors)
          fields.forEach(([field, messages]) =>
            form.setError(field as keyof CreateSchoolInput, { message: messages[0] }),
          )
          const firstStep = CREATE_SCHOOL_STEPS.findIndex((s) =>
            s.fields.some((f) => fields.some(([name]) => name === f)),
          )
          if (firstStep >= 0) setStep(firstStep)
        }
      },
    }),
  )

  const values = form.watch()
  const isLast = step === CREATE_SCHOOL_STEPS.length - 1

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Register a school</DialogTitle>
          <DialogDescription>Add a mini school to the network and create its admin account.</DialogDescription>
        </DialogHeader>

        <ol className="flex items-center gap-2" aria-label="Progress">
          {CREATE_SCHOOL_STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-1 items-center gap-2" aria-current={i === step ? 'step' : undefined}>
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                  i < step && 'border-primary bg-primary text-primary-foreground',
                  i === step && 'border-gold bg-gold-soft text-gold-foreground dark:text-gold',
                )}
              >
                {i < step ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn('hidden text-sm sm:inline', i === step ? 'font-medium' : 'text-muted-foreground')}>
                {s.title}
              </span>
              {i < CREATE_SCHOOL_STEPS.length - 1 && <span className="h-px flex-1 bg-border" aria-hidden />}
            </li>
          ))}
        </ol>

        <form id="create-school" noValidate onSubmit={(e) => (isLast ? submit(e) : (e.preventDefault(), next()))}>
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="School name" required error={errors.name?.message} className="sm:col-span-2">
                <Input placeholder="Ganga Ghaat Mini School, Hajipur" {...form.register('name')} />
              </Field>
              <Field label="School code" required error={errors.code?.message} hint="Unique short code, e.g. GGH-HJP">
                <Input className="uppercase" {...form.register('code')} />
              </Field>
              <Field label="Board" required error={errors.board?.message}>
                <Controller
                  control={form.control}
                  name="board"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger onBlur={field.onBlur}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BOARDS.map((b) => (
                          <SelectItem key={b} value={b}>
                            {b}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field label="City / town" required error={errors.city?.message}>
                <Input {...form.register('city')} />
              </Field>
              <Field label="District" required error={errors.district?.message}>
                <Input {...form.register('district')} />
              </Field>
              <Field label="State" required error={errors.state?.message}>
                <Input {...form.register('state')} />
              </Field>
              <Field label="School phone" required error={errors.phone?.message}>
                <Input type="tel" inputMode="tel" {...form.register('phone')} />
              </Field>
              <Field label="School email" required error={errors.email?.message} className="sm:col-span-2">
                <Input type="email" {...form.register('email')} />
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Admin full name" required error={errors.adminName?.message} className="sm:col-span-2">
                <Input autoComplete="off" {...form.register('adminName')} />
              </Field>
              <Field label="Admin email" required error={errors.adminEmail?.message} hint="Used to sign in; an invite is emailed.">
                <Input type="email" autoComplete="off" {...form.register('adminEmail')} />
              </Field>
              <Field label="Admin mobile" required error={errors.adminPhone?.message}>
                <Input type="tel" inputMode="tel" {...form.register('adminPhone')} />
              </Field>
            </div>
          )}

          {step === 2 && (
            <dl className="grid gap-x-6 gap-y-3 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-2">
              {(
                [
                  ['School', values.name],
                  ['Code', values.code.toUpperCase()],
                  ['Board', values.board],
                  ['Location', [values.city, values.district, values.state].filter(Boolean).join(', ')],
                  ['Phone', values.phone],
                  ['Email', values.email],
                  ['Admin', values.adminName],
                  ['Admin email', values.adminEmail],
                  ['Admin mobile', values.adminPhone],
                ] as const
              ).map(([term, detail]) => (
                <div key={term} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{term}</dt>
                  <dd className="truncate font-medium">{detail}</dd>
                </div>
              ))}
            </dl>
          )}
        </form>

        {create.error && Object.keys((create.error as ApiError).fieldErrors ?? {}).length === 0 && (
          <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="size-4" /> {create.error.message}
          </p>
        )}

        <DialogFooter>
          {step > 0 && (
            <Button variant="ghost" className="sm:mr-auto" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="create-school" loading={create.isPending}>
            {isLast ? 'Register school' : 'Continue'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
