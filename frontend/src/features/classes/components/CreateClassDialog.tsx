import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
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
import { ApiError } from '@/services/http/apiError'
import { useCreateSchoolClass } from '../hooks/useClasses'
import { createSchoolClassSchema, type CreateSchoolClassFormInput } from '../schemas/classSchema'

const EMPTY: CreateSchoolClassFormInput = { name: '', section: 'A' }

export function CreateClassDialog({
  schoolId,
  schoolName,
  open,
  onOpenChange,
}: {
  schoolId: string
  schoolName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const create = useCreateSchoolClass(schoolId)
  const form = useForm<CreateSchoolClassFormInput>({
    resolver: zodResolver(createSchoolClassSchema),
    defaultValues: EMPTY,
    mode: 'onTouched',
  })
  const { errors } = form.formState

  const close = () => {
    onOpenChange(false)
    form.reset(EMPTY)
    create.reset()
  }

  const submit = form.handleSubmit((values) =>
    create.mutate(createSchoolClassSchema.parse(values), {
      onSuccess: close,
      onError: (error) => {
        if (error instanceof ApiError) {
          for (const [field, messages] of Object.entries(error.fieldErrors)) {
            if (field === 'name' || field === 'section') {
              form.setError(field, { message: messages[0] })
            }
          }
        }
      },
    }),
  )

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a class</DialogTitle>
          <DialogDescription>Add a class and section for {schoolName}.</DialogDescription>
        </DialogHeader>

        <form id="create-class" noValidate onSubmit={submit} className="grid gap-4">
          <Field label="Class name" required error={errors.name?.message}>
            <Input placeholder="Class 6" autoFocus {...form.register('name')} />
          </Field>
          <Field label="Section" required error={errors.section?.message} hint="For example, A or B.">
            <Input placeholder="A" maxLength={20} className="uppercase" {...form.register('section')} />
          </Field>
        </form>

        {create.error && Object.keys((create.error as ApiError).fieldErrors ?? {}).length === 0 && (
          <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="size-4" /> {create.error.message}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close}>Cancel</Button>
          <Button type="submit" form="create-class" loading={create.isPending}>Add class</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
