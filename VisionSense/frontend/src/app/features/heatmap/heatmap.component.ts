import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-heatmap',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './heatmap.component.html',
})
export class HeatmapComponent implements OnInit {
  private http = inject(HttpClient);

  zones = [
    { id: 'A', name: 'GVT Gallery', visits: 0, intensity: 0 },
    { id: 'B', name: 'Ceramic Studio', visits: 0, intensity: 0 },
    { id: 'C', name: 'Wall Decor', visits: 0, intensity: 0 },
    { id: 'D', name: 'Executive Lounge', visits: 0, intensity: 0 },
    { id: 'E', name: 'Grand Entrance', visits: 0, intensity: 0 },
    { id: 'F', name: 'Customer Service', visits: 0, intensity: 0 },
    { id: 'G', name: 'Modern Living', visits: 0, intensity: 0 },
    { id: 'H', name: 'Bathroom Tiles', visits: 0, intensity: 0 },
    { id: 'I', name: 'Exterior Slabs', visits: 0, intensity: 0 },
  ];

  selectedZone: any = null;

  ngOnInit() {
    this.refreshData();
    setInterval(() => this.refreshData(), 5000);
  }

  refreshData() {
    this.http.get<any[]>('http://localhost:8000/api/analytics/zone-popularity').subscribe(data => {
        // Create a map for quick lookup
        const popularityMap = new Map(data.map(d => [d.zone, d.visits]));
        
        // Define mapping from component zones to backend zones
        const mapping: { [key: string]: string } = {
            'A': 'Large_Slabs',
            'B': 'Small_Tiles',
            'C': 'Wall_Decor',
            'D': 'Entrance',
            'E': 'Central_Aisle',
            'F': 'Checkout_Area',
            'G': 'Modern_Living',
            'H': 'Bathroom_Tiles',
            'I': 'Exterior_Slabs'
        };

        const maxVisits = Math.max(...data.map(d => d.visits), 1);

        this.zones.forEach(z => {
            const backendZoneName = mapping[z.id];
            z.visits = popularityMap.get(backendZoneName) || 0;
            z.intensity = Math.min(100, (z.visits / maxVisits) * 100);
        });
    });
  }

  getIntensityClass(intensity: number) {
    if (intensity > 80) return 'bg-red-500 shadow-red-500/50';
    if (intensity > 40) return 'bg-orient-orange shadow-orient-orange/50';
    return 'bg-blue-400 shadow-blue-400/50';
  }

  getGlowClass(intensity: number) {
    if (intensity > 80) return 'bg-red-500/20';
    if (intensity > 40) return 'bg-orient-orange/20';
    return 'bg-blue-400/20';
  }
}
