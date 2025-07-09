import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('fetchPackagePublishDate', () => {
  it('should throw error for non-404 fetch failure', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    } as Response);

    await expect(fetchPackagePublishDate('some-package')).rejects.toThrow(
      'Failed to fetch package "some-package": 500 Internal Server Error',
    );
  });
});

import type { DownloadDay } from '../src/utils';
import {
  calculateTotalDownloads,
  calculateYearRange,
  fetchPackagePublishDate,
  fetchYearlyPackageDownloads,
  generateYearsToFetch,
  processDownloadData,
} from '../src/utils';

global.fetch = vi.fn();

const createMockResponse = (data: unknown, ok = true): Response =>
  ({
    ok,
    status: ok ? 200 : 404,
    statusText: ok ? 'OK' : 'Not Found',
    json: async () => data,
  }) as Response;

describe('npm-download-stats utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as ReturnType<typeof vi.fn>).mockReset();
  });

  describe('calculateYearRange', () => {
    it('should calculate correct year range for recent package', () => {
      const publishDate = new Date('2023-06-15');
      const currentYear = new Date().getFullYear();
      const result = calculateYearRange(publishDate);

      expect(result.startYear).toBe(2023);
      expect(result.endYear).toBe(currentYear);
    });

    it('should use minimum year for old packages', () => {
      const publishDate = new Date('2005-01-01');
      const currentYear = new Date().getFullYear();
      const result = calculateYearRange(publishDate);

      expect(result.startYear).toBe(2010);
      expect(result.endYear).toBe(currentYear);
    });

    it('should handle edge case of exactly 2010', () => {
      const publishDate = new Date('2010-01-01');
      const currentYear = new Date().getFullYear();
      const result = calculateYearRange(publishDate);

      expect(result.startYear).toBe(2010);
      expect(result.endYear).toBe(currentYear);
    });
  });

  describe('generateYearsToFetch', () => {
    it('should generate correct year array', () => {
      expect(generateYearsToFetch(2020, 2023)).toEqual([
        2020, 2021, 2022, 2023,
      ]);
      expect(generateYearsToFetch(2023, 2023)).toEqual([2023]);
    });

    it('should handle single year range', () => {
      expect(generateYearsToFetch(2024, 2024)).toEqual([2024]);
    });
  });

  describe('processDownloadData', () => {
    it('should process download data correctly', () => {
      const downloads = [
        { downloads: 100, day: '2023-01-01' },
        { downloads: 200, day: '2023-01-02' },
        { downloads: 150, day: '2023-01-03' },
      ];

      const result = processDownloadData(downloads);

      expect(result.totalDownloads).toBe(450);
      expect(result.daysWithData).toBe(3);
    });

    it('should handle empty downloads array', () => {
      const result = processDownloadData([]);

      expect(result.totalDownloads).toBe(0);
      expect(result.daysWithData).toBe(0);
    });

    it('should handle null/undefined downloads', () => {
      const result = processDownloadData(null as unknown as DownloadDay[]);

      expect(result.totalDownloads).toBe(0);
      expect(result.daysWithData).toBe(0);
    });
  });

  describe('aggregateYearlyData', () => {
    it('should aggregate yearly data correctly', () => {
      const yearlyResults = [
        { year: 2023, downloads: 1000, daysWithData: 365 },
        { year: 2024, downloads: 2000, daysWithData: 366 },
      ];

      const result = calculateTotalDownloads(yearlyResults, 2023, 2024);

      expect(result.downloads).toBe(3000);
      expect(result.years[2023]).toEqual({
        year: 2023,
        downloads: 1000,
        daysWithData: 365,
      });
      expect(result.years[2024]).toEqual({
        year: 2024,
        downloads: 2000,
        daysWithData: 366,
      });
    });

    it('should handle single year data', () => {
      const yearlyResults = [{ year: 2023, downloads: 500, daysWithData: 100 }];

      const result = calculateTotalDownloads(yearlyResults, 2023, 2023);

      expect(result.downloads).toBe(500);
      expect(result.years[2023]).toEqual({
        year: 2023,
        downloads: 500,
        daysWithData: 100,
      });
    });
  });

  describe('getPackagePublishDate', () => {
    it('should return package publish date', async () => {
      const mockData = {
        name: 'lodash',
        time: { created: '2023-06-15T10:30:00.000Z' },
      };

      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
        createMockResponse(mockData),
      );

      const result = await fetchPackagePublishDate('lodash');

      expect(result).toEqual(new Date('2023-06-15T10:30:00.000Z'));
    });
  });

  describe('fetchYearlyDownloads', () => {
    it('should fetch yearly downloads successfully', async () => {
      const mockData = {
        downloads: [
          { downloads: 100, day: '2023-01-01' },
          { downloads: 200, day: '2023-01-02' },
        ],
      };

      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
        createMockResponse(mockData),
      );

      const result = await fetchYearlyPackageDownloads(2023, 'lodash');

      expect(result).toEqual({
        year: 2023,
        downloads: 300,
        daysWithData: 2,
      });
      expect(fetch).toHaveBeenCalledWith(
        'https://api.npmjs.org/downloads/range/2023-01-01:2023-12-31/lodash',
      );
    });

    it('should throw DownloadFetchError for failed requests', async () => {
      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      } as Response);

      await expect(fetchYearlyPackageDownloads(2023, 'lodash')).rejects.toThrow(
        'Failed to fetch download stats for year 2023: 500 Internal Server Error',
      );
    });
  });
});
