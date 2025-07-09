import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchPackageDownloads } from '../src/main';

// Removed custom errors, using generic Error now

global.fetch = vi.fn();

const createMockResponse = (data: unknown, ok = true): Response =>
  ({
    ok,
    status: ok ? 200 : 404,
    statusText: ok ? 'OK' : 'Not Found',
    json: async () => data,
  }) as Response;

describe('fetchPackageDownloads', () => {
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

    // Mock download responses for each year
    for (let year = 2023; year <= currentYear; year++) {
      mockFetch.mockResolvedValueOnce(
        createMockResponse({
          downloads: [
            { downloads: 100, day: `${year}-01-01` },
            { downloads: 200, day: `${year}-01-02` },
          ],
        }),
      );
    }

    const result = await fetchPackageDownloads('test-package');

    expect(result.startYear).toBe(2023);
    expect(result.endYear).toBe(currentYear);
    // Check years object
    expect(Object.keys(result.years)).toHaveLength(currentYear - 2023 + 1);
    expect(result.years[2023]).toEqual({
      year: 2023,
      downloads: 300,
      daysWithData: 2,
    });
    expect(result.downloads).toBe(300 * (currentYear - 2023 + 1));
  });

  it('should handle package name validation errors', async () => {
    await expect(fetchPackageDownloads(' ')).rejects.toThrow(
      'Please provide a valid package name.',
    );
    // @ts-expect-error: Testing invalid input
    await expect(fetchPackageDownloads()).rejects.toThrow(
      'Please provide a valid package name.',
    );
    // @ts-expect-error: Testing invalid input
    await expect(fetchPackageDownloads({})).rejects.toThrow(
      'Please provide a valid package name.',
    );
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
      'Failed to fetch download stats for year 2023: 500 Internal Server Error',
    );
  });
});
