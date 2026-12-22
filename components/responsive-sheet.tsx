"use client"

import * as React from "react"

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

const MobileContext = React.createContext(false)

/** A bottom drawer below the md breakpoint, the usual side sheet above it. */
function ResponsiveSheet({
  open,
  onOpenChange,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}) {
  const isMobile = useIsMobile()

  return (
    <MobileContext.Provider value={isMobile}>
      {isMobile ? (
        <Drawer
          open={open}
          onOpenChange={onOpenChange}
          showSwipeHandle
          swipeDirection="down"
        >
          <DrawerContent>{children}</DrawerContent>
        </Drawer>
      ) : (
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent className="w-full overflow-y-auto sm:max-w-md">
            {children}
          </SheetContent>
        </Sheet>
      )}
    </MobileContext.Provider>
  )
}

const useMobile = () => React.useContext(MobileContext)

function ResponsiveSheetHeader(props: React.ComponentProps<"div">) {
  return useMobile() ? (
    <DrawerHeader {...props} />
  ) : (
    <SheetHeader {...props} />
  )
}

function ResponsiveSheetTitle(props: React.ComponentProps<typeof SheetTitle>) {
  return useMobile() ? (
    <DrawerTitle {...(props as React.ComponentProps<typeof DrawerTitle>)} />
  ) : (
    <SheetTitle {...props} />
  )
}

function ResponsiveSheetDescription(
  props: React.ComponentProps<typeof SheetDescription>
) {
  return useMobile() ? (
    <DrawerDescription
      {...(props as React.ComponentProps<typeof DrawerDescription>)}
    />
  ) : (
    <SheetDescription {...props} />
  )
}

/** Pinned to the bottom of the drawer, clear of the home indicator. */
function ResponsiveSheetFooter(props: React.ComponentProps<"div">) {
  return useMobile() ? (
    <DrawerFooter
      {...props}
      className={cn(
        "border-t pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
        props.className
      )}
    />
  ) : (
    <SheetFooter {...props} />
  )
}

export {
  ResponsiveSheet,
  ResponsiveSheetHeader,
  ResponsiveSheetTitle,
  ResponsiveSheetDescription,
  ResponsiveSheetFooter,
}
