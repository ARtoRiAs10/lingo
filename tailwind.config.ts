import type { Config } from "tailwindcss";

const config: Config = {
    darkMode: ["class"],
    content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))',
  			},
			brand: 'hsl(var(--brand))', success: 'hsl(var(--success))', warning: 'hsl(var(--warning))', danger: 'hsl(var(--danger))', xp: 'hsl(var(--xp))', gem: 'hsl(var(--gem))', heart: 'hsl(var(--heart))', streak: 'hsl(var(--streak))',
  		},
		borderRadius: { lg: 'var(--radius-lg)', md: 'var(--radius-md)', sm: 'var(--radius-sm)', xl: 'var(--radius-xl)' },
		boxShadow: { 1:'var(--shadow-1)', 2:'var(--shadow-2)', 3:'var(--shadow-3)', 4:'var(--shadow-4)', 5:'var(--shadow-5)' },
		zIndex: { nav:'40', header:'50', overlay:'60', modal:'70', toast:'80' },
		fontFamily: { display: ['var(--font-display)','var(--font-noto-sans)','sans-serif'], sans: ['var(--font-noto-sans)','system-ui','sans-serif'] },
		transitionDuration: { fast:'150ms', base:'250ms', slow:'400ms' },
		transitionTimingFunction: { snappy:'var(--ease-snappy)', soft:'var(--ease-soft)' }
  	}
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
