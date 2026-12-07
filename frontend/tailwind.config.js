/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: { heading: ['var(--font-heading)'] },
      colors: {
        // Cor da marca: verde-petróleo. Fica sob a chave "blue" para que todas as classes
        // blue-* já usadas nas telas mudem de cor sem editar cada arquivo.
        blue: {
          50: '#eef7f5', 100: '#d5ece7', 200: '#aad8cf', 300: '#78bfb2', 400: '#46a292',
          500: '#268776', 600: '#1b6f60', 700: '#155a4e', 800: '#114940', 900: '#0d3a33',
        },
        // Neutros levemente quentes (papel/pedra) no lugar do cinza frio padrão
        gray: {
          50: '#faf8f5', 100: '#f3f0ea', 200: '#e7e2d9', 300: '#d3cdc1', 400: '#a8a193',
          500: '#7a7467', 600: '#5b564b', 700: '#443f37', 800: '#2c2924', 900: '#1c1a17',
        },
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
    },
  },
  plugins: [],
};

