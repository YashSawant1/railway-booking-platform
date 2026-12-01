import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TrackingService {
  constructor(private config: ConfigService) {}
  async status(trainNumber: string, date: string) {
    const key = this.config.get<string>('RAILRADAR_API_KEY');
    const base = this.config.get<string>('RAILRADAR_BASE_URL', 'https://api.railradar.in');
    if (key) {
      // Provider endpoint is intentionally isolated here; confirm the endpoint and auth header
      // against the API account's current documentation before enabling live production traffic.
      const response = await fetch(`${base}/v1/trains/${encodeURIComponent(trainNumber)}/status?date=${encodeURIComponent(date)}`, {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`Tracking provider returned ${response.status}`);
      return { source: 'RAILRADAR', live: true, data: await response.json() };
    }
    return {
      source: 'DEMO',
      live: false,
      message: 'Configure RAILRADAR_API_KEY and verify the current provider endpoint to enable live tracking.',
      trainNumber, journeyDate: date,
      status: 'Tracking data unavailable in demo mode',
    };
  }
}
