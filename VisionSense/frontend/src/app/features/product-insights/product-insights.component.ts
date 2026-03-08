import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { NgChartsModule } from 'ng2-charts';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';

@Component({
  selector: 'app-product-insights',
  standalone: true,
  imports: [CommonModule, NgChartsModule],
  templateUrl: './product-insights.component.html'
})
export class ProductInsightsComponent implements OnInit {
  private http = inject(HttpClient);

  public chartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: { 
        title: { display: false },
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { color: '#64748b', font: { size: 11, weight: 'bold' } }
      },
      y: { 
        title: { display: true, text: 'INTEREST INDEX', color: '#64748b', font: { size: 10, weight: 'bold' } },
        min: 0,
        max: 100,
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { color: '#64748b' }
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1e293b',
        titleFont: { size: 13 },
        bodyFont: { size: 15, weight: 'bold' },
        padding: 12,
        borderColor: 'rgba(255, 204, 0, 0.4)',
        borderWidth: 1,
        callbacks: {
          label: (context: any) => ` Interest Score: ${context.raw}%`
        }
      }
    }
  };

  public chartType: ChartType = 'bar';
  public chartData: ChartData<'bar'> = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: '#FFCC00',
      hoverBackgroundColor: '#FED94B',
      borderRadius: 8,
      barThickness: 40
    }]
  };

  ngOnInit() {
    this.fetchInsights();
    setInterval(() => this.fetchInsights(), 5000);
  }

  fetchInsights() {
    this.http.get<any[]>('http://localhost:8000/api/analytics/sentiment-trend').subscribe(data => {
      this.chartData.labels = data.map(d => d.zone.replace('_', ' '));
      this.chartData.datasets[0].data = data.map(d => d.average_interest);
      this.chartData = { ...this.chartData };
    });
  }
}
