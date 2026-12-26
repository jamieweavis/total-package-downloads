<div align="center">

# Total Package Downloads

Fetches the all-time download count of an npm package, with a breakdown for each year

[![build](https://github.com/jamieweavis/total-package-downloads/actions/workflows/build.yml/badge.svg)](https://github.com/jamieweavis/total-package-downloads/actions)
[![dependencies](https://img.shields.io/badge/dependencies-0-green)](https://npmjs.com/package/total-package-downloads)
[![coverage](https://img.shields.io/badge/coverage-100%25-green)](https://npmjs.com/package/total-package-downloads)
[![downloads](https://img.shields.io/npm/dt/total-package-downloads.svg)](https://npmjs.com/package/total-package-downloads)
[![version](https://img.shields.io/npm/v/total-package-downloads.svg)](https://github.com/jamieweavis/total-package-downloads/releases)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/jamieweavis/total-package-downloads/blob/main/LICENSE)

[**Install**](#install) · [Usage](#usage) · [Development](#development)

</div>

## Motivation

The npm API does not provide all-time download counts, and it silently shortens any request for more than 18 months of data. This package finds out when a package was published, fetches its downloads in ranges that npm returns in full, and adds them up.

## Install

Install from npm with your favourite package manager:

```sh
# npm
npm install total-package-downloads

# yarn
yarn add total-package-downloads

# pnpm
pnpm add total-package-downloads

# bun
bun add total-package-downloads
```

## Usage

Import the function and call it with a package name:

```typescript
import { fetchPackageDownloads } from 'total-package-downloads';

const stats = await fetchPackageDownloads('contribution');

console.log(stats.downloads); // all-time downloads
console.log(stats.years[2025].downloads); // downloads in 2025
```

The returned `PackageDownloads` object has the following structure:

```typescript
interface PackageDownloads {
  downloads: number; // all-time downloads
  fromYear: number; // year the package was published, or 2015 if it is older
  toYear: number; // current year
  years: Years;
}

interface Years {
  [year: number]: Year;
}

interface Year {
  year: number;
  downloads: number;
  daysWithData: number; // number of days npm returned data for
}
```

npm has no download data from before 10 January 2015, so earlier downloads are not included.

### Rate limiting

npm limits how many requests can be made in a short time. The package makes one request at a time and, if npm turns one down, waits and tries again for up to about two minutes. Fetch several packages one after another rather than all at once:

```typescript
for (const name of ['streaker', 'contribution']) {
  const { downloads } = await fetchPackageDownloads(name);
  console.log(name, downloads);
}
```

### Errors

An `Error` is thrown if the package name is empty, the package does not exist, or a request to npm fails, including after the last retry.

## Development

### Prerequisites

- [Node.js](https://github.com/nodejs/node) (v20+)
- [pnpm](https://github.com/pnpm/pnpm) (v10+)

### Getting Started

Clone the repository and install dependencies:

```sh
git clone https://github.com/jamieweavis/total-package-downloads.git

cd total-package-downloads

pnpm install
```

Run all tests with [Vitest](https://github.com/vitest-dev/vitest):

```sh
pnpm test
```

Check the code for linting and formatting issues with [Biome](https://github.com/biomejs/biome):

```sh
pnpm check
```

Build the package with [Parcel](https://github.com/parcel-bundler/parcel):

```sh
pnpm build
```
