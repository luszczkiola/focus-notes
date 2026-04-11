const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const projectRoot = path.resolve(__dirname, '..');
const dist = path.join(projectRoot, 'dist');
const rawBase = process.env.BASE_PATH || '';
const basePath = rawBase.replace(/\/$/, '');
const hasBasePath = basePath && basePath !== '/';

console.log(`[build-web] Starting Expo web export...`);
console.log(`[build-web] Base path: "${basePath}" (patching: ${hasBasePath})`);
console.log(`[build-web] Node version: ${process.version}`);

try {
  execSync(`pnpm exec expo export --platform web --output-dir dist`, {
    cwd: projectRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NODE_OPTIONS: '--max-old-space-size=2048',
      ...(hasBasePath ? { EXPO_ROUTER_BASE_URL: basePath + '/' } : {}),
    },
  });
} catch (err) {
  console.error('[build-web] expo export failed:', err.message);
  process.exit(1);
}

if (hasBasePath) {
  // Post-process index.html: prefix all absolute asset paths with basePath
  const indexPath = path.join(dist, 'index.html');
  if (fs.existsSync(indexPath)) {
    let html = fs.readFileSync(indexPath, 'utf-8');

    html = html.replace(/(src|href)="\/_expo\//g, `$1="${basePath}/_expo/`);
    html = html.replace(/(src|href)="\/assets\//g, `$1="${basePath}/assets/`);
    html = html.replace(/(src|href)="\/favicon/g, `$1="${basePath}/favicon`);

    fs.writeFileSync(indexPath, html, 'utf-8');
    console.log('[build-web] Patched index.html asset paths for base path:', basePath);
  }

  const expoStaticDir = path.join(dist, '_expo', 'static', 'js', 'web');
  if (fs.existsSync(expoStaticDir)) {
    const files = fs.readdirSync(expoStaticDir).filter(f => f.endsWith('.js'));
    for (const file of files) {
      const filePath = path.join(expoStaticDir, file);
      let content = fs.readFileSync(filePath, 'utf-8');
      if (!content.includes(`"${basePath}/_expo/"`)) {
        content = content.replace(/"\/\_expo\//g, `"${basePath}/_expo/`);
        content = content.replace(/"\/assets\//g, `"${basePath}/assets/`);
        fs.writeFileSync(filePath, content, 'utf-8');
      }
    }
    console.log('[build-web] Patched JS bundle asset paths');
  }
}

console.log('[build-web] Done. Output in dist/');
