export function pageShell({ title, body, description, active = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${title}</title>
  <meta name="description" content="${description || 'Upload files and share them temporarily. Files are deleted automatically after your chosen time.'}">
  <meta name="theme-color" content="#f2f2f7" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
  <link rel="icon" href="/logo.svg?v=2" type="image/svg+xml">
  <link rel="icon" href="/favicon.png?v=2" type="image/png" sizes="512x512">
  <link rel="shortcut icon" href="/favicon.png?v=2">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
  <link rel="preload" href="/fonts/ios-semibold.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header class="navbar">
    <div class="navbar-inner">
      <a href="/" class="navbar-brand">
        <img src="/logo.svg" alt="" width="28" height="28">
        <span>ZeloraFiles</span>
      </a>
      <nav class="navbar-links">
        <a href="/">Home</a>
        <a href="/developer"${active === 'developer' ? ' class="active"' : ''}>Developer</a>
      </nav>
    </div>
  </header>

  <main class="container">
    ${body}

    <footer class="footer">
      <p>Max 50&nbsp;MB per file &middot; Files are removed automatically after expiry</p>
      <p class="footer-links"><a href="/">Home</a><a href="/developer">Developer</a><a href="https://saweria.co/hanzreally" target="_blank" rel="noopener noreferrer">Support</a></p>
    </footer>
  </main>
</body>
</html>`;
}
