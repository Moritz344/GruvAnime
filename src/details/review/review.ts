import { Component, Input, OnInit } from '@angular/core';
import { DeviceService } from '../../services/device';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-review',
  imports: [CommonModule],
  templateUrl: './review.html',
  styleUrl: './review.css',
})
export class Review implements OnInit {
  @Input() data: any;

  reviewText: string = '';
  showMoreText: boolean = false;
  currentSelectedReview: any;
  isMobile: boolean = false;

  constructor(private device: DeviceService) {
    this.isMobile = this.device.isMobile;
  }

  ngOnInit(): void {
    this.reviewText = this.data.review;
  }
}
