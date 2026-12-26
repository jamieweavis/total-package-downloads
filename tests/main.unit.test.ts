import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchPackageDownloads } from '../src/main';

global.fetch = vi.fn();

const createMockResponse = (data: unknown, ok = true): Response =>
  ({
    ok,
    status: ok ? 200 : 404,
    statusText: ok ? 'OK' : 'Not Found',
    json: async () => data,
  }) as Response;

describe(fetchPackageDownloads.name, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as ReturnType<typeof vi.fn>).mockReset();
  });

  it('should fetch download stats successfully', async () => {
    const mockFetch = global.fetch as ReturnType<typeof vi.fn>;
    const currentYear = new Date().getFullYear();

    // Mock registry response
    mockFetch.mockResolvedValueOnce(
      createMockResponse({
        name: 'test-package',
        time: { created: '2023-01-01T00:00:00.000Z' },
      }),
    );

    // Mock every range with two days of downloads from its first year
    mockFetch.mockImplementation(async (url: string) => {
      const year = url.match(/range\/(\d{4})/)?.[1];
      return createMockResponse({
        downloads: [
          { downloads: 100, day: `${year}-08-01` },
          { downloads: 200, day: `${year}-08-02` },
        ],
      });
    });

    const result = await fetchPackageDownloads('test-package');

    expect(result.fromYear).toBe(2023);
    expect(result.toYear).toBe(currentYear);
    // Check years object
    expect(Object.keys(result.years)).toHaveLength(currentYear - 2023 + 1);
    expect(result.years[2023]).toEqual({
      year: 2023,
      downloads: 300,
      daysWithData: 2,
    });
    const rangeCount = mockFetch.mock.calls.length - 1;
    expect(rangeCount).toBeGreaterThan(0);
    expect(result.downloads).toBe(300 * rangeCount);
  });

  it('should handle package name validation errors', async () => {
    const errorMsg = 'Invalid package name.';
    await expect(fetchPackageDownloads(' ')).rejects.toThrow(errorMsg);
    // @ts-expect-error: Testing invalid input
    await expect(fetchPackageDownloads()).rejects.toThrow(errorMsg);
    // @ts-expect-error: Testing invalid input
    await expect(fetchPackageDownloads({})).rejects.toThrow(errorMsg);
  });

  it('should handle package not found errors', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(
      createMockResponse({}, false),
    );

    await expect(fetchPackageDownloads('nonexistent')).rejects.toThrow(
      'Package "nonexistent" not found.',
    );
  });

  it('should handle download fetch errors', async () => {
    const mockFetch = global.fetch as ReturnType<typeof vi.fn>;

    // Mock successful registry response
    mockFetch.mockResolvedValueOnce(
      createMockResponse({
        name: 'test-package',
        time: { created: '2023-01-01T00:00:00.000Z' },
      }),
    );

    // Mock failed download response
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    } as Response);

    await expect(fetchPackageDownloads('test-package')).rejects.toThrow(
      'Failed to fetch download stats from 2023-01-01 to 2024-06-30: 500 Internal Server Error',
    );
  });
});
