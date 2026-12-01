import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: { extend: { colors: { ink: '#12213a', brand: '#164e9b', accent: '#f59e0b' } } },
  plugins: []
};
export default config;
