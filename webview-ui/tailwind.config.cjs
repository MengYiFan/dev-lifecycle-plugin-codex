/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        vscodeBg: 'var(--vscode-editor-background)',
        vscodePanel: 'var(--vscode-sideBar-background)',
        vscodeBorder: 'var(--vscode-panel-border)',
        vscodeText: 'var(--vscode-editor-foreground)',
        brand: {
          primary: '#2563eb',
          ring: '#93c5fd'
        }
      },
      boxShadow: {
        card: '0 10px 30px rgba(0,0,0,0.08)'
      }
    }
  },
  plugins: []
};
