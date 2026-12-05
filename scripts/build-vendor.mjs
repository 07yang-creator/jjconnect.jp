// Bundles browser helpers the static pages load from /vendor/ (no bundler on those pages).
import { build } from 'esbuild';

await build({
  entryPoints: ['scripts/vendor-blob-client.mjs'],
  bundle: true,
  minify: true,
  format: 'iife',
  globalName: 'VercelBlobClient',
  platform: 'browser',
  target: 'es2019',
  outfile: 'public/vendor/vercel-blob-client.js',
});
console.log('built public/vendor/vercel-blob-client.js');
