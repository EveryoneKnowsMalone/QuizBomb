/** @type {import('tailwindcss').Config} */
export default {
	content: [
		'./index.html',
		'./src/**/*.{js,ts,jsx,tsx}'
	],
	theme: {
		extend: {
			colors: {
				brand: {
					DEFAULT: '#ff3b3b',
					dark: '#d81e1e',
					light: '#ff6b6b'
				}
			}
		}
	},
	plugins: []
};


