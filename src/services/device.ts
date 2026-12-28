import { Injectable, PLATFORM_ID, REQUEST, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DeviceDetectorService } from 'ngx-device-detector';

@Injectable({
  providedIn: 'root',
})
export class DeviceService {
  private readonly detector = inject(DeviceDetectorService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly request = inject(REQUEST, { optional: true });

  readonly isMobile: boolean;

  constructor() {
    const userAgent = isPlatformBrowser(this.platformId)
      ? typeof navigator !== 'undefined'
        ? navigator.userAgent
        : ''
      : (this.request?.headers.get('user-agent') ?? '');

    this.isMobile = userAgent ? this.detector.isMobile(userAgent) : false;
  }
}
