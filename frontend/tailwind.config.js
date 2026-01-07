/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6366f1',
          foreground: '#ffffff',
        },
        secondary: {
          DEFAULT: '#8b5cf6',
          foreground: '#ffffff',
        },
        accent: {
          DEFAULT: '#00d4ff',
          foreground: '#ffffff',
        },
        success: '#22c55e',
        warning: '#f59e0b',
        error: '#ef4444',
        bg: {
          dark: '#0f0f1a',
          light: '#1a1a2e',
        },
        card: '#252540',
        border: '#3d3d5c',
        text: {
          primary: '#ffffff',
          secondary: '#a0a0b0',
        }
      },
      borderRadius: {
        'sm': '4px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
      },
      spacing: {
        'xs': '4px',
        'sm': '8px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
        '2xl': '48px',
      }
    },
  },
  plugins: [],
}
