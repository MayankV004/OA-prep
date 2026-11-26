import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all duration-150 ease-out-quart outline-none select-none focus-visible:shadow-glow active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:shadow-[0_0_0_3px_var(--destructive-muted)] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:shadow-md active:scale-[0.98] border-t border-white/20",
        emerald:
          "bg-emerald-600 dark:bg-emerald-500 text-white shadow-xs hover:bg-emerald-700 dark:hover:bg-emerald-600 hover:shadow-md active:scale-[0.98] border-t border-white/20",
        amber:
          "bg-amber-500 text-amber-950 font-semibold shadow-xs hover:bg-amber-400 hover:shadow-md active:scale-[0.98]",
        // Tertiary / Secondary
        outline:
          "border-border bg-card/60 backdrop-blur-sm hover:bg-muted hover:text-foreground hover:border-primary/40 active:scale-[0.98] aria-expanded:bg-muted aria-expanded:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] active:scale-[0.98] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        soft: "bg-accent text-accent-foreground hover:bg-accent-200 dark:hover:bg-accent-100",
        ghost:
          "text-text-secondary hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "bg-danger-muted text-destructive hover:bg-[color-mix(in_oklab,var(--destructive)_22%,transparent)]",
        "destructive-solid":
          "bg-destructive text-white shadow-e1 hover:brightness-110 hover:shadow-e2",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        // Comfortable touch target for primary mobile CTAs.
        xl: "h-11 gap-2 px-4 text-[0.9375rem]",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
        "icon-xl": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  loadingText,
  children,
  disabled,
  nativeButton,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
    loadingText?: React.ReactNode;
  }) {
  
  // Base UI defaults nativeButton to true. If render is provided, and nativeButton isn't explicitly set, default to false.
  const isNative = nativeButton ?? (props.render ? false : true);

  return (
    <ButtonPrimitive
      data-slot="button"
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      nativeButton={isNative}
      {...props}
    >
      {loading ? (
        loadingText ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            <span>{loadingText}</span>
          </>
        ) : (
          <>
            {/* Label stays in flow so the button never changes size. */}
            <span className="invisible contents">{children}</span>
            <Loader2 className="absolute animate-spin" aria-hidden />
          </>
        )
      ) : (
        children
      )}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
