import {
  Component,
  OnInit,
  ChangeDetectorRef,
  PLATFORM_ID,
  TransferState,
  afterNextRender,
  inject,
  makeStateKey,
} from '@angular/core';
import { CommonModule, isPlatformServer } from '@angular/common';
import { Request } from '../services/request';
import { AnimeBlock } from '../anime-block/anime-block';
import { Topbar } from '../topbar/topbar';
import { DeviceService } from '../services/device';

const CALENDAR_DAY_STATE_KEY = makeStateKey<number>('calendar-day');

@Component({
  selector: 'app-calendar',
  imports: [CommonModule, AnimeBlock, Topbar],
  templateUrl: './calendar.html',
  styleUrl: './calendar.css',
})
export class Calendar implements OnInit {
  calendarData: any;
  days: string[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  currentDay: string = 'Monday';
  currentPage: number = 1;
  loading: boolean = false;
  cooldown: number = 10000;
  isMobile: boolean = false;

  time: number = 0;
  interval: any;

  showLocalTimes: boolean = false;
  private initialDayIndex: number = new Date().getDay();

  private readonly platformId = inject(PLATFORM_ID);
  private readonly transferState = inject(TransferState);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly device = inject(DeviceService);
  private readonly api = inject(Request);

  constructor() {
    this.isMobile = this.device.isMobile;

    afterNextRender(() => {
      this.showLocalTimes = true;

      const localDayIndex = new Date().getDay();
      if (localDayIndex !== this.initialDayIndex) {
        this.initCalendarData(this.days[localDayIndex]);
      }

      this.cdr.detectChanges();
    });
  }

  initCalendarData(day: string) {
    this.loading = true;
    this.currentPage = 1;
    this.currentDay = day;
    this.calendarData = [];
    this.api.getSchedules(day, this.currentPage.toString()).subscribe({
      next: (response: any) => {
        this.calendarData = response;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.calendarData = { data: [], pagination: null };
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  getLocalBroadcast(broadcast: any): { time: string; day: string } | null {
    if (!broadcast?.time) {
      return null;
    }

    const jstDateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    const localDate = new Date(`${jstDateStr}T${broadcast.time}:00+09:00`);

    return {
      time: localDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      day: localDate.toLocaleDateString('en-US', { weekday: 'long' }),
    };
  }

  loadMoreData() {
    let page = this.currentPage + 1;
    this.api.getSchedules(this.currentDay, page.toString()).subscribe({
      next: (response: any) => {
        if (this.calendarData && Array.isArray(this.calendarData.data)) {
          this.calendarData.pagination = response.pagination;
          this.calendarData.data = this.calendarData.data.concat(response.data);
          this.currentPage = page;
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error(err);
      },
    });
  }

  ngOnInit(): void {
    const dayIndex = isPlatformServer(this.platformId)
      ? new Date().getDay()
      : this.transferState.get(CALENDAR_DAY_STATE_KEY, new Date().getDay());

    if (isPlatformServer(this.platformId)) {
      this.transferState.set(CALENDAR_DAY_STATE_KEY, dayIndex);
    }

    this.initialDayIndex = dayIndex;
    this.initCalendarData(this.days[dayIndex]);
  }
}
