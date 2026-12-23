"use client"

import * as React from "react"
import dynamic from "next/dynamic"

// These two only matter once opened, so their code (command palette, profile form, image resizing)
// is fetched on first open instead of with every page. They stay mounted afterwards so closing animates.
const SearchPalette = dynamic(() =>
  import("@/components/search-palette").then((m) => m.SearchPalette)
)
const ProfileDialog = dynamic(() =>
  import("@/components/profile-dialog").then((m) => m.ProfileDialog)
)

/** True from the first time `open` is true onwards. */
function useEverOpened(open: boolean) {
  const [ever, setEver] = React.useState(open)
  if (open && !ever) setEver(true)
  return ever
}

export function LazySearchPalette(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return useEverOpened(props.open) ? <SearchPalette {...props} /> : null
}

export function LazyProfileDialog(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  return useEverOpened(props.open) ? <ProfileDialog {...props} /> : null
}
