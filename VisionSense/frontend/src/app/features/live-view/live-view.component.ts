import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

interface CameraFeed {
  id: number;
  name: string;
  location: string;
  status: 'Online' | 'Maintenance';
  fps: number;
  detections: number;
  timestamp: string;
}

@Component({
  selector: 'app-live-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './live-view.component.html',
  styleUrl: './live-view.component.css',
})
export class LiveViewComponent implements OnInit, OnDestroy {
  ws: WebSocket | null = null;
  latestFrame: string = '';
  isConnected: boolean = false;

  // 4 Camera Grid
  cameras: CameraFeed[] = [
    { id: 1, name: 'CAM-01', location: 'Entrance Hall', status: 'Online', fps: 30, detections: 45, timestamp: '' },
    { id: 2, name: 'CAM-02', location: 'Main Floor', status: 'Online', fps: 30, detections: 78, timestamp: '' },
    { id: 3, name: 'CAM-03', location: 'Checkout Area', status: 'Online', fps: 30, detections: 92, timestamp: '' },
    { id: 4, name: 'CAM-04', location: 'Back Section', status: 'Maintenance', fps: 0, detections: 0, timestamp: '' },
  ];

  // Zoom modal state
  zoomedCamera: CameraFeed | null = null;

  private timestampInterval: any;

  ngOnInit() {
    this.connectWebSocket();
    this.updateTimestamps();
    this.timestampInterval = setInterval(() => this.updateTimestamps(), 1000);
  }

  ngOnDestroy() {
    if (this.ws) {
      this.ws.close();
    }
    if (this.timestampInterval) {
      clearInterval(this.timestampInterval);
    }
  }

  connectWebSocket() {
    this.ws = new WebSocket('ws://127.0.0.1:8000/ws/live-feed');

    this.ws.onopen = () => {
      console.log('Connected to CV Engine WebSocket');
      this.isConnected = true;
    };

    this.ws.onmessage = (event) => {
      this.latestFrame = event.data;
    };

    this.ws.onclose = () => {
      console.log('WebSocket Connection Closed');
      this.isConnected = false;
      setTimeout(() => this.connectWebSocket(), 3000);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket Error:', error);
      this.isConnected = false;
    };
  }

  updateTimestamps() {
    const now = new Date();
    // Each camera gets a slightly different timestamp to simulate separate feeds
    const offsets = [0, -2, -5, 0]; // seconds offset per camera
    this.cameras.forEach((cam, i) => {
      const t = new Date(now.getTime() + offsets[i] * 1000);
      cam.timestamp = t.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    });
    // Simulate fluctuating detections for active cameras
    this.cameras.filter(c => c.status === 'Online').forEach(cam => {
      cam.detections = Math.max(0, cam.detections + Math.floor(Math.random() * 5) - 2);
    });
  }

  openZoom(cam: CameraFeed) {
    if (cam.status === 'Online') {
      this.zoomedCamera = cam;
    }
  }

  closeZoom() {
    this.zoomedCamera = null;
  }

  get activeCameras(): number {
    return this.cameras.filter(c => c.status === 'Online').length;
  }
}
