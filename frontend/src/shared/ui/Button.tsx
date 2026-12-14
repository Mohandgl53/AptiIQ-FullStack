import { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading, children, className = '', ...props }, ref) => {
    const baseStyles = 'aptiq-button inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 active:translate-y-0';

    const variants = {
      primary: 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-sm hover:from-indigo-700 hover:to-indigo-800 hover:shadow-md',
      secondary: 'bg-amber-600 text-white shadow-sm hover:bg-amber-700 hover:shadow-md',
      outline: 'border border-slate-300 bg-[#FFFDF9] text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/70 hover:text-indigo-900',
      danger: 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-sm hover:from-red-700 hover:to-red-800 hover:shadow-md',
    };

    const sizes = {
      sm: 'min-h-[38px] px-4 py-2 text-sm',
      md: 'px-5 py-2.5 text-sm sm:text-base',
      lg: 'px-6 py-3 text-base sm:text-lg',
    };

    return (
      <motion.button
        {...props}
        ref={ref}
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.985 }}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        disabled={isLoading || props.disabled}
        type={props.type}
      >
        {isLoading ? 'Loading...' : children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
