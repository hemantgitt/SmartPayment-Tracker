"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CameraIcon, LogOutIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { logoutAction } from "@/app/actions/auth"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { updateProfileAction } from "@/app/actions/profile"
import { useUser } from "@/components/user-provider"
import { initialsOf } from "@/lib/utils"

const MAX_PHOTO = 2 * 1024 * 1024

/** Profile editor: name, phone and photo. Email is shown but can't be changed. */
export function ProfileDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const router = useRouter()
  const user = useUser()
  const [saving, setSaving] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [name, setName] = React.useState(user.name)
  const [phone, setPhone] = React.useState(user.phone)
  const [avatar, setAvatar] = React.useState(user.image)
  const [errors, setErrors] = React.useState<{
    name?: string
    phone?: string
    photo?: string
  }>({})

  // Start from the saved values each time the dialog opens (state reset while rendering, not in an effect).
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(user.name)
      setPhone(user.phone)
      setAvatar(user.image)
      setErrors({})
    }
  }

  function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/"))
      return setErrors((p) => ({ ...p, photo: "Choose an image file." }))
    if (file.size > MAX_PHOTO)
      return setErrors((p) => ({ ...p, photo: "Image must be under 2 MB." }))
    const reader = new FileReader()
    reader.onload = () => {
      // Shrink to a 256px square so the saved photo stays small.
      const img = new Image()
      img.onload = () => {
        const size = 256
        const canvas = document.createElement("canvas")
        canvas.width = canvas.height = size
        const side = Math.min(img.width, img.height)
        canvas
          .getContext("2d")
          ?.drawImage(
            img,
            (img.width - side) / 2,
            (img.height - side) / 2,
            side,
            side,
            0,
            0,
            size,
            size
          )
        setAvatar(canvas.toDataURL("image/jpeg", 0.85))
        setErrors((p) => ({ ...p, photo: undefined }))
      }
      img.onerror = () =>
        setErrors((p) => ({ ...p, photo: "Couldn't read that image." }))
      img.src = String(reader.result)
    }
    reader.onerror = () =>
      setErrors((p) => ({ ...p, photo: "Couldn't read that image." }))
    reader.readAsDataURL(file)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const next: typeof errors = {}
    if (!name.trim()) next.name = "Enter your name."
    if (!/^\d{10}$/.test(phone.trim()))
      next.phone = "Enter a 10-digit mobile number."
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    const res = await updateProfileAction({ name, phone, image: avatar })
    setSaving(false)
    if (!res.ok) return toast.error(res.error)
    router.refresh() // reload the user in the layout so the header updates
    onSaved()
    onOpenChange(false)
    toast.success("Profile updated")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Your profile</DialogTitle>
          <DialogDescription>
            Update your name, number and photo.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} noValidate className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <Avatar className="size-20">
              <AvatarImage src={avatar} alt={name} />
              <AvatarFallback className="bg-primary text-xl text-primary-foreground">
                {initialsOf(name) || "?"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <CameraIcon /> {avatar ? "Change photo" : "Upload photo"}
                </Button>
                {avatar && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setAvatar("")}
                  >
                    <Trash2Icon /> Remove
                  </Button>
                )}
              </div>
              {errors.photo && (
                <p className="text-sm text-destructive">{errors.photo}</p>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={pickPhoto}
              />
            </div>
          </div>

          <FieldGroup className="gap-4">
            <Field data-invalid={!!errors.name || undefined}>
              <FieldLabel htmlFor="p-name">Name</FieldLabel>
              <Input
                id="p-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                aria-invalid={!!errors.name}
              />
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            <Field data-invalid={!!errors.phone || undefined}>
              <FieldLabel htmlFor="p-phone">Mobile number</FieldLabel>
              <Input
                id="p-phone"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                autoComplete="tel"
                aria-invalid={!!errors.phone}
              />
              {errors.phone && <FieldError>{errors.phone}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="p-email">Email</FieldLabel>
              <Input id="p-email" value={user.email} disabled readOnly />
              <p className="text-xs text-muted-foreground">
                Email can&apos;t be changed.
              </p>
            </Field>
          </FieldGroup>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                onOpenChange(false)
                await logoutAction()
                toast.success("Logged out")
                router.push("/login")
                router.refresh()
              }}
            >
              <LogOutIcon /> Log out
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
