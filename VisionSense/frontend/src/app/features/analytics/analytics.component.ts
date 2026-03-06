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
  
  // KPI Metrics
  summary = {
    total_visitors: 0,
    average_dwell_time_seconds: 0
  };

  // Section Popularity Bar Chart Data
  public barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    scales: {
        y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#aaa' } },
        x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#aaa' } }
    },
    plugins: {
      legend: { labels: { color: 'white' } }
    }
  };
  public barChartType: ChartType = 'bar';
  public barChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [{ data: [], label: 'Number of Visits', backgroundColor: '#F26522', borderRadius: 8 }]
  };

  // Sentiment Trend Pie Chart
  public pieChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    plugins: {
      legend: { position: 'right', labels: { color: 'white' } }
    }
  };
  public pieChartData: ChartData<'pie'> = {
    labels: [],
    datasets: [{ data: [], backgroundColor: ['#F26522', '#6b7280', '#10b981', '#3b82f6'] }]
  };
  public pieChartType: ChartType = 'pie';

  ngOnInit() {
    this.fetchAnalytics();
    // Poll for live data every 5 seconds
    setInterval(() => {
      this.fetchAnalytics();
    }, 5000);
  }

  fetchAnalytics() {
    // 1. Fetch Top KPIs
    this.http.get<any>('http://localhost:8000/api/analytics/summary').subscribe(data => {
      this.summary = data;
    });

    // 2. Fetch Zone Popularity
    this.http.get<any[]>('http://localhost:8000/api/analytics/zone-popularity').subscribe(data => {
      this.barChartData.labels = data.map(d => d.zone.replace('_', ' '));
      this.barChartData.datasets[0].data = data.map(d => d.visits);
      
      // Force chart update reference
      this.barChartData = {...this.barChartData};
    });

    // 3. Fetch Sentiment Average (Mocking formatting for Pie)
    this.http.get<any[]>('http://localhost:8000/api/analytics/sentiment-trend').subscribe(data => {
        if(data.length > 0) {
            this.pieChartData.labels = data.map(d => d.zone.replace('_', ' '));
            this.pieChartData.datasets[0].data = data.map(d => d.average_interest);
            this.pieChartData = {...this.pieChartData};
        }
    });
  }
}
