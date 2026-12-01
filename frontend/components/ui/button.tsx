import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full font-extrabold uppercase tracking-wide transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-tickr-blue disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        lime: "bg-tickr-lime text-tickr-ink shadow-[0_5px_0_0_#001A99] hover:-translate-y-0.5 hover:shadow-[0_7px_0_0_#001A99] active:translate-y-1 active:shadow-[0_1px_0_0_#001A99]",
        ghost: "bg-white/10 text-white hover:bg-white/20",
        outline: "border-2 border-white/70 text-white hover:bg-white/10",
      },
      size: {
        default: "px-6 py-3 text-sm",
        lg: "px-8 py-4 text-base sm:text-lg",
        sm: "px-4 py-2 text-xs",
      },
    },
    defaultVariants: { variant: "lime", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
