'use client'

import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const inkButtonVariants = cva('ink-btn text-sm font-medium', {
  variants: {
    variant: {
      primary: 'ink-btn--primary',
      outline: 'ink-btn--outline',
      secondary: 'ink-btn--outline',
      ghost: 'ink-btn--ghost',
      destructive: 'ink-btn--destructive',
    },
    size: {
      default: '',
      /** Square icon-only button. Give it an aria-label. */
      icon: 'ink-btn--icon',
    },
  },
  defaultVariants: { variant: 'primary', size: 'default' },
})

/**
 * Ink Proof button. Never wrap it in a Link: use the `render` prop
 * (e.g. render={<Link href="..." />}) so there is a single interactive element.
 */
function InkButton({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof inkButtonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="ink-button"
      className={cn(inkButtonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { InkButton, inkButtonVariants }
