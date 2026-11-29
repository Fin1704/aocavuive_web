"use client"

import type { CSSProperties } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ style, ...props }: ToasterProps) => (
  <Sonner
    theme="dark"
    className="app-toaster"
    gap={10}
    style={{
      "--normal-bg": "var(--toast-background)",
      "--normal-text": "var(--toast-foreground)",
      "--normal-border": "transparent",
      "--border-radius": "var(--radius-xl)",
      ...style,
    } as CSSProperties}
    {...props}
  />
)

export { Toaster }
