import {
  calculateTotalDownloads,
  calculateYearRange,
  fetchPackagePublishDate,
  fetchYearlyPackageDownloads,
  generateYearsToFetch,
  type PackageDownloads,
  type Years,
} from './utils';

export async function fetchPackageDownloads(
  packageName: string,
): Promise<PackageDownloads> {
  if (!packageName || typeof packageName !== 'string' || !packageName.trim()) {
    throw new Error('Please provide a valid package name.');
  }

  const packagePublishDate = await fetchPackagePublishDate(packageName);

  const { startYear, endYear } = calculateYearRange(packagePublishDate);
  const yearsToFetch = generateYearsToFetch(startYear, endYear);

  const years = await Promise.all(
    yearsToFetch.map((year) => fetchYearlyPackageDownloads(year, packageName)),
  );

  return calculateTotalDownloads(years, startYear, endYear);
}

export type { PackageDownloads, Years };
