import { InvoicesMobileSkeleton, ListSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <>
      <InvoicesMobileSkeleton />
      <div className="max-md:hidden">
        <ListSkeleton title="Invoices" />
      </div>
    </>
  )
}
