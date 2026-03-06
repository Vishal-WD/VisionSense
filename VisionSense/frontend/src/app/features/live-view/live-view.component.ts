import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-live-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './live-view.component.html',
})
export class LiveViewComponent implements OnInit, OnDestroy {
  ws: WebSocket | null = null;
  latestFrame: string = '';
  isConnected: boolean = false;

  ngOnInit() {
    this.connectWebSocket();
  }

  ngOnDestroy() {
    if (this.ws) {
      this.ws.close();
    }
  }

  connectWebSocket() {
    // Connect to the FastAPI backend running locally
    // Connect to the FastAPI backend running locally
    this.ws = new WebSocket('ws://127.0.0.1:8000/ws/live-feed');

    this.ws.onopen = () => {
      console.log('Connected to CV Engine WebSocket');
      this.isConnected = true;
    };

    this.ws.onmessage = (event) => {
      // The backend yields base64 encoded JPG frames
      this.latestFrame = event.data;
    };

    this.ws.onclose = () => {
      console.log('WebSocket Connection Closed');
      this.isConnected = false;
      // Attempt reconnect every 3 seconds if backend drops
      setTimeout(() => this.connectWebSocket(), 3000);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket Error:', error);
      this.isConnected = false;
    };
  }
}
