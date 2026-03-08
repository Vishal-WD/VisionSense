import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, NgChartsModule],
  templateUrl: './analytics.component.html',
})
export class AnalyticsComponent implements OnInit {
  private http = inject(HttpClient);

  summary: any = { total_visitors: 0, active_now: 0, avg_dwell: '0s', peak_hour: 'N/A' };

  // 1. Visitor Traffic (Line Chart)
  public lineChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { 
        x: { grid: { display: false }, ticks: { color: '#64748b' } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { color: '#64748b' } }
    },
    plugins: { legend: { display: false } }
  };
  public lineChartData: ChartData<'line'> = {
    labels: ['9AM', '10AM', '11AM', '12PM', '1PM', '2PM', '3PM', '4PM', '5PM'],
    datasets: [{
      data: [40, 75, 120, 95, 110, 135, 155, 125, 95],
      borderColor: '#FFCC00',
      backgroundColor: 'rgba(255, 204, 0, 0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: '#FFCC00'
    }]
  };

  // 2. Zone Distribution (Pie Chart)
  public pieChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'right', labels: { color: '#334155', font: { size: 11, weight: 'bold' } } } }
  };
  public pieChartData: ChartData<'pie'> = {
    labels: ['Entrance', 'Large Slabs', 'Small Tiles', 'Checkout'],
    datasets: [{
      data: [29, 25, 19, 27],
      backgroundColor: ['#FFCC00', '#288840', '#FED94B', '#10b981'],
      borderWidth: 0
    }]
  };

  // 3. Average Engagement Time (Bar Chart)
  public barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
        x: { grid: { display: false }, ticks: { color: '#64748b' } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { color: '#64748b' } }
    },
    plugins: { legend: { display: false } }
  };
  public barChartData: ChartData<'bar'> = {
    labels: ['Zone A', 'Zone B', 'Zone C', 'Zone D', 'Zone E'],
    datasets: [{
      data: [240, 180, 320, 210, 280],
      backgroundColor: '#288840',
      borderRadius: 8
    }]
  };

  ngOnInit() {
    this.fetchData();
    setInterval(() => this.fetchData(), 5000);
  }

  fetchData() {
    // 1. Summary
    this.http.get<any>('http://localhost:8000/api/analytics/summary').subscribe(data => {
      this.summary = {
          total_visitors: data.total_visitors,
          active_now: data.active_now,
          avg_dwell: `${Math.round(data.average_dwell_time_seconds || 0)}s`,
          peak_hour: data.peak_hour
      };
    });

    // 2. Traffic History
    this.http.get<any>('http://localhost:8000/api/analytics/traffic-history').subscribe(data => {
        this.lineChartData.labels = data.labels;
        this.lineChartData.datasets[0].data = data.data;
        this.lineChartData = { ...this.lineChartData };
    });

    // 3. Zone Distribution
    this.http.get<any[]>('http://localhost:8000/api/analytics/zone-popularity').subscribe(data => {
        this.pieChartData.labels = data.map(d => d.zone.replace('_', ' '));
        this.pieChartData.datasets[0].data = data.map(d => d.visits);
        this.pieChartData = { ...this.pieChartData };
    });

    // 4. Zone Engagement
    this.http.get<any[]>('http://localhost:8000/api/analytics/zone-engagement').subscribe(data => {
        this.barChartData.labels = data.map(d => d.zone);
        this.barChartData.datasets[0].data = data.map(d => d.avg_dwell);
        this.barChartData = { ...this.barChartData };
    });
  }
}
