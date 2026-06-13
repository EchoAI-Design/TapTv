"use client";

import { cn } from "@/lib/utils";
import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";

type Variant = "ghost" | "accent" | "active";
type Size = "sm" | "md" | "lg";

interface FloatingButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: Size;
  label?: string;
  children?: React.ReactNode;
}

const sizes: Record<Size, string> = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-11 w-11",
};

export const FloatingButton = forwardRef<HTMLButtonElement, FloatingButtonProps>(
  ({ variant = "ghost", size = "md", label, className, children, ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        type="button"
        title={label}
        aria-label={label}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 400, damping: 22 }}
        className={cn(
          "relative grid place-items-center rounded-xl text-[var(--text)] transition-colors",
          "hover:text-white",
          sizes[size],
          variant === "ghost" && "hover:bg-white/8",
          variant === "active" && "bg-white/10 text-white ring-1 ring-white/15",
          variant === "accent" && "btn-accent text-white",
          className,
        )}
        {...props}
      >
        {children}
      </motion.button>
    );
  },
);
FloatingButton.displayName = "FloatingButton";
