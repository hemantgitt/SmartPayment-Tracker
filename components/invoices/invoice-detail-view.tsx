"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  DownloadIcon,
  LinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { InvoiceDocument } from "@/components/invoices/invoice-document"
import { toDocumentProps } from "@/components/invoices/invoice-document-data"
import { InvoiceNotFound } from "@/components/invoices/invoice-not-found"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { StickyActions } from "@/components/sticky-actions"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatDate, formatINR } from "@/lib/format"
import { deleteInvoiceAction, setInvoiceStatusAction } from "@/app/actions/invoices"
import { useData } from "@/components/data-provider"
import { useMarkPaid } from "@/components/invoices/use-mark-paid"
import { todayISO } from "@/lib/today"

const NOT_FOUND = (
  <InvoiceNotFound
    title="Invoice not found"
    description="This invoice doesn't exist or was deleted. Check the number or go back to your invoices."
    action={{ href: "/dashboard/invoices", label: "Back to invoices" }}
  />
)

export function InvoiceDetailView({ id }: { id: string }) {
  const router = useRouter()
  const { getClient, getInvoice } = useData()
  const markPaidWithUndo = useMarkPaid()
  const [busy, startTransition] = React.useTransition()
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)

  const invoice = getInvoice(id)
  if (!invoice) return NOT_FOUND

  const client = getClient(invoice.clientId)
  const isDraft = invoice.status === "draft"
  const isPaid = invoice.status === "paid"
  const canMarkPaid = invoice.status === "sent" || invoice.status === "overdue"

  function send() {
    if (!invoice) return
    const inv = invoice
    startTransition(async () => {
      if (isDraft) {
        const res = await setInvoiceStatusAction(inv.id, "sent")
        if (!res.ok) return void toast.error(res.error)
      }
      toast.success(isDraft ? `${inv.id} sent` : `${inv.id} sent again`, {
        description: client ? `Emailed to ${client.email}` : undefined,
      })
    })
  }

  function markPaid() {
    if (invoice) markPaidWithUndo(invoice)
  }

  function copyLink() {
    if (!invoice) return
    const url = `${window.location.origin}/invoice/${invoice.publicId}`
    navigator.clipboard.writeText(url).then(
      () => toast.success("Client link copied", { description: url }),
      () => toast.error("Couldn't copy the link", { description: url })
    )
  }

  function confirmDelete() {
    if (!invoice) return
    const inv = invoice
    startTransition(async () => {
      const res = await deleteInvoiceAction(inv.id)
      if (!res.ok) {
        toast.error(res.error)
        setConfirmingDelete(false)
        return
      }
      toast.success(`${inv.id} deleted`)
      router.push("/dashboard/invoices")
    })
  }

  return (
    <>
      <div className="flex flex-col gap-3 max-md:hidden sm:flex-row sm:items-center sm:justify-between print:hidden">
        <Link
          href="/dashboard/invoices"
          className={buttonVariants({
            variant: "ghost",
            className: "self-start",
          })}
        >
          <ArrowLeftIcon />
          All invoices
        </Link>

        <div className="flex flex-wrap gap-2">
          {!isPaid && (
            <Button variant={isDraft ? "default" : "outline"} onClick={send}>
              <SendIcon />
              {isDraft ? "Send" : "Resend"}
            </Button>
          )}
          {canMarkPaid && (
            <Button onClick={markPaid}>
              <CheckCircle2Icon />
              Mark paid
            </Button>
          )}
          {!isPaid && (
            <Link
              href={`/dashboard/invoices/${invoice.id}/edit`}
              className={buttonVariants({ variant: "outline" })}
            >
              <PencilIcon />
              Edit
            </Link>
          )}
          {!isDraft && (
            <Button variant="outline" onClick={copyLink}>
              <LinkIcon />
              Copy client link
            </Button>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            <DownloadIcon />
            Download PDF
          </Button>
          <Button
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2Icon />
            Delete
          </Button>
        </div>
      </div>

      <StatusBanner status={invoice.status} dueDate={invoice.dueDate} />

      <div className="mx-auto w-full max-w-3xl max-md:pb-20">
        <InvoiceDocument {...toDocumentProps(invoice, client)} />
      </div>

      {/* Phones: one clear primary action plus a menu, pinned above the nav. */}
      <StickyActions className="flex items-center gap-2 md:hidden">
        {!isPaid && (
          <Button className="flex-1" onClick={canMarkPaid ? markPaid : send}>
            {canMarkPaid ? <CheckCircle2Icon /> : <SendIcon />}
            {canMarkPaid ? "Mark as paid" : "Send invoice"}
          </Button>
        )}
        <Button
          variant="outline"
          className={isPaid ? "flex-1" : ""}
          onClick={() => window.print()}
        >
          <DownloadIcon />
          {isPaid ? (
            "Download PDF"
          ) : (
            <span className="sr-only">Download PDF</span>
          )}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="icon" />}
          >
            <MoreHorizontalIcon />
            <span className="sr-only">More actions</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-48">
            {!isPaid && !isDraft && (
              <DropdownMenuItem onClick={send}>
                <SendIcon />
                Resend
              </DropdownMenuItem>
            )}
            {!isPaid && (
              <DropdownMenuItem
                render={
                  <Link href={`/dashboard/invoices/${invoice.id}/edit`} />
                }
              >
                <PencilIcon />
                Edit
              </DropdownMenuItem>
            )}
            {!isDraft && (
              <DropdownMenuItem onClick={copyLink}>
                <LinkIcon />
                Copy client link
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </StickyActions>

      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {invoice.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the {formatINR(invoice.amount)} invoice
              for {client?.name ?? "this client"}
              {!isDraft && " and its client link will stop working"}. This
              can&apos;t be undone.
              {isPaid && " It is already marked as paid."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete} disabled={busy}>
              Delete invoice
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

const dayDiff = (fromISO: string, toISO: string) =>
  Math.round(
    (new Date(toISO + "T00:00:00").getTime() -
      new Date(fromISO + "T00:00:00").getTime()) /
      86400000
  )

/** "Payment pending · Due in 15 days" style status strip (phones). */
function StatusBanner({
  status,
  dueDate,
}: {
  status: string
  dueDate: string
}) {
  const days = dayDiff(todayISO(), dueDate)
  const plural = (n: number) => `${n} ${n === 1 ? "day" : "days"}`
  const tone = {
    draft: {
      c: "bg-muted text-foreground",
      title: "Draft",
      sub: "Not sent to the client yet",
    },
    paid: {
      c: "bg-success/10 text-success",
      title: "Paid",
      sub: "Payment received",
    },
    overdue: {
      c: "bg-destructive/10 text-destructive",
      title: "Payment overdue",
      sub: `${plural(Math.max(1, -days))} late · was due ${formatDate(dueDate)}`,
    },
    sent: {
      c: "bg-warning/10 text-warning",
      title: "Payment pending",
      sub:
        days >= 0
          ? `Due in ${plural(days)} · ${formatDate(dueDate)}`
          : `Due ${formatDate(dueDate)}`,
    },
  }[status] ?? { c: "bg-muted", title: status, sub: "" }

  return (
    <div
      className={`flex flex-col gap-0.5 rounded-2xl px-4 py-3 md:hidden print:hidden ${tone.c}`}
    >
      <p className="font-semibold">{tone.title}</p>
      <p className="text-sm opacity-80">{tone.sub}</p>
    </div>
  )
}
