import {
  DOCUMENT,
  Injectable,
  REQUEST,
  inject,
} from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';

export interface SeoConfig {
  title: string;
  description: string;
  path?: string;
  type?: 'website' | 'article';
  image?: string;
  robots?: string;
  jsonLd?: Record<string, unknown> | null;
}

const DEFAULT_TITLE = 'GruvAnime — Discover Anime and Manga';
const DEFAULT_DESCRIPTION =
  'Discover trending anime and manga, browse upcoming releases, read details, and explore recommendations on GruvAnime.';
const DEFAULT_IMAGE_PATH = '/github-logo.png';

@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly request = inject(REQUEST, { optional: true });

  private currentUrl = '/';

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.currentUrl = event.urlAfterRedirects || '/';
        this.applyFromRoute(this.router.routerState.snapshot.root);
      });
  }

  update(config: SeoConfig): void {
    const path = config.path ?? this.currentUrl;
    const absoluteUrl = this.toAbsolute(path);
    const description = this.normalizeDescription(config.description);
    const image = this.toAbsolute(config.image ?? DEFAULT_IMAGE_PATH);
    const robots = config.robots ?? 'index, follow';

    this.title.setTitle(config.title);

    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ name: 'robots', content: robots });

    this.meta.updateTag({ property: 'og:title', content: config.title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: absoluteUrl });
    this.meta.updateTag({ property: 'og:type', content: config.type ?? 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: 'GruvAnime' });
    this.meta.updateTag({ property: 'og:image', content: image });

    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: config.title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: image });

    this.setCanonical(absoluteUrl);
    this.setJsonLd(config.jsonLd ?? null, absoluteUrl);
  }

  private applyFromRoute(snapshot: ActivatedRouteSnapshot): void {
    let data: Record<string, unknown> = {};
    let node: ActivatedRouteSnapshot | null = snapshot;

    while (node) {
      data = { ...data, ...node.data };
      node = node.firstChild;
    }

    this.update({
      title: typeof data['title'] === 'string' ? data['title'] : DEFAULT_TITLE,
      description:
        typeof data['description'] === 'string' ? data['description'] : DEFAULT_DESCRIPTION,
      robots: typeof data['robots'] === 'string' ? data['robots'] : undefined,
      jsonLd:
        data['jsonLd'] && typeof data['jsonLd'] === 'object'
          ? (data['jsonLd'] as Record<string, unknown>)
          : null,
    });
  }

  private normalizeDescription(description: string): string {
    const normalized = description.replace(/\s+/g, ' ').trim();
    if (normalized.length <= 160) {
      return normalized;
    }
    return `${normalized.slice(0, 157).trimEnd()}...`;
  }

  private toAbsolute(value: string): string {
    if (/^https?:\/\//i.test(value)) {
      return value;
    }

    const origin = this.getOrigin();
    if (!origin) {
      return value;
    }

    return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
  }

  private getOrigin(): string {
    const request = this.request;
    if (request?.url) {
      try {
        return new URL(request.url).origin;
      } catch {
        // Ignore malformed request URLs and fall back to the browser location.
      }
    }

    try {
      const origin = this.document.location?.origin;
      if (origin && /^https?:\/\//i.test(origin)) {
        return origin;
      }
    } catch {
      // Documents in non-browser environments may not expose a location.
    }

    return '';
  }

  private setCanonical(href: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private setJsonLd(data: Record<string, unknown> | null, absoluteUrl: string): void {
    this.document.head
      .querySelectorAll('script[data-seo-jsonld]')
      .forEach((script) => script.remove());

    if (!data) {
      return;
    }

    const structuredData: Record<string, unknown> = {
      ...data,
      url: typeof data['url'] === 'string' ? data['url'] : absoluteUrl,
    };

    const script = this.document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('data-seo-jsonld', 'true');
    script.textContent = JSON.stringify(structuredData).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }
}
