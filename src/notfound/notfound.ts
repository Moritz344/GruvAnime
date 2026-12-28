import { Component, RESPONSE_INIT, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-notfound',
  imports: [CommonModule, RouterModule],
  templateUrl: './notfound.html',
  styleUrl: './notfound.css',
})
export class NotFound {
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });

  constructor() {
    if (this.responseInit) {
      this.responseInit.status = 404;
    }
  }
}
