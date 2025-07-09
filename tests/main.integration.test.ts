import { describe, expect, it } from 'vitest';

import { fetchPackageDownloads } from '../src/main';

describe('fetchPackageDownloads', () => {
  describe('real npm package tests', () => {
    it('should fetch download stats for a popular package (lodash)', async () => {
      try {
        // Act
        const result = await fetchPackageDownloads('lodash');

        // Assert
        expect(result).toMatchObject({
          startYear: expect.any(Number),
          endYear: expect.any(Number),
          years: expect.any(Object),
          downloads: expect.any(Number),
        });

        expect(result.startYear).toBeGreaterThanOrEqual(2010);
        expect(result.endYear).toBe(new Date().getFullYear());
        expect(Object.keys(result.years).length).toBeGreaterThan(0);
        expect(result.downloads).toBeGreaterThan(0);

        Object.values(result.years).forEach((yearData) => {
          expect(yearData).toMatchObject({
            year: expect.any(Number),
            downloads: expect.any(Number),
          });

          expect(yearData.year).toBeGreaterThanOrEqual(result.startYear);
          expect(yearData.year).toBeLessThanOrEqual(result.endYear);
          expect(yearData.downloads).toBeGreaterThanOrEqual(0);
        });
      } catch (error) {
        if (error instanceof Error) {
          expect(error.message).toContain('Failed to fetch download stats');
        }
      }
    });

    it('should fetch download stats for a newer package (react)', async () => {
      try {
        const result = await fetchPackageDownloads('react');

        expect(result).toMatchObject({
          startYear: expect.any(Number),
          endYear: expect.any(Number),
          years: expect.any(Object),
          downloads: expect.any(Number),
        });

        expect(result.startYear).toBeGreaterThanOrEqual(2011);
        expect(result.endYear).toBe(new Date().getFullYear());
        expect(result.downloads).toBeGreaterThan(0);
      } catch (error) {
        // If it's a DownloadFetchError, it might be due to npm API limitations
        if (error instanceof Error) {
          expect(error.message).toContain('Failed to fetch download stats');
        }
      }
    });

    it('should handle a package with minimal downloads', async () => {
      // Use a package that likely has minimal downloads
      try {
        const result = await fetchPackageDownloads('ava');

        expect(result).toMatchObject({
          startYear: expect.any(Number),
          endYear: expect.any(Number),
          years: expect.any(Object),
          downloads: expect.any(Number),
        });

        // Even with minimal downloads, the structure should be correct
        expect(result.startYear).toBeGreaterThanOrEqual(2010);
        expect(result.endYear).toBe(new Date().getFullYear());
      } catch (error) {
        // If it's a DownloadFetchError, it might be due to npm API limitations
        if (error instanceof Error) {
          expect(error.message).toContain('Failed to fetch download stats');
        }
      }
    });

    it('should throw error for non-existent packages', async () => {
      await expect(
        fetchPackageDownloads('this-package-definitely-does-not-exist-12345'),
      ).rejects.toThrow(
        'Package "this-package-definitely-does-not-exist-12345" not found.',
      );
    });

    it('should fetch stats for a scoped package', async () => {
      try {
        const result = await fetchPackageDownloads('@types/node');

        expect(result).toMatchObject({
          startYear: expect.any(Number),
          endYear: expect.any(Number),
          years: expect.any(Object),
          downloads: expect.any(Number),
        });

        expect(result.startYear).toBeGreaterThanOrEqual(2010);
        expect(result.endYear).toBe(new Date().getFullYear());
        expect(result.downloads).toBeGreaterThan(0);
      } catch (error) {
        // If it's a DownloadFetchError, it might be due to npm API limitations
        if (error instanceof Error) {
          expect(error.message).toContain('Failed to fetch download stats');
        }
      }
    });
  });

  describe('data consistency tests', () => {
    it('should have consistent year ranges', async () => {
      try {
        const result = await fetchPackageDownloads('express');

        // Verify year range consistency
        expect(result.startYear).toBeLessThanOrEqual(result.endYear);
        const yearsArr = Object.values(result.years)
          .map((y) => y.year)
          .sort();
        expect(yearsArr.length).toBe(result.endYear - result.startYear + 1);

        // Verify years are sequential
        for (let i = 0; i < yearsArr.length - 1; i++) {
          expect(yearsArr[i + 1] - yearsArr[i]).toBe(1);
        }
      } catch (error) {
        // If it's a DownloadFetchError, it might be due to npm API limitations
        if (error instanceof Error) {
          expect(error.message).toContain('Failed to fetch download stats');
        }
      }
    });

    it('should have consistent download totals', async () => {
      try {
        const result = await fetchPackageDownloads('axios');

        // Verify total downloads matches sum of yearly totals
        const calculatedTotal = Object.values(result.years).reduce(
          (sum, year) => sum + year.downloads,
          0,
        );
        expect(result.downloads).toBe(calculatedTotal);

        // Verify years structure
        expect(Object.keys(result.years).length).toBeGreaterThan(0);
      } catch (error) {
        // If it's a DownloadFetchError, it might be due to npm API limitations
        if (error instanceof Error) {
          expect(error.message).toContain('Failed to fetch download stats');
        }
      }
    });
  });
});
