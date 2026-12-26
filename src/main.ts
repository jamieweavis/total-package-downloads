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
    throw new Error('Invalid package name.');
  }

  const packagePublishDate = await fetchPackagePublishDate(packageName);

  const { fromYear, toYear } = calculateYearRange(packagePublishDate);
  const yearsToFetch = generateYearsToFetch(fromYear, toYear);

  const years = await Promise.all(
    yearsToFetch.map((year) => fetchYearlyPackageDownloads(year, packageName)),
  );

  return calculateTotalDownloads(years, fromYear, toYear);
}

export type { PackageDownloads, Years };
