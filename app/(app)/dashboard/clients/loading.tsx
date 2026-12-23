import { ClientsMobileSkeleton, ListSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <>
      <ClientsMobileSkeleton />
      <div className="max-md:hidden">
        <ListSkeleton title="Clients" rows={6} />
      </div>
    </>
  )
}
