/** This file is largely AI-generated, but checked and modified by humans when needed */
import { NodeHtmlMarkdown } from 'node-html-markdown';
import { parse } from 'node-html-parser';

const nhm = new NodeHtmlMarkdown();

function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

/**
 * Extract the page title from a parsed HTML document, stripping the site name suffix.
 */
function extractTitle(root) {
  const titleEl = root.querySelector('title');
  if (!titleEl) return '';
  return titleEl.textContent
    .trim()
    .replace(/\s*[-–|]\s*Designsystemet.*$/i, '')
    .trim();
}

/**
 * Extract the og:description meta content as a plain-text description.
 */
function extractDescription(root) {
  const el = root.querySelector('meta[property="og:description"]');
  return el?.getAttribute('content')?.trim() || '';
}

/**
 * Parse the full HTML page and return only the main content area
 * with navigation chrome, interactive UI controls, and visual-only
 * elements removed.  Code examples inside hidden editor sections are
 * promoted to proper <pre><code> blocks so they render as fenced code
 * in the final Markdown.
 */
function extractMainContent(html, pageUrl) {
  const root = parse(html);

  const title = extractTitle(root);
  const description = extractDescription(root);
  const lang = root.querySelector('html')?.getAttribute('lang') || '';

  // #main is the content div inside <main>; it excludes the sidebar.
  const content = root.querySelector('#main') || root.querySelector('main');
  if (!content) {
    return { cleanedHtml: html, title, description, lang };
  }

  // Static source remains available even when the highlighted UI suspends.
  for (const block of content.querySelectorAll(
    '[data-documentation-code-block]',
  )) {
    const pre = block.querySelector('pre');
    const code = pre && parse(pre.innerHTML).querySelector('code');
    if (code) {
      block.replaceWith(`<pre>${code.outerHTML}</pre>`);
    }
  }

  // ── Promote code examples before stripping ────────────────────────
  // Each live-component pair is: a [data-live="true"] preview container
  // followed by a <section hidden> containing editors.
  // Keep both React source and the server-rendered HTML.
  for (const section of content.querySelectorAll('section[aria-label]')) {
    const reactEditor = section.querySelector('.live-editor pre');
    const htmlEditor = section.querySelector(
      'pre[data-code-block][data-language="html"]',
    );
    if (!reactEditor && !htmlEditor) continue;

    const blocks = [];

    if (reactEditor) {
      // node-html-parser treats <pre> contents as raw text;
      // re-parse the innerHTML to strip the <code> wrapper and decode entities.
      const code = parse(reactEditor.innerHTML).textContent.trim();
      if (
        code &&
        code !== 'Unable to parse html' &&
        code !== 'Unable to render HTML'
      ) {
        blocks.push(
          `<pre><code class="language-tsx">${escapeHtml(code)}</code></pre>`,
        );
      }
    }

    if (htmlEditor) {
      const code = parse(htmlEditor.innerHTML).textContent.trim();
      if (
        code &&
        code !== 'Unable to parse html' &&
        code !== 'Unable to render HTML'
      ) {
        blocks.push(
          `<pre><code class="language-html">${escapeHtml(code)}</code></pre>`,
        );
      }
    }

    // Remove the associated visual preview that precedes this section.
    const prev = section.previousElementSibling;
    if (prev?.getAttribute('data-live') === 'true') {
      prev.remove();
    }

    if (blocks.length > 0) {
      section.replaceWith(blocks.join('\n'));
    } else {
      section.remove();
    }
  }

  // Also remove any remaining live-preview containers that have no code.
  for (const el of content.querySelectorAll('[data-live="true"]')) {
    el.remove();
  }

  for (const navigation of content.querySelectorAll(
    '[class*="headerBottom"]',
  )) {
    const links = navigation.querySelectorAll('a[href]');
    for (const link of links) {
      link.removeAttribute('class');
    }
    navigation.replaceWith(
      `<ul>${links.map((link) => `<li>${link.outerHTML}</li>`).join('')}</ul>`,
    );
  }

  // A list whose items have nested lists or tables, e.g. the changes on the changelog page. The
  // conversion can't keep what comes after a nested list or a table inside the list item, so the
  // items are written as blocks one after another. A line between them keeps two lists in a row,
  // e.g. the packages of a change and the list a next change starts with, from becoming one list.
  for (const list of content.querySelectorAll('[data-markdown="blocks"]')) {
    const items = list.childNodes.filter((node) => node.tagName === 'LI');
    list.replaceWith(items.map((item) => item.innerHTML).join('<hr>'));
  }

  for (const grid of content.querySelectorAll('[data-is-main="true"]')) {
    const links = grid.querySelectorAll('a[href]');
    if (links.length > 0) {
      grid.replaceWith(
        `<ul>${links.map((link) => `<li>${link.outerHTML}</li>`).join('')}</ul>`,
      );
    }
  }

  // ── Remove UI chrome ──────────────────────────────────────────────
  const removeSelectors = [
    'nav',
    'search', // e.g. the filters on the changelog
    'button',
    'dialog',
    '[popover]',
    'script',
    'style',
    'svg',
    '.l-sidebar-left',
    '[data-toggle-group]',
    '[role="tablist"]',
    'ds-tablist',
    '[aria-live="polite"]',
    'aside', // table-of-contents sidebar
    '.toc-feedback', // "Har du innspill" feedback section
    'img[src$=".svg"]', // component preview icons
    '.ds-skeleton', // loading skeletons
    'template', // React streaming templates
  ];

  for (const sel of removeSelectors) {
    for (const el of content.querySelectorAll(sel)) {
      el.remove();
    }
  }

  // Remove "Komponenter" / "Components" pre-heading label.
  for (const el of content.querySelectorAll('p.ds-heading')) {
    const text = el.textContent.trim();
    if (text === 'Komponenter' || text === 'Components') {
      el.remove();
    }
  }

  for (const el of content.querySelectorAll('a.ds-button')) {
    el.remove();
  }

  for (const link of content.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    if (
      !href ||
      /^[#?]/.test(href) ||
      link.hasAttribute('download') ||
      !URL.canParse(href, pageUrl)
    ) {
      continue;
    }

    const target = new URL(href, pageUrl);
    if (
      ![
        pageUrl.origin,
        'https://designsystemet.no',
        'https://www.designsystemet.no',
        'http://designsystemet.no',
        'http://www.designsystemet.no',
      ].includes(target.origin) ||
      (target.pathname !== '/' && !/^\/(?:en|no)(?:\/|$)/.test(target.pathname))
    ) {
      continue;
    }

    const pathname = markdownPath(target.pathname);
    if (pathname === target.pathname) continue;

    target.pathname = pathname;
    link.setAttribute(
      'href',
      /^[a-z][a-z\d+.-]*:|^\/\//i.test(href)
        ? target.href
        : `${target.pathname}${target.search}${target.hash}`,
    );
  }

  return { cleanedHtml: content.innerHTML, title, description, lang };
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function markdownPath(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  return path.split('/').pop()?.includes('.') ? pathname : `${path}.md`;
}

function markdownLocation(location, origin) {
  // A Location that is not a URL is passed on as it is
  if (!URL.canParse(location, origin)) return location;
  const target = new URL(location, origin);
  if (
    target.origin !== origin ||
    target.pathname.split('/').pop()?.includes('.')
  ) {
    return location;
  }

  target.pathname = markdownPath(target.pathname);
  return location.startsWith('/')
    ? `${target.pathname}${target.search}${target.hash}`
    : target.href;
}

/**
 * The pages that are rendered on every request instead of being read from a prerendered file, and
 * that are the same until the next deploy: the changelog without filters, which has every version
 * on one page as Markdown. Their Markdown is made once and kept, since it is linked to from
 * llms.txt. Not in development, where the page changes.
 */
const cache = new Map();
const isCached = (url) =>
  process.env.NODE_ENV !== 'development' &&
  /^\/(?:no|en)\/changelog$/.test(url);

/**
 * Express middleware that answers with the Markdown that was kept, instead of rendering the page
 * again. Used right before React Router, after markdownNegotiation and the middleware that logs
 * and sets headers, so the answer is like the first one.
 */
export function cachedMarkdown(req, res, next) {
  const cached =
    (req.method === 'GET' || req.method === 'HEAD') &&
    req.headers.accept === 'text/markdown'
      ? cache.get(req.url)
      : undefined;
  if (cached === undefined) return next();
  setMarkdownHeaders(req, res, cached);
  res.end(req.method === 'HEAD' ? undefined : cached, 'utf-8');
}

/** The headers of a Markdown response, in place of the ones of the HTML it was made from */
function setMarkdownHeaders(req, res, markdown) {
  res.removeHeader('content-length');
  res.removeHeader('etag');
  res.removeHeader('last-modified');
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  if (req.method !== 'HEAD') {
    res.setHeader('x-markdown-tokens', String(estimateTokens(markdown)));
  }
  res.setHeader(
    'Content-Signal',
    `ai-train=${process.env.APP_ENV === 'production' ? 'yes' : 'no'}, search=yes, ai-input=yes`,
  );
  // Set by markdownNegotiation before this, but the response can have replaced it
  res.vary('Accept');
}

/**
 * Express middleware that converts HTML responses to Markdown
 * when requested through a .md URL or Accept: text/markdown.
 *
 * The output strips site chrome (header, footer, sidebar navigation)
 * and interactive controls, keeping only the documentation content
 * with YAML front-matter metadata.
 */
export function markdownNegotiation(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  // A request target or Host header that is not a URL (`//[`, `host:99999`) is a malformed request
  if (!URL.canParse(req.url, 'http://localhost')) {
    return res.status(400).end();
  }
  const url = new URL(req.url, 'http://localhost');
  const markdownUrl = /\.md\/?$/.test(url.pathname);
  if (markdownUrl) {
    url.pathname = url.pathname.replace(/\.md\/?$/, '') || '/';
    req.url = `${url.pathname}${url.search}`;
    // React Router's Express adapter builds its request from originalUrl.
    req.originalUrl = req.url;
  }
  const canonicalUrl = req.url;

  // HTML responses must vary too, otherwise caches can mix the representations.
  res.vary('Accept');
  if (
    !markdownUrl &&
    req.accepts(['html', 'text/markdown']) !== 'text/markdown'
  ) {
    return next();
  }

  /* Parsed here, and not in res.end below: res.end is called from stream and file callbacks, where
   * nothing catches an error, so a URL that does not parse there would stop the server. */
  const origin = `${req.protocol}://${req.get('host')}`;
  if (!URL.canParse(origin) || !URL.canParse(canonicalUrl, origin)) {
    return res.status(400).end();
  }
  const pageUrl = new URL(canonicalUrl, origin);

  req.headers.accept = 'text/markdown';
  // Static-file validators describe HTML bytes, not the Markdown representation.
  delete req.headers['if-none-match'];
  delete req.headers['if-modified-since'];
  delete req.headers.range;
  delete req.headers['if-range'];

  const chunks = [];
  const originalWrite = res.write;
  const originalEnd = res.end;

  res.write = (chunk, ...args) => {
    if (!res.getHeader('content-type')?.toString().includes('text/html')) {
      return originalWrite.call(res, chunk, ...args);
    }
    const encoding = args.find((a) => typeof a === 'string') || 'utf-8';
    const callback = args.find((a) => typeof a === 'function');

    if (chunk != null) {
      chunks.push(
        typeof chunk === 'string'
          ? Buffer.from(chunk, encoding)
          : Buffer.from(chunk),
      );
    }

    if (callback) process.nextTick(callback);
    return true;
  };

  const endAsMarkdown = (chunk, ...args) => {
    const location = res.getHeader('location');
    if (markdownUrl && location) {
      res.setHeader(
        'Location',
        markdownLocation(location.toString(), pageUrl.origin),
      );
    }

    const contentType = (res.getHeader('content-type') || '').toString();
    if (!contentType.includes('text/html')) {
      return originalEnd.call(res, chunk, ...args);
    }

    const encoding = args.find((a) => typeof a === 'string') || 'utf-8';
    const callback = args.find((a) => typeof a === 'function');

    if (chunk != null && typeof chunk !== 'function') {
      chunks.push(
        typeof chunk === 'string'
          ? Buffer.from(chunk, encoding)
          : Buffer.from(chunk),
      );
    }

    if (chunks.length > 0 || req.method === 'HEAD') {
      const html = Buffer.concat(chunks).toString('utf-8');
      const { cleanedHtml, title, description, lang } = extractMainContent(
        html,
        pageUrl,
      );

      const markdown = nhm.translate(cleanedHtml).trim();

      // Prepend YAML front-matter so consumers get structured metadata.
      const frontmatter = [
        '---',
        `title: ${JSON.stringify(title)}`,
        description ? `description: ${JSON.stringify(description)}` : null,
        `url: ${JSON.stringify(canonicalUrl)}`,
        lang ? `language: ${JSON.stringify(lang)}` : null,
        '---',
      ]
        .filter(Boolean)
        .join('\n');

      const fullMarkdown = `${frontmatter}\n\n${markdown}`;
      // Not the answer to a HEAD request, which has no HTML to make the Markdown from
      if (
        isCached(canonicalUrl) &&
        req.method === 'GET' &&
        res.statusCode === 200 &&
        chunks.length > 0
      ) {
        cache.set(canonicalUrl, fullMarkdown);
      }

      setMarkdownHeaders(req, res, fullMarkdown);
      return originalEnd.call(
        res,
        req.method === 'HEAD' ? undefined : fullMarkdown,
        'utf-8',
        callback,
      );
    }

    const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;
    if (body) {
      return originalEnd.call(res, body, callback);
    }
    return originalEnd.call(res, callback);
  };

  res.end = (chunk, ...args) => {
    try {
      return endAsMarkdown(chunk, ...args);
    } catch (error) {
      /* An error here is outside Express' error handling and would stop the server, so the response
       * is ended without a body instead. res.end is put back first: Express' own error response
       * must not come through the conversion again. */
      console.error('Error converting response to Markdown:', error);
      res.end = originalEnd;
      res.write = originalWrite;
      if (!res.headersSent) {
        res.statusCode = 500;
        res.removeHeader('content-length');
      }
      return originalEnd.call(res);
    }
  };

  next();
}
