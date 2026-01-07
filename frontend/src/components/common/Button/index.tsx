import { ButtonHTMLAttributes, ReactNode } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  children: ReactNode;
}

const Button = ({ 
  variant = 'primary', 
  loading = false, 
  children, 
  className, 
  disabled,
  ...props 
}: ButtonProps) => {
  const variants = {
    primary: 'tech-button-primary',
    secondary: 'tech-button-secondary',
    ghost: 'tech-button-ghost',
    danger: 'px-md py-sm bg-error/10 text-error font-medium rounded-md hover:bg-error/20 transition-all'
  };

  return (
    <button
      disabled={loading || disabled}
      className={cn(
        variants[variant],
        loading && 'opacity-70 cursor-wait',
        disabled && 'opacity-50 cursor-not-allowed grayscale',
        'flex items-center justify-center gap-2',
        className
      )}
      {...props}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
};

export default Button;
