export interface PackageDownloads {
  fromYear: number;
  toYear: number;
  years: Years;
  downloads: number;
}

export interface Years {
  [year: number]: Year;
}

export interface Year {
  year: number;
  downloads: number;
  daysWithData: number;
}

interface YearRange {
  fromYear: number;
  toYear: number;
}

export interface DownloadDay {
  downloads: number;
  day: string;
}

interface DownloadResponse {
  downloads: DownloadDay[];
  start: string;
  end: string;
  package: string;
}

export function calculateYearRange(publishDate: Date): YearRange {
  const fromYear = Math.max(2010, publishDate.getFullYear()); // NPM registry started in 2010
  const toYear = new Date().getFullYear();

  return { fromYear, toYear };
}

export function generateYearsToFetch(
  fromYear: number,
  toYear: number,
): number[] {
  const yearCount = toYear - fromYear + 1;
  return Array.from({ length: yearCount }, (_, index) => fromYear + index);
}

export function processDownloadData(downloads: DownloadDay[]): {
  totalDownloads: number;
  daysWithData: number;
} {
  const downloadDays = downloads || [];
  const totalDownloads = downloadDays.reduce(
    (sum, day) => sum + day.downloads,
    0,
  );
  return {
    totalDownloads,
    daysWithData: downloadDays.length,
  };
}

export function calculateTotalDownloads(
  yearsArr: Year[],
  fromYear: number,
  toYear: number,
): PackageDownloads {
  const years: Years = {};
  yearsArr.forEach(({ year, downloads, daysWithData }) => {
    years[year] = { year, downloads, daysWithData };
  });

  const downloads = yearsArr.reduce(
    (sum, yearData) => sum + yearData.downloads,
    0,
  );

  return {
    fromYear,
    toYear,
    years,
    downloads,
  };
}

export async function fetchPackagePublishDate(
  packageName: string,
): Promise<Date> {
  const response = await fetch(`https://registry.npmjs.org/${packageName}`);
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Package "${packageName}" not found.`);
    }
    throw new Error(
      `Failed to fetch package "${packageName}": ${response.status} ${response.statusText}`,
    );
  }
  const metadata = (await response.json()) as { time: { created: string } };
  const packagePublishDate = new Date(metadata.time.created);

  return packagePublishDate;
}

export async function fetchYearlyPackageDownloads(
  year: number,
  packageName: string,
): Promise<Year> {
  const fromDate = `${year}-01-01`;
  const toDate = `${year}-12-31`;

  const response = await fetch(
    `https://api.npmjs.org/downloads/range/${fromDate}:${toDate}/${packageName}`,
  );
  if (!response.ok) {
    throw new Error(
      `Failed to fetch download stats for year ${year}: ${response.status} ${response.statusText}`,
    );
  }

  const data = (await response.json()) as DownloadResponse;
  const { totalDownloads, daysWithData } = processDownloadData(data.downloads);

  return {
    year,
    downloads: totalDownloads,
    daysWithData,
  };
}
