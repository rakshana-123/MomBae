/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Master Pastel Pink Theme Tokens
        'pink-primary': '#F8BBD0',
        'pink-blush': '#FCE4EC',
        'warm-white': '#FFFAFC',
        'pink-accent': '#E88EAD',
        'soft-charcoal': '#51454B',

        // Mapped legacy semantic tokens for seamless theme consistency
        'warm-rose': '#F8BBD0',
        'soft-sage': '#FCE4EC',
        'warm-cream': '#FFFAFC',
        'baby-blue': '#F3D1DF',
        'deep-sage': '#51454B',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Lora"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(232, 142, 173, 0.14)',
        card: '0 4px 20px rgba(232, 142, 173, 0.10)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
    },
  },
  plugins: [],
};
