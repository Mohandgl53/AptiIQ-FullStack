import { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading, children, className = '', ...props }, ref) => {
    const baseStyles = 'min-h-[44px] rounded-lg font-medium transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
    
    const variants = {
      primary: 'bg-primary text-white hover:bg-opacity-90 shadow-paper',
      secondary: 'bg-secondary text-white hover:bg-opacity-90 shadow-paper',
      outline: 'border-2 border-primary text-primary hover:bg-primary hover:text-white',
    };
    
    const sizes = {
      sm: 'min-h-[40px] px-3 py-2 text-sm',
      md: 'px-4 py-2.5 text-sm sm:px-4 sm:text-base',
      lg: 'px-5 py-3 text-base sm:text-lg',
    };

    return (
      <motion.button
        {...props}
        ref={ref}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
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
