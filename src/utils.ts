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

export interface DateRange {
  from: string;
  to: string;
}

const FIRST_YEAR_WITH_DATA = 2015; // npm has no download data before 2015-01-10
const RETRY_DELAYS = [2_000, 5_000, 15_000, 30_000, 60_000]; // npm sends "retry-after: 0", so choose our own

export function calculateYearRange(publishDate: Date): YearRange {
  const fromYear = Math.max(FIRST_YEAR_WITH_DATA, publishDate.getUTCFullYear());
  const toYear = new Date().getUTCFullYear();

  return { fromYear, toYear };
}

// npm silently shortens requests for more than 18 months, so cover two ranges every three years
export function generateDateRanges(
  fromYear: number,
  toYear: number,
): DateRange[] {
  const today = new Date().toISOString().slice(0, 10);
  const ranges: DateRange[] = [];

  for (let year = fromYear; year <= toYear; year += 3) {
    ranges.push(
      { from: `${year}-01-01`, to: `${year + 1}-06-30` },
      { from: `${year + 1}-07-01`, to: `${year + 2}-12-31` },
    );
  }

  return ranges
    .filter(({ from }) => from <= today)
    .map(({ from, to }) => ({ from, to: to < today ? to : today }));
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

export function groupDownloadsByYear(
  downloads: DownloadDay[],
  years: number[],
): Year[] {
  return years.map((year) => {
    const { totalDownloads, daysWithData } = processDownloadData(
      downloads.filter(({ day }) => day.startsWith(`${year}-`)),
    );
    return { year, downloads: totalDownloads, daysWithData };
  });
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

export async function fetchWithRetry(url: string): Promise<Response> {
  for (const delay of RETRY_DELAYS) {
    const response = await fetch(url);
    if (response.status !== 429) return response;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  return fetch(url);
}

export async function fetchPackagePublishDate(
  packageName: string,
): Promise<Date> {
  const response = await fetchWithRetry(
    `https://registry.npmjs.org/${packageName}`,
  );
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

export async function fetchDownloadRange(
  { from, to }: DateRange,
  packageName: string,
): Promise<DownloadDay[]> {
  const response = await fetchWithRetry(
    `https://api.npmjs.org/downloads/range/${from}:${to}/${packageName}`,
  );
  if (!response.ok) {
    throw new Error(
      `Failed to fetch download stats from ${from} to ${to}: ${response.status} ${response.statusText}`,
    );
  }

  const { downloads } = (await response.json()) as DownloadResponse;
  return downloads;
}
