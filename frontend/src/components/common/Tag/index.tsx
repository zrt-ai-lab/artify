import { ReactNode } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface TagProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'outline';
}

const Tag = ({ children, className, variant = 'default' }: TagProps) => {
  return (
    <span
      className={cn(
        "px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider",
        variant === 'default' && "bg-white/5 text-text-secondary",
        variant === 'outline' && "border border-white/10 text-text-secondary",
        className
      )}
    >
      {children}
    </span>
  );
};

export default Tag;
