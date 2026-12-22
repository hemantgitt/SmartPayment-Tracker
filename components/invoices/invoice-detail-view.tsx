"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  DownloadIcon,
  LinkIcon,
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
import { Button, buttonVariants } from "@/components/ui/button"
import { formatINR } from "@/lib/format"
import { deleteInvoice, getClient, getInvoice, updateInvoice } from "@/lib/mock-data"

const NOT_FOUND = (
  <InvoiceNotFound
    title="Invoice not found"
    description="This invoice doesn't exist or was deleted. Check the number or go back to your invoices."
    action={{ href: "/dashboard/invoices", label: "Back to invoices" }}
  />
)

export function InvoiceDetailView({ id }: { id: string }) {
  const router = useRouter()
  // The mock data is mutated in place, so re-render after each change.
  const [, refresh] = React.useReducer((n: number) => n + 1, 0)
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)

  const invoice = getInvoice(id)
  if (!invoice) return NOT_FOUND

  const client = getClient(invoice.clientId)
  const isDraft = invoice.status === "draft"
  const isPaid = invoice.status === "paid"
  const canMarkPaid = invoice.status === "sent" || invoice.status === "overdue"

  function send() {
    if (!invoice) return
    if (isDraft) updateInvoice(invoice.id, { status: "sent" })
    toast.success(isDraft ? `${invoice.id} sent` : `${invoice.id} sent again`, {
      description: client ? `Emailed to ${client.email}` : undefined,
    })
    refresh()
  }

  function markPaid() {
    if (!invoice) return
    updateInvoice(invoice.id, { status: "paid" })
    toast.success(`${invoice.id} marked as paid`, { description: formatINR(invoice.amount) })
    refresh()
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
    deleteInvoice(invoice.id)
    toast.success(`${invoice.id} deleted`)
    router.push("/dashboard/invoices")
  }

  return (
    <>
      <div className="flex flex-col gap-3 print:hidden sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/dashboard/invoices"
          className={buttonVariants({ variant: "ghost", className: "self-start" })}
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
          <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setConfirmingDelete(true)}>
            <Trash2Icon />
            Delete
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl">
        <InvoiceDocument {...toDocumentProps(invoice)} />
      </div>

      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {invoice.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the {formatINR(invoice.amount)} invoice for{" "}
              {client?.name ?? "this client"}
              {!isDraft && " and its client link will stop working"}. This can&apos;t be undone.
              {isPaid && " It is already marked as paid."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete invoice
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
