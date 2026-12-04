import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Textarea } from '@/components/ui/input'
import { useUpdateSchoolStatus } from '../hooks/useSchools'
import { suspendSchema } from '../schemas/schoolSchema'

export interface StatusChangeTarget {
  ids: string[]
  status: 'ACTIVE' | 'SUSPENDED'
  /** shown in the title when a single school is targeted */
  name?: string
}

/** Confirmation for activate/suspend. Suspending requires a reason for the audit log. */
export function StatusChangeDialog({
  target,
  onClose,
}: {
  target: StatusChangeTarget | null
  onClose: (done: boolean) => void
}) {
  const mutation = useUpdateSchoolStatus()
  const form = useForm<z.infer<typeof suspendSchema>>({
    resolver: zodResolver(suspendSchema),
    defaultValues: { reason: '' },
  })

  const suspending = target?.status === 'SUSPENDED'
  const subject = target?.name ?? `${target?.ids.length ?? 0} schools`

  const submit = (reason?: string) => {
    if (!target) return
    mutation.mutate(
      { ids: target.ids, status: target.status, reason },
      {
        onSuccess: () => {
          form.reset()
          onClose(true)
        },
      },
    )
  }

  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          form.reset()
          onClose(false)
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>{suspending ? `Suspend ${subject}?` : `Activate ${subject}?`}</AlertDialogTitle>
        <AlertDialogDescription>
          {suspending
            ? 'Admins, teachers and students of a suspended school cannot sign in until it is activated again.'
            : 'All accounts in the school will be able to sign in again.'}
        </AlertDialogDescription>

        <form
          noValidate
          className="grid gap-4"
          onSubmit={
            suspending ? form.handleSubmit(({ reason }) => submit(reason)) : (e) => (e.preventDefault(), submit())
          }
        >
          {suspending && (
            <Field label="Reason" required error={form.formState.errors.reason?.message} hint="Recorded in the audit log.">
              <Textarea rows={3} {...form.register('reason')} />
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <Button type="submit" variant={suspending ? 'destructive' : 'default'} loading={mutation.isPending}>
              {suspending ? 'Suspend' : 'Activate'}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
