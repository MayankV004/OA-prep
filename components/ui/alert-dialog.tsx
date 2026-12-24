"use client"

import * as React from "react"
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

/**
 * Base UI nests Portal > Backdrop + Viewport > Popup. There is no Positioner
 * on AlertDialog — the Viewport handles scroll containment.
 */

function AlertDialog(
  props: React.ComponentProps<typeof AlertDialogPrimitive.Root>
) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return (
    <AlertDialogPrimitive.Trigger
      data-slot="alert-dialog-trigger"
      className={cn("outline-none", className)}
      {...props}
    />
  )
}

function AlertDialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Popup>) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop
        className={cn(
          "fixed inset-0 z-50 bg-black/65 backdrop-blur-xs",
          "transition-opacity duration-150 ease-out-quart",
          "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
        )}
      />
      <AlertDialogPrimitive.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
        <AlertDialogPrimitive.Popup
          data-slot="alert-dialog-content"
          className={cn(
            "w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-e4 outline-none",
            "transition-[transform,opacity] duration-150 ease-out-quart",
            "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
            "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            className
          )}
          {...props}
        >
          {children}
        </AlertDialogPrimitive.Popup>
      </AlertDialogPrimitive.Viewport>
    </AlertDialogPrimitive.Portal>
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "font-display text-base font-bold tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("mt-1.5 text-xs leading-relaxed text-muted-foreground", className)}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "-mx-6 -mb-6 mt-6 flex flex-col-reverse gap-2 rounded-b-xl border-t border-border bg-surface-sunken/30 px-6 py-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogCancel({
  className,
  children = "Cancel",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Close>) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      className={cn(
        "w-full sm:w-auto h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </AlertDialogPrimitive.Close>
  )
}

/**
 * Destructive confirmation. The item name is echoed in the copy so a
 * mis-click on the wrong row is obvious before it is confirmed.
 */
function ConfirmDialog({
  open,
  onOpenChange,
  itemName,
  action = "delete",
  description,
  confirmLabel,
  onConfirm,
  pending = false,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  itemName: string
  action?: string
  description?: React.ReactNode
  confirmLabel?: string
  onConfirm: () => void
  pending?: boolean
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>
          {action.charAt(0).toUpperCase() + action.slice(1)}{" "}
          <span className="text-destructive">{itemName}</span>?
        </AlertDialogTitle>
        <AlertDialogDescription>
          {description ?? (
            <>
              This will {action}{" "}
              <span className="font-medium text-foreground">{itemName}</span>.
              This action cannot be undone.
            </>
          )}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending} />
          <Button
            variant="destructive-solid"
            loading={pending}
            onClick={onConfirm}
            className="w-full sm:w-auto h-9 rounded-md text-xs font-semibold"
          >
            {confirmLabel ?? `Yes, ${action}`}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  ConfirmDialog,
}
