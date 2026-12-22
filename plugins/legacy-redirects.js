'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Legacy doc routes that must keep redirecting to their canonical URLs
 * on static hosts (such as GitHub Pages) without server-side 301 rules.
 */
const LEGACY_REDIRECTS = [
  {
    from: '/ai/vibe-coding',
    to: '/ai',
  },
];

function normalizeRoute(route) {
  const clean = `/${String(route || '').replace(/^\/+/, '')}`;
  return clean.length > 1 ? clean.replace(/\/+$/, '') : clean;
}

function normalizePrefix(baseUrl) {
  const trimmed = String(baseUrl || '/').replace(/\/+$/, '');
  return trimmed === '' || trimmed === '/' ? '' : trimmed;
}

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function hasBuiltTargetPage(outDir, slug) {
  const rel = slug.replace(/^\/+/, '');
  if (!rel) {
    return fs.existsSync(path.join(outDir, 'index.html'));
  }
  return (
    fs.existsSync(path.join(outDir, `${rel}.html`)) ||
    fs.existsSync(path.join(outDir, rel, 'index.html'))
  );
}

function buildRedirectHtml({htmlLang, targetPath, canonicalUrl}) {
  const safePath = escapeHtmlAttr(targetPath);
  const safeCanonical = escapeHtmlAttr(canonicalUrl);
  const jsTarget = JSON.stringify(targetPath);

  return [
    '<!DOCTYPE html>',
    `<html lang="${escapeHtmlAttr(htmlLang)}">`,
    '  <head>',
    '    <meta charset="utf-8" />',
    '    <meta name="robots" content="noindex" />',
    `    <title>Redirecting to ${safePath}</title>`,
    `    <meta http-equiv="refresh" content="0; url=${safePath}" />`,
    `    <link rel="canonical" href="${safeCanonical}" />`,
    '    <script>',
    `      window.location.replace(${jsTarget} + window.location.search + window.location.hash);`,
    '    </script>',
    '  </head>',
    '  <body>',
    `    <p>Redirecting to <a href="${safePath}">${safePath}</a>...</p>`,
    '  </body>',
    '</html>',
    '',
  ].join('\n');
}

function ensureWriteFile(targetPath, content) {
  fs.mkdirSync(path.dirname(targetPath), {recursive: true});
  fs.writeFileSync(targetPath, content, 'utf8');
}

function legacyRedirectsPlugin(context) {
  const siteUrl = String(context.siteConfig?.url || 'https://goframe.org').replace(
    /\/+$/,
    '',
  );
  const currentLocale = context.i18n?.currentLocale || 'zh-Hans';
  const htmlLang =
    context.i18n?.localeConfigs?.[currentLocale]?.htmlLang || currentLocale;
  const prefix = normalizePrefix(context.baseUrl);

  return {
    name: 'legacy-redirects',

    configureWebpack() {
      return {
        devServer: {
          setupMiddlewares(middlewares) {
            middlewares.unshift({
              name: 'legacy-redirects-dev-middleware',
              middleware(req, res, next) {
                if (req.method !== 'GET' && req.method !== 'HEAD') {
                  next();
                  return;
                }
                const rawUrl = req.url || '/';
                const queryIdx = rawUrl.indexOf('?');
                const rawPath =
                  queryIdx === -1 ? rawUrl : rawUrl.slice(0, queryIdx);
                const querySuffix =
                  queryIdx === -1 ? '' : rawUrl.slice(queryIdx);
                const normalizedPath = normalizeRoute(rawPath);

                for (const rule of LEGACY_REDIRECTS) {
                  const fromPath = normalizeRoute(`${prefix}${rule.from}`);
                  if (normalizedPath === fromPath) {
                    const targetPath = normalizeRoute(`${prefix}${rule.to}`);
                    res.writeHead(302, {
                      Location: `${targetPath}${querySuffix}`,
                    });
                    res.end();
                    return;
                  }
                }
                next();
              },
            });
            return middlewares;
          },
        },
      };
    },

    async postBuild({outDir, routesPaths = []}) {
      const builtRoutes = new Set(routesPaths.map((p) => normalizeRoute(p)));
      let emitted = 0;

      for (const rule of LEGACY_REDIRECTS) {
        const fromSlug = normalizeRoute(rule.from);
        const toSlug = normalizeRoute(rule.to);
        const fromFull = normalizeRoute(`${prefix}${fromSlug}`);
        const targetPath = normalizeRoute(`${prefix}${toSlug}`);

        // Skip if a real route already owns this path or the target page is not built
        // (for example, archived-only lite builds without the current AI section).
        if (builtRoutes.has(fromFull) || !hasBuiltTargetPage(outDir, toSlug)) {
          continue;
        }

        const html = buildRedirectHtml({
          htmlLang,
          targetPath,
          canonicalUrl: `${siteUrl}${targetPath}`,
        });
        const relFrom = fromSlug.replace(/^\/+/, '');
        // Emit both `<slug>.html` and `<slug>/index.html` so static hosts handle
        // requests with or without a trailing slash cleanly.
        ensureWriteFile(path.join(outDir, `${relFrom}.html`), html);
        ensureWriteFile(path.join(outDir, relFrom, 'index.html'), html);
        emitted += 1;
      }

      if (emitted > 0) {
        console.log(
          `[legacy-redirects:${currentLocale}] Generated ${emitted} static redirect(s).`,
        );
      }
    },
  };
}

module.exports = legacyRedirectsPlugin;
