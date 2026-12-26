import { describe, expect, it } from 'vitest';

import { fetchPackageDownloads } from '../src/main';

// Long enough for the package to wait out npm's rate limit
describe(fetchPackageDownloads.name, { timeout: 180_000 }, () => {
  it.each([
    'lodash',
    'contribution',
    '@types/node',
  ])('should fetch every year of downloads for %s', async (packageName) => {
    const { fromYear, toYear, years, downloads } =
      await fetchPackageDownloads(packageName);
    const yearsArr = Object.values(years);

    expect(fromYear).toBeGreaterThanOrEqual(2015);
    expect(toYear).toBe(new Date().getUTCFullYear());
    expect(yearsArr.map(({ year }) => year)).toEqual(
      Array.from({ length: toYear - fromYear + 1 }, (_, i) => fromYear + i),
    );

    // npm shortens ranges that are too long, which would leave gaps here
    for (const { year, daysWithData } of yearsArr) {
      if (year > 2015 && year < toYear) {
        expect(daysWithData).toBe(year % 4 === 0 ? 366 : 365);
      }
    }

    expect(downloads).toBeGreaterThan(0);
    expect(downloads).toBe(
      yearsArr.reduce((sum, year) => sum + year.downloads, 0),
    );
  });

  it('should throw error for non-existent packages', async () => {
    await expect(
      fetchPackageDownloads('this-package-definitely-does-not-exist-12345'),
    ).rejects.toThrow(
      'Package "this-package-definitely-does-not-exist-12345" not found.',
    );
  });
});
