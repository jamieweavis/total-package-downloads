import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DownloadDay } from '../src/utils';
import {
  calculateTotalDownloads,
  calculateYearRange,
  fetchDownloadRange,
  fetchPackagePublishDate,
  fetchWithRetry,
  generateDateRanges,
  generateYearsToFetch,
  groupDownloadsByYear,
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

  describe(calculateYearRange.name, () => {
    it('should calculate correct year range for recent package', () => {
      const publishDate = new Date('2023-06-15');
      const currentYear = new Date().getFullYear();
      const result = calculateYearRange(publishDate);

      expect(result.fromYear).toBe(2023);
      expect(result.toYear).toBe(currentYear);
    });

    it('should use minimum year for old packages', () => {
      const publishDate = new Date('2005-01-01');
      const currentYear = new Date().getFullYear();
      const result = calculateYearRange(publishDate);

      expect(result.fromYear).toBe(2015);
      expect(result.toYear).toBe(currentYear);
    });

    it('should handle edge case of exactly 2015', () => {
      const publishDate = new Date('2015-01-01');
      const currentYear = new Date().getFullYear();
      const result = calculateYearRange(publishDate);

      expect(result.fromYear).toBe(2015);
      expect(result.toYear).toBe(currentYear);
    });
  });

  describe(generateYearsToFetch.name, () => {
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

  describe(processDownloadData.name, () => {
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

  describe(calculateTotalDownloads.name, () => {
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

  describe(fetchPackagePublishDate.name, () => {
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

  describe(generateDateRanges.name, () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-26T12:00:00Z'));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('should cover every day in ranges of 18 months or less', () => {
      expect(generateDateRanges(2023, 2026)).toEqual([
        { from: '2023-01-01', to: '2024-06-30' },
        { from: '2024-07-01', to: '2025-12-31' },
        { from: '2026-01-01', to: '2026-12-26' },
      ]);
    });

    it('should not request ranges that start in the future', () => {
      vi.setSystemTime(new Date('2026-03-01T12:00:00Z'));

      expect(generateDateRanges(2025, 2026)).toEqual([
        { from: '2025-01-01', to: '2026-03-01' },
      ]);
    });
  });

  describe(groupDownloadsByYear.name, () => {
    it('should split days that span two years', () => {
      const downloads = [
        { downloads: 100, day: '2023-12-31' },
        { downloads: 200, day: '2024-01-01' },
        { downloads: 300, day: '2024-01-02' },
      ];

      expect(groupDownloadsByYear(downloads, [2023, 2024, 2025])).toEqual([
        { year: 2023, downloads: 100, daysWithData: 1 },
        { year: 2024, downloads: 500, daysWithData: 2 },
        { year: 2025, downloads: 0, daysWithData: 0 },
      ]);
    });
  });

  describe(fetchWithRetry.name, () => {
    const tooManyRequests = { ok: false, status: 429 } as Response;

    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('should wait and retry when npm is rate limiting', async () => {
      const mockFetch = global.fetch as ReturnType<typeof vi.fn>;
      mockFetch
        .mockResolvedValueOnce(tooManyRequests)
        .mockResolvedValueOnce(tooManyRequests)
        .mockResolvedValueOnce(createMockResponse({}));

      const promise = fetchWithRetry('https://example.com');
      await vi.runAllTimersAsync();

      expect((await promise).status).toBe(200);
      expect(fetch).toHaveBeenCalledTimes(3);
    });

    it('should give up after the last retry', async () => {
      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
        tooManyRequests,
      );

      const promise = fetchWithRetry('https://example.com');
      await vi.runAllTimersAsync();

      expect((await promise).status).toBe(429);
      expect(fetch).toHaveBeenCalledTimes(6);
    });
  });

  describe(fetchDownloadRange.name, () => {
    const dateRange = { from: '2023-01-01', to: '2024-06-30' };

    it('should fetch daily downloads successfully', async () => {
      const downloads = [
        { downloads: 100, day: '2023-01-01' },
        { downloads: 200, day: '2023-01-02' },
      ];
      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
        createMockResponse({ downloads }),
      );

      expect(await fetchDownloadRange(dateRange, 'lodash')).toEqual(downloads);
      expect(fetch).toHaveBeenCalledWith(
        'https://api.npmjs.org/downloads/range/2023-01-01:2024-06-30/lodash',
      );
    });

    it('should throw an error for failed requests', async () => {
      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      } as Response);

      await expect(fetchDownloadRange(dateRange, 'lodash')).rejects.toThrow(
        'Failed to fetch download stats from 2023-01-01 to 2024-06-30: 500 Internal Server Error',
      );
    });
  });
});
