import { Hono } from 'hono';
import { pageShell } from '../lib/page.js';
import { iconFileX, iconArrowLeft, iconTelegram, iconCoffee, iconChevron } from '../lib/icons.js';

const pages = new Hono();

export function notFoundPage() {
  return pageShell({
    title: '404 — Page not found — ZeloraFiles',
    description: 'The page you are looking for does not exist.',
    body: `
    <section class="box state-box state-404">
      <div class="state-code">404</div>
      <h1 class="state-title">Page not found</h1>
      <p class="state-text">The address may be mistyped, or the page has moved. If you were opening a shared file, its link may be incorrect.</p>
      <p class="state-actions"><a class="btn btn-primary" href="/">${iconArrowLeft}<span>Back to home</span></a></p>
    </section>`,
  });
}

export function developerPage() {
  return pageShell({
    title: 'Developer — ZeloraFiles',
    description: 'ZeloraFiles is built and maintained by Hanz Dev Official.',
    active: 'developer',
    body: `
    <section class="box dev-card">
      <img class="dev-avatar" src="/developer.jpg" alt="Hanz Dev Official" width="112" height="112">
      <h1 class="dev-name">Hanz Dev Official</h1>
      <p class="dev-role">Developer of ZeloraFiles</p>

      <div class="dev-list">
        <a class="dev-row" href="https://t.me/hanzdevoffc" target="_blank" rel="noopener noreferrer">
          <span class="dev-row-icon tg">${iconTelegram}</span>
          <span class="dev-row-text">
            <span class="dev-row-title">Telegram</span><br>
            <span class="dev-row-sub">t.me/hanzdevoffc</span>
          </span>
          <span class="dev-row-chevron">${iconChevron}</span>
        </a>
        <a class="dev-row" href="https://saweria.co/hanzreally" target="_blank" rel="noopener noreferrer">
          <span class="dev-row-icon coffee">${iconCoffee}</span>
          <span class="dev-row-text">
            <span class="dev-row-title">Support me</span><br>
            <span class="dev-row-sub">saweria.co/hanzreally</span>
          </span>
          <span class="dev-row-chevron">${iconChevron}</span>
        </a>
      </div>
    </section>`,
  });
}

pages.get('/', (c) => c.html(developerPage()));

export default pages;
