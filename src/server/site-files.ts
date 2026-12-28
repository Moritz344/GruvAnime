const API_BASE_URL = 'https://api.tenrai.org/v1/';

const STATIC_PATHS: Array<{ path: string; changefreq: string; priority: string }> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/anime/trending', changefreq: 'daily', priority: '0.8' },
  { path: '/anime/airing', changefreq: 'daily', priority: '0.8' },
  { path: '/anime/upcoming', changefreq: 'daily', priority: '0.8' },
  { path: '/manga/trending', changefreq: 'daily', priority: '0.8' },
  { path: '/manga/complete', changefreq: 'daily', priority: '0.7' },
  { path: '/manga/upcoming', changefreq: 'daily', priority: '0.7' },
  { path: '/search/anime', changefreq: 'weekly', priority: '0.5' },
  { path: '/search/manga', changefreq: 'weekly', priority: '0.5' },
  { path: '/calendar', changefreq: 'daily', priority: '0.6' },
];

interface SitemapEntry {
  path: string;
  changefreq?: string;
  priority?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

const SITEMAP_CACHE_MS = 60 * 60 * 1000;
let cachedDetailEntries: { fetchedAt: number; entries: SitemapEntry[] } | null = null;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchDetailPaths(): Promise<SitemapEntry[]> {
  const jobs: Array<{ url: string; pathPrefix: string }> = [];

  for (const page of [1, 2]) {
    jobs.push({
      url: `${API_BASE_URL}top/anime?filter=bypopularity&limit=25&page=${page}&sfw=true`,
      pathPrefix: '/anime',
    });
    jobs.push({
      url: `${API_BASE_URL}top/manga?type=manga&filter=bypopularity&limit=25&page=${page}&sfw=true`,
      pathPrefix: '/manga',
    });
  }

  // Space requests out so the sitemap does not trip the API rate limit.
  const requests = jobs.map(async (job, index) => {
    if (index > 0) {
      await delay(index * 300);
    }
    const response = await fetchJson(job.url);
    return (response?.data ?? []).map(
      (item: any): SitemapEntry => ({
        path: `${job.pathPrefix}/${item.mal_id}`,
        changefreq: 'weekly',
        priority: '0.7',
      }),
    );
  });

  const results = await Promise.allSettled(requests);
  const entriesByPath = new Map<string, SitemapEntry>();

  for (const result of results) {
    if (result.status !== 'fulfilled') {
      continue;
    }
    for (const entry of result.value) {
      entriesByPath.set(entry.path, entry);
    }
  }

  return [...entriesByPath.values()];
}

async function getDetailPaths(): Promise<SitemapEntry[]> {
  const now = Date.now();
  if (cachedDetailEntries && now - cachedDetailEntries.fetchedAt < SITEMAP_CACHE_MS) {
    return cachedDetailEntries.entries;
  }

  const entries = await fetchDetailPaths();
  if (entries.length > 0) {
    cachedDetailEntries = { fetchedAt: now, entries };
  }
  return entries;
}

export async function robotsResponse(request: Request): Promise<Response> {
  const origin = new URL(request.url).origin;
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}

export async function sitemapResponse(request: Request): Promise<Response> {
  const origin = new URL(request.url).origin;
  let detailEntries: SitemapEntry[] = [];

  try {
    detailEntries = await getDetailPaths();
  } catch (error) {
    console.error('Failed to load detail pages for sitemap:', error);
  }

  const entries: SitemapEntry[] = [...STATIC_PATHS, ...detailEntries];
  const urls = entries
    .map((entry) => {
      const loc = escapeXml(`${origin}${entry.path}`);
      const changefreq = entry.changefreq
        ? `\n    <changefreq>${entry.changefreq}</changefreq>`
        : '';
      const priority = entry.priority ? `\n    <priority>${entry.priority}</priority>` : '';
      return `  <url>\n    <loc>${loc}</loc>${changefreq}${priority}\n  </url>`;
    })
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
