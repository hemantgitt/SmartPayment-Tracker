"use client"

import { useRouter } from "next/navigation"
import { FileTextIcon, Settings2Icon, UsersIcon } from "lucide-react"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { useData } from "@/components/data-provider"
import { navLinks } from "@/components/nav-links"

export function SearchPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const router = useRouter()
  const { clients, invoices, getClientName } = useData()
  const go = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Jump to a page, client or invoice"
    >
      <Command>
        <CommandInput placeholder="Search pages, clients, invoices…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {[
              ...navLinks,
              {
                title: "Settings",
                href: "/dashboard/settings",
                icon: Settings2Icon,
              },
            ].map((l) => (
              <CommandItem
                key={l.href}
                value={`page ${l.title}`}
                onSelect={() => go(l.href)}
              >
                <l.icon /> {l.title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Clients">
            {clients.map((c) => (
              <CommandItem
                key={c.id}
                value={`client ${c.name} ${c.email}`}
                onSelect={() => go("/dashboard/clients")}
              >
                <UsersIcon /> {c.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Invoices">
            {invoices.map((inv) => (
              <CommandItem
                key={inv.id}
                value={`invoice ${inv.id} ${getClientName(inv.clientId)}`}
                onSelect={() => go(`/dashboard/invoices/${inv.id}`)}
              >
                <FileTextIcon />
                <span>{inv.id}</span>
                <span className="text-muted-foreground">
                  {getClientName(inv.clientId)}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}

