"use client";

import { cn } from "@/lib/utils";
import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "outline";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: Size;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-[15px] gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", leftIcon, rightIcon, className, children, ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 24 }}
        className={cn(
          "inline-flex items-center justify-center rounded-xl font-medium transition-colors select-none",
          sizes[size],
          variant === "primary" && "btn-accent",
          variant === "secondary" && "glass-strong text-white/90 hover:bg-white/12",
          variant === "outline" && "border border-white/15 text-white/85 hover:bg-white/6",
          variant === "ghost" && "text-white/70 hover:bg-white/6 hover:text-white",
          className,
        )}
        {...props}
      >
        {leftIcon}
        {children}
        {rightIcon}
      </motion.button>
    );
  },
);
Button.displayName = "Button";
