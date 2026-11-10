import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "success" | "warning";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    // Apple HIG: Minimum 44x44pt hit region, smooth continuous radius, tactile press state
    const baseStyles =
      "inline-flex items-center justify-center font-medium rounded-xl transition-all duration-150 ease-out select-none active:scale-[0.98] active:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 disabled:active:brightness-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";

    const sizeStyles = {
      sm: "px-3.5 py-2 text-sm min-h-[44px] min-w-[44px]",
      md: "px-4.5 py-2.5 text-sm md:text-base min-h-[44px] min-w-[44px]",
      lg: "px-6 py-3 text-base md:text-lg min-h-[48px] min-w-[48px]",
    };

    const variantStyles = {
      primary:
        "bg-teal-700 hover:bg-teal-800 text-white shadow-apple font-semibold dark:bg-teal-600 dark:hover:bg-teal-500",
      secondary:
        "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700",
      outline:
        "border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-apple",
      danger:
        "bg-rose-600 hover:bg-rose-700 text-white shadow-apple font-semibold",
      ghost:
        "bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white",
      success:
        "bg-emerald-600 hover:bg-emerald-700 text-white shadow-apple font-semibold",
      warning:
        "bg-amber-600 hover:bg-amber-700 text-white shadow-apple font-semibold",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={twMerge(clsx(baseStyles, sizeStyles[size], variantStyles[variant], className))}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin -ml-1 mr-2.5 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
