import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AnimeBlock } from '../anime-block/anime-block';
import { Request } from '../services/request';
import { Topbar } from '../topbar/topbar';
import { CommonModule } from '@angular/common';
import { DeviceService } from '../services/device';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-anime',
  imports: [AnimeBlock, Topbar, CommonModule],
  templateUrl: './anime.html',
  styleUrl: './anime.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Anime implements OnInit {
  isAnime: boolean = false;
  data: any;
  currentPath: string = '';
  paginationData: any;
  currentPage: number = 1;
  loading: boolean = true;
  isMobile: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private api: Request,
    private cdr: ChangeDetectorRef,
    private deviceService: DeviceService,
  ) {
    this.isMobile = this.deviceService.isMobile;
  }

  onNextPage() {
    if (this.paginationData?.last_visible_page > this.currentPage) {
      this.currentPage += 1;
      this.loadPage();
    }
    this.cdr.detectChanges();
  }

  onPreviousPage() {
    if (this.currentPage > 1) {
      this.currentPage -= 1;
      this.loadPage();
    }
    this.cdr.detectChanges();
  }

  private loadPage() {
    if (this.isAnime) {
      this.initAnimeData();
    } else {
      this.initMangaData();
    }
  }

  private loadData(request$: Observable<any>) {
    this.loading = true;
    request$.subscribe({
      next: (response: any) => {
        this.data = response.data;
        this.paginationData = response.pagination;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.data = [];
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  initMangaData() {
    if (this.currentPath === 'trending') {
      this.loadData(this.api.getTopManga('21', 'manga', 'bypopularity', this.currentPage));
    } else if (this.currentPath === 'upcoming') {
      this.loadData(this.api.getUpcomingManga('21', this.currentPage));
    } else if (this.currentPath === 'complete') {
      this.loadData(this.api.getCompleteManga('21', this.currentPage));
    }
  }

  initAnimeData() {
    if (this.currentPath === 'trending') {
      this.loadData(this.api.getTopAnime('', 'bypopularity', '21', this.currentPage));
    } else if (this.currentPath === 'airing') {
      this.loadData(this.api.getAiringAnime('21', this.currentPage));
    } else if (this.currentPath === 'upcoming') {
      this.loadData(this.api.getUpcomingAnime('21', this.currentPage));
    }
  }

  ngOnInit() {
    const path = this.route.snapshot.url.map((segment) => segment.path).join('/');
    const [section, currentPath] = path.split('/');
    this.isAnime = section === 'anime';
    this.currentPath = currentPath ?? '';
    this.loadPage();
  }
}
