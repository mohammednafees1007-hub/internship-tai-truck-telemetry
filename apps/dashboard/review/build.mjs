// One offline file. Build just the equipment report, without the live app or local configuration.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import tailwind from '@tailwindcss/vite';
import { build } from 'vite';

const { output } = await build({
  configFile: false,
  envFile: false,
  publicDir: false,
  plugins: [tailwind()],
  build: {
    write: false,
    cssCodeSplit: false,
    rollupOptions: {
      input: 'review/main.tsx',
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
});
const script = output.find(item => item.type === 'chunk' && item.isEntry);
const style = output.find(item => item.type === 'asset' && item.fileName.endsWith('.css'));
if (output.length !== 2 || !script || !style) {
  throw new Error('Expected a single script and stylesheet for the offline demo.');
}

const notices = await Promise.all(
  ['react', 'react-dom', 'scheduler', 'lucide-react', 'tailwindcss'].map(async name => {
    const license = await readFile(`node_modules/${name}/LICENSE`, 'utf8');
    return `${name}\n${license.trim()}`;
  }),
);
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>Equipment Health | Simulated Fleet</title>
  <style>${style.source}</style>
</head>
<body>
  <noscript>Enable JavaScript to explore the simulated fleet, or read the accompanying PDF.</noscript>
  <div id="root"></div>
  <script>${script.code.replace(/<\/script/gi, '<\\/script')}</script>
  <!-- Third-party notices
${notices.join('\n\n').replaceAll('-->', '-- >')}
  -->
</body>
</html>
`;

const file = resolve('output/Equipment-Health.html');
await mkdir('output', { recursive: true });
await writeFile(file, html);
console.log(`Open in a browser: ${file}`);
