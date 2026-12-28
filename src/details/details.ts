import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Request } from '../services/request';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { Topbar } from '../topbar/topbar';
import { Review } from './review/review';
import { CommonModule } from '@angular/common';
import { DeviceService } from '../services/device';
import { Subscription } from 'rxjs';
import { SeoService } from '../app/seo.service';

@Component({
  selector: 'app-details',
  imports: [Topbar, CommonModule, Review],
  templateUrl: './details.html',
  styleUrl: './details.css',
})
export class Details implements OnInit, OnDestroy {
  path: string = '';
  id: string = '';
  data: any;
  animeCharData: any;
  animeCharDataLimited: any;
  timeTookToLoad: number = 0;
  reviewData: any;
  relationsData: any;
  relationsDataMore: any[] = [];

  loading: boolean = true;
  loadingRelations: boolean = true;
  loadingReviews: boolean = true;

  currentSelectedReview: any;
  tagColor: string = 'white';
  isMobile: boolean = false;

  popString: string = '';
  membersString: string = '';

  charNameString: string = '';

  private routeSub: Subscription | null = null;

  constructor(
    private api: Request,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private device: DeviceService,
    private router: Router,
    private seo: SeoService,
  ) {}

  onOpenGenre(genre: { mal_id: number; name: string; type: string; url: string }) {
    this.router.navigate(['/search/' + genre.type], {
      queryParams: { genres: genre.mal_id, page: 1 },
    });
  }

  initAnimeRelations() {
    this.api.getAnimeRelations(this.id).subscribe({
      next: (response: any) => {
        this.relationsData = response.data;
        this.loadingRelations = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.loadingRelations = false;
      },
    });
  }

  initMangaRelations() {
    this.api.getMangaRelations(this.id).subscribe({
      next: (response: any) => {
        this.relationsData = response.data;
        if (this.relationsData.length > 0) {
          this.cdr.detectChanges();
        } else {
          this.loadingRelations = false;
        }
      },
      error: (err) => {
        console.error(err);
        this.loadingRelations = false;
      },
    });
  }

  initAnimeReviews() {
    this.loadingReviews = true;
    this.api.getReviews(this.id, 1).subscribe({
      next: (response: any) => {
        this.reviewData = response.data;
        this.loadingReviews = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.loadingReviews = false;
        this.cdr.detectChanges();
      },
    });
  }

  initAnimeCharacter() {
    this.api.getAnimeCharacter(Number(this.id)).subscribe({
      next: (response: any) => {
        this.animeCharData = response.data ?? [];
        this.animeCharDataLimited = this.animeCharData.slice(0, 12);
        this.animeCharDataLimited.forEach((i: any) => {
          const name = i['character']['name'];
          if (name.length >= 25) {
            i['character']['name'] = name.slice(0, 25) + '...';
          }
        });
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  private updateSeo() {
    if (!this.data) {
      return;
    }

    const isAnime = this.path === 'anime';
    const title =
      this.data.title_english ||
      this.data.title ||
      this.data.title_japanese ||
      `${isAnime ? 'Anime' : 'Manga'} ${this.id}`;

    const synopsis =
      typeof this.data.synopsis === 'string' && this.data.synopsis.trim().length > 0
        ? this.data.synopsis
        : `View synopsis, score, genres, characters, and reviews for ${title} on GruvAnime.`;

    const image =
      this.data.images?.webp?.large_image_url ||
      this.data.images?.jpg?.large_image_url ||
      this.data.images?.jpg?.image_url;

    const genres = Array.isArray(this.data.genres)
      ? this.data.genres.map((genre: any) => genre?.name).filter(Boolean)
      : [];

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': isAnime ? 'TVSeries' : 'BookSeries',
      name: title,
    };

    if (this.data.title_japanese) {
      jsonLd['alternateName'] = this.data.title_japanese;
    }
    if (this.data.synopsis) {
      jsonLd['description'] = this.data.synopsis;
    }
    if (image) {
      jsonLd['image'] = image;
    }
    if (genres.length > 0) {
      jsonLd['genre'] = genres;
    }

    const datePublished = isAnime
      ? this.data.aired?.prop?.from?.string
      : this.data.published?.prop?.from?.string;
    if (datePublished) {
      jsonLd['datePublished'] = datePublished;
    }

    const ratingCount = this.data.scored_by || this.data.members;
    if (this.data.score && ratingCount) {
      jsonLd['aggregateRating'] = {
        '@type': 'AggregateRating',
        ratingValue: this.data.score,
        bestRating: 10,
        ratingCount,
      };
    }

    this.seo.update({
      title: `${title} | GruvAnime`,
      description: synopsis,
      path: `/${this.path}/${this.id}`,
      type: 'article',
      image,
      jsonLd,
    });
  }

  initData() {
    this.loading = true;
    this.loadingReviews = true;
    this.reviewData = null;
    this.animeCharData = null;
    this.animeCharDataLimited = null;

    if (this.path === 'anime') {
      this.api.getAnimeById(Number(this.id)).subscribe({
        next: (response: any) => {
          this.data = response.data;
          this.loading = false;
          this.updateSeo();
          this.initAnimeReviews();
          this.initAnimeCharacter();
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error(err);
          this.loading = false;
          this.loadingReviews = false;
          this.cdr.detectChanges();
        },
      });
    } else {
      this.api.getMangaById(Number(this.id)).subscribe({
        next: (response: any) => {
          this.data = response.data;
          this.loading = false;
          this.loadingReviews = false;
          this.updateSeo();
          this.initMangaRelations();
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error(err);
          this.loading = false;
          this.loadingReviews = false;
          this.cdr.detectChanges();
        },
      });
    }
  }

  ngOnInit(): void {
    this.isMobile = this.device.isMobile;
    this.routeSub = this.route.params.subscribe((params: Params) => {
      const urlSegments = this.route.snapshot.url;
      this.path = urlSegments[0]?.path ?? '';
      this.id = params['id'];
      this.initData();
    });
  }

  ngOnDestroy(): void {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }
}
