import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { LiveViewComponent } from '../live-view/live-view.component';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [CommonModule, LiveViewComponent],
  templateUrl: './overview.component.html',
})
export class OverviewComponent implements OnInit {
  private http = inject(HttpClient);
  
  stats = {
    camerasActive: '3/4',
    accuracy: '98.5%',
    uptime: '14d 6h'
  };

  recentActivity: any[] = [];

  cameras = [
    { name: 'Entrance Camera', fps: 30, detections: 45, status: 'Online' },
    { name: 'Main Floor', fps: 30, detections: 78, status: 'Online' },
    { name: 'Checkout Area', fps: 30, detections: 92, status: 'Online' },
    { name: 'Back Section', fps: 0, detections: 0, status: 'Maintenance' },
  ];

  summary: any = { active_now: 0 };

  // Live Feed Modal State
  isLiveModalOpen = false;
  selectedCamera: any = null;

  openLiveFeed(camera: any) {
    // Only open if the camera is online
    if (camera.status === 'Online') {
      this.selectedCamera = camera;
      this.isLiveModalOpen = true;
    }
  }

  closeLiveFeed() {
    this.isLiveModalOpen = false;
    setTimeout(() => this.selectedCamera = null, 300); // clear after animation
  }

  ngOnInit() {
    this.loadData();
    setInterval(() => this.loadData(), 5000);
  }

  loadData() {
    // Fetch Summary for active_now
    this.http.get<any>('http://localhost:8000/api/analytics/summary').subscribe(data => {
      this.summary = data;
    });

    // Fetch Raw Data for recent activity
    this.http.get<any[]>('http://localhost:8000/api/analytics/raw-data').subscribe(data => {
      this.recentActivity = data.slice(0, 5).map(s => ({
        type: s.sentiment === 'happy' ? 'visitor' : s.dwell_time > 60 ? 'alert' : 'system',
        message: `${s.sentiment ? s.sentiment.charAt(0).toUpperCase() + s.sentiment.slice(1) : 'Visitor'} detected in ${s.zone.replace('_', ' ')}`,
        time: this.formatTime(s.start_time),
        icon: s.sentiment ? 'user' : 'check'
      }));
    });
  }

  formatTime(isoString: string) {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.round(diffMs / 60000);
    return diffMin <= 0 ? 'Just now' : `${diffMin} min ago`;
  }
}
