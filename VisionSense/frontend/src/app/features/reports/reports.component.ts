import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reports.component.html',
})
export class ReportsComponent implements OnInit {
  private http = inject(HttpClient);
  sessions: any[] = [];
  isLoading = true;

  ngOnInit() {
    this.fetchReportData();
  }

  fetchReportData() {
    this.isLoading = true;
    this.http.get<any[]>('http://localhost:8000/api/analytics/raw-data').subscribe({
      next: (data) => {
        this.sessions = data;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  exportToCSV() {
    if (this.sessions.length === 0) return;

    const headers = ['ID', 'Visitor ID', 'Zone', 'Start Time', 'Dwell Time (s)', 'Sentiment', 'Interest Score'];
    const csvRows = [
      headers.join(','),
      ...this.sessions.map(s => [
        s.id,
        s.visitor_id,
        s.zone,
        s.start_time,
        s.dwell_time,
        s.sentiment || 'N/A',
        s.score || 'N/A'
      ].join(','))
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VisionSense_Report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }
}
