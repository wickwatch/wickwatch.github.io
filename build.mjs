// Builds index.html (English) and de/index.html (German) from src/page.html and the strings in i18n/.
// No dependencies: `node build.mjs`. Commit the generated pages; GitHub Pages serves them as they are.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

/** Where the site is served; becomes https://wickwatch.dev once the domain points here (then add a CNAME file). */
const SITE_URL = "https://wickwatch.dev";
/** The version the quick start pins. Raise it with each wickwatch release. */
const VERSION = "0.16.1";
const REPO = "https://github.com/wickwatch/wickwatch";

/** The topic pages: `slug` is the folder (the same in both languages), `key` the strings `topic.<key>.*` and the body in src/topics/. */
const TOPICS = [
  { slug: "ctrader-docker", key: "docker" },
  { slug: "prop-firm-challenges", key: "prop" },
  { slug: "mcp", key: "mcp" },
];

const LANGS = [
  { code: "en", dir: "", locale: "en_GB", flag: "gb-us" },
  { code: "de", dir: "de/", locale: "de_DE", flag: "de" },
];

// Line icons from the dashboard (apps/web/src/icons.ts), plus a heart for Ko-fi in the same style.
const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
  list: '<path d="M9 6.5h10M9 12h10M9 17.5h10"/><path d="M5 6.5h.01M5 12h.01M5 17.5h.01"/>',
  play: '<path d="M7.5 4.5v15l11.5-7.5z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  terminal: '<path d="M5 7l4.5 4.5L5 16"/><path d="M12 17h7"/>',
  key: '<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5l8.5-8.5"/><path d="M16.5 7l2.5 2.5"/><path d="M14 9.5l2 2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8.5 16v-4M13 16V8M17.5 16v-6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  duplicate:
    '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.75v.5"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-9.7A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.7c0 5.3-7.5 9.7-7.5 9.7z"/>',
  external: '<path d="M13.5 4.5h6v6"/><path d="M19.5 4.5l-8 8"/><path d="M17 13.5v5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5"/>',
};
const icon = (name) => {
  if (!ICONS[name]) throw new Error(`unknown icon ${name}`);
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
};

/** Screenshot in both modes; only the one for the active mode is shown (and, lazy, loaded). */
const SHOT_SIZES = { overview: [2000, 1250], instance: [2000, 1250], account: [2000, 1250], phone: [780, 1688] };
const shot = (name, lang, alt, root, eager) => {
  const [w, h] = SHOT_SIZES[name];
  const img = (mode) =>
    `<img class="only-${mode}" src="${root}assets/shots/${name}-${mode}-${lang}.webp" width="${w}" height="${h}" alt="${alt}"${eager && mode === "dark" ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
  return img("dark") + img("light");
};

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const write = (file, text) => {
  writeFileSync(new URL(file, import.meta.url), text);
  console.log(file);
};
/** `{{partial:name}}` pulls in src/<name>.html, e.g. the header shared by all pages. */
const withPartials = (text) => text.replace(/\{\{partial:([a-z]+)\}\}/g, (_, name) => read(`src/${name}.html`));
const strings = Object.fromEntries(LANGS.map((l) => [l.code, JSON.parse(read(`i18n/${l.code}.json`))]));

// Both languages must have the same keys.
const keys = (lang) => Object.keys(strings[lang]).sort().join("\n");
if (keys("en") !== keys("de")) throw new Error("i18n/en.json and i18n/de.json have different keys");

/** "<" escaped so that no text can close the script element. */
const jsonScript = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

/** Who wrote wickwatch, with the project page on his site in the page's language. */
const author = (t) => ({ "@type": "Person", name: "Martin Mohr", url: t["footer.authorUrl"] });

/** What search engines and AI assistants read about the software: schema.org data for the page's head. */
function jsonLd(lang, t) {
  return jsonScript({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "wickwatch",
    description: t["meta.description"],
    url: `${SITE_URL}/${lang.dir}`,
    image: `${SITE_URL}/assets/img/social-preview.png`,
    screenshot: `${SITE_URL}/assets/shots/overview-dark-${lang.code}.webp`,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Linux, Docker",
    softwareVersion: VERSION,
    license: "https://www.gnu.org/licenses/agpl-3.0.html",
    isAccessibleForFree: true,
    inLanguage: LANGS.map((l) => l.code),
    codeRepository: REPO,
    downloadUrl: `${REPO}/releases/tag/v${VERSION}`,
    releaseNotes: `${REPO}/blob/main/CHANGELOG.md`,
    softwareHelp: `${REPO}/blob/main/docs/USER-GUIDE.md`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    author: author(t),
  });
}

/** The same for a topic page: an article about the software. */
function topicJsonLd(lang, t, topic) {
  // The strings hold HTML entities and no tags here; structured data wants plain text.
  const plain = (text) => text.replace(/&amp;/g, "&");
  return jsonScript({
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: plain(t[`topic.${topic.key}.title`]),
    description: plain(t[`topic.${topic.key}.metaDescription`]),
    url: `${SITE_URL}/${lang.dir}${topic.slug}/`,
    inLanguage: lang.code,
    image: `${SITE_URL}/assets/img/social-preview.png`,
    author: author(t),
    about: { "@type": "SoftwareApplication", name: "wickwatch", url: `${SITE_URL}/${lang.dir}`, applicationCategory: "FinanceApplication", operatingSystem: "Linux, Docker" },
  });
}

/**
 * Fills a template for one language; `out` is the page's path, e.g. "de/index.html", and `path` the page's folder
 * below the language's start page ("" for the start page itself), the same in every language.
 */
function render(template, lang, out, path = "", extra = {}) {
  const t = strings[lang.code];
  const depth = out.split("/").length - 1;
  const root = depth ? "../".repeat(depth) : "./";
  const other = LANGS.find((l) => l !== lang);
  const values = {
    lang: lang.code,
    locale: lang.locale,
    root,
    // The start page of this language; section links in the header point into it.
    home: `${root}${lang.dir}`,
    url: `${SITE_URL}/${lang.dir}${path}`,
    alternate: `${SITE_URL}/${other.dir}${path}`,
    xDefault: `${SITE_URL}/${path}`,
    alternateLang: other.code,
    // The same page in the other language.
    otherRoot: `${root}${other.dir}${path}`,
    otherFlag: other.flag,
    siteUrl: SITE_URL,
    repo: REPO,
    version: VERSION,
    legalDate: LEGAL_DATE,
    jsonLd: jsonLd(lang, t),
    ...extra,
  };
  const fill = (text) =>
    text
      .replace(/\{\{icon:([a-z]+)\}\}/g, (_, name) => icon(name))
      .replace(/\{\{shot:([a-z]+):([a-zA-Z0-9.]+)(:eager)?\}\}/g, (_, name, altKey, eager) => shot(name, lang.code, t[altKey], root, Boolean(eager)))
      .replace(/\{\{t:([a-zA-Z0-9.]+)\}\}/g, (_, key) => {
        if (!(key in t)) throw new Error(`missing string ${key} (${lang.code})`);
        return fill(t[key]);
      })
      .replace(/\{\{([a-zA-Z]+)\}\}/g, (_, key) => {
        if (!(key in values)) throw new Error(`missing value ${key}`);
        return values[key];
      });
  const html = fill(withPartials(template));
  // Looked for outside the structured data: JSON may hold "}}" of its own.
  const left = html.replace(values.jsonLd, "").match(/\{\{[^}]*\}\}/);
  if (left) throw new Error(`unreplaced placeholder ${left[0]} (${out})`);
  if (depth) mkdirSync(new URL(out.slice(0, out.lastIndexOf("/") + 1), import.meta.url), { recursive: true });
  write(out, withSecurityMeta(html, out));
}

/**
 * GitHub Pages sets no headers of our own, so the Content-Security-Policy and the referrer policy go into meta tags.
 * The inline theme script is allowed by its hash, taken from the page itself, so the policy follows any change to it.
 * (frame-ancestors would be ignored in a meta tag, so it is left out.)
 */
function withSecurityMeta(html, out) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
  );
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(" ")}`.trim(),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  const charset = '<meta charset="utf-8">';
  if (!html.includes(charset)) throw new Error(`no ${charset} to put the security meta tags after (${out})`);
  return html.replace(
    charset,
    `${charset}\n  <meta http-equiv="Content-Security-Policy" content="${csp}">\n  <meta name="referrer" content="strict-origin-when-cross-origin">`,
  );
}

// Legal notice and privacy policy: German only, as required for a site run from Germany.
const LEGAL_DATE = "1. Oktober 2026";

for (const lang of LANGS) render(read("src/page.html"), lang, `${lang.dir}index.html`);
render(read("src/legal.html"), LANGS.find((l) => l.code === "de"), "impressum/index.html");

// Topic pages: src/topic.html around the topic's body; "topic.@." in it stands for the topic's strings.
for (const topic of TOPICS) {
  const template = read("src/topic.html").replace("{{topicBody}}", read(`src/topics/${topic.key}.html`).trimEnd()).replaceAll("topic.@.", `topic.${topic.key}.`)
    // "More" links to the other pages, not to the page itself.
    .replace(new RegExp(`\\n *<li><a href="\\{\\{home\\}\\}${topic.slug}/">.*?</li>`), "");
  for (const lang of LANGS) {
    render(template, lang, `${lang.dir}${topic.slug}/index.html`, `${topic.slug}/`, { jsonLd: topicJsonLd(lang, strings[lang.code], topic) });
  }
}

// For crawlers: which pages exist (the legal page is noindex and stays out), and that all of them may be read.
const sitemapUrl = (path) => {
  const links = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${SITE_URL}/${l.dir}${path}"/>`).join("\n");
  return LANGS.map((l) => `  <url>\n    <loc>${SITE_URL}/${l.dir}${path}</loc>\n${links}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/${path}"/>\n  </url>`).join("\n");
};
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${["", ...TOPICS.map((t) => `${t.slug}/`)].map(sitemapUrl).join("\n")}
</urlset>
`,
);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

// For AI assistants (llmstxt.org): what wickwatch is and where the details are, as plain Markdown.
write("llms.txt", read("src/llms.md").replaceAll("{{repo}}", REPO).replaceAll("{{siteUrl}}", SITE_URL).replaceAll("{{version}}", VERSION));
