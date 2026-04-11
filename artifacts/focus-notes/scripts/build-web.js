const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const projectRoot = path.resolve(__dirname, '..');
const dist = path.join(projectRoot, 'dist');
const basePath = (process.env.BASE_PATH || '/focus-notes/').replace(/\/$/, '');

console.log(`[build-web] Starting Expo web export...`);
console.log(`[build-web] Base path: ${basePath}`);

try {
  execSync(`pnpm exec expo export --platform web --output-dir dist --clear`, {
    cwd: projectRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      EXPO_ROUTER_BASE_URL: basePath + '/',
    },
  });
} catch (err) {
  console.error('[build-web] expo export failed:', err.message);
  process.exit(1);
}

// Post-process index.html: prefix all absolute asset paths with basePath
// so that /_expo/... becomes /focus-notes/_expo/... etc.
const indexPath = path.join(dist, 'index.html');
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf-8');
  const prefix = basePath;

  // Fix src="/_expo/... and href="/_expo/...
  html = html.replace(/(src|href)="\/_expo\//g, `$1="${prefix}/_expo/`);
  // Fix src="/assets/... and href="/assets/...
  html = html.replace(/(src|href)="\/assets\//g, `$1="${prefix}/assets/`);
  // Fix src="/favicon... and href="/favicon...
  html = html.replace(/(src|href)="\/favicon/g, `$1="${prefix}/favicon`);

  fs.writeFileSync(indexPath, html, 'utf-8');
  console.log('[build-web] Patched index.html asset paths for base path:', prefix);
}

// Also fix any JS files that might reference the public path
const expoStaticDir = path.join(dist, '_expo', 'static', 'js', 'web');
if (fs.existsSync(expoStaticDir)) {
  const files = fs.readdirSync(expoStaticDir).filter(f => f.endsWith('.js'));
  for (const file of files) {
    const filePath = path.join(expoStaticDir, file);
    let content = fs.readFileSync(filePath, 'utf-8');
    // Fix publicPath references: "/_expo/" -> "/focus-notes/_expo/"
    const escaped = basePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!content.includes(`"${basePath}/_expo/"`)) {
      content = content.replace(/"\/\_expo\//g, `"${basePath}/_expo/`);
      content = content.replace(/"\/assets\//g, `"${basePath}/assets/`);
      fs.writeFileSync(filePath, content, 'utf-8');
    }
  }
  console.log('[build-web] Patched JS bundle asset paths');
}

console.log('[build-web] Done. Output in dist/');
