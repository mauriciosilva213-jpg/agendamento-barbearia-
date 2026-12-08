import type { SVGProps } from 'react'

import { cn } from '@/lib/utils'

/**
 * Ajuda outline: ? centralizado em círculo fino.
 * Traço via currentColor; nítido em 16×16; fundo transparente.
 */
export function IconeAjuda({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      <circle
        cx="8"
        cy="8"
        r="6.25"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M6.15 6.2c0-1.15.92-2 1.95-2s1.95.85 1.95 2c0 .78-.4 1.28-1.05 1.7-.55.35-.9.62-.9 1.25"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="11.35" r="0.85" fill="currentColor" />
    </svg>
  )
}
