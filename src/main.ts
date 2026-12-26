import {
  calculateTotalDownloads,
  calculateYearRange,
  type DownloadDay,
  fetchDownloadRange,
  fetchPackagePublishDate,
  generateDateRanges,
  generateYearsToFetch,
  groupDownloadsByYear,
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

  // One at a time, because npm limits how many requests can be made at once
  const downloads: DownloadDay[] = [];
  for (const dateRange of generateDateRanges(fromYear, toYear)) {
    downloads.push(...(await fetchDownloadRange(dateRange, packageName)));
  }

  const years = groupDownloadsByYear(
    downloads,
    generateYearsToFetch(fromYear, toYear),
  );

  return calculateTotalDownloads(years, fromYear, toYear);
}

export type { PackageDownloads, Years };
