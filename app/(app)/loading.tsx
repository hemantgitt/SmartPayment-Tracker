import { DashboardSkeleton, MobileHomeSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <>
      <MobileHomeSkeleton />
      <div className="@container/main max-md:hidden">
        <DashboardSkeleton />
      </div>
    </>
  )
}
