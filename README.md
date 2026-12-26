# Total Package Downloads

Fetch npm package download statistics including total/all time downloads

[![ci](https://github.com/jamieweavis/total-package-downloads/actions/workflows/ci.yml/badge.svg)](https://github.com/jamieweavis/total-package-downloads/actions/workflows/ci.yml)
[![dependencies](https://img.shields.io/badge/dependencies-0-green)](https://npmjs.com/package/total-package-downloads)
[![code coverage](https://img.shields.io/badge/coverage-100%25-green)](https://npmjs.com/package/total-package-downloads)
[![downloads](https://img.shields.io/npm/dt/total-package-downloads.svg)](https://npmjs.com/package/total-package-downloads)
[![version](https://img.shields.io/npm/v/total-package-downloads.svg)](https://github.com/jamieweavis/total-package-downloads/releases)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/jamieweavis/total-package-downloads/blob/main/LICENSE)

## Motivation

The official npm API does not provide a way to fetch total/all time download counts for packages. This library solves this problem by:
1. Determining when a package was published using the npm registry API ([https://registry.npmjs.org](https://registry.npmjs.org))
2. Fetching yearly downloads statistics for each year the package has been published ([https://api.npmjs.org/downloads/range](https://api.npmjs.org/downloads/range))
3. Aggregating yearly download statistics to calculate total downloads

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

Import the fetch function and call it with a package name:

```typescript
import { fetchPackageDownloads } from 'total-package-downloads';

const packageDownloads = await fetchPackageDownloads('lodash');

console.info('Total downloads:', packageDownloads.total);
console.info('First year downloads:', packageDownloads.years[packageDownloads.fromYear].downloads);
console.info('Current year downloads:', packageDownloads.years[new Date().getFullYear()]?.downloads);
```

### Types

```typescript
interface PackageDownloads {
  total: number;        // Sum of all downloads across all years
  years: Years;         // Object map of years to yearly downloads
  fromYear: number;     // First year of available data (package publish year)
  toYear: number;       // Last year of data (current year)
}

interface Years {
  [year: number]: Year; // The year (e.g. 2021)
}

export interface Year {
  year: number;         // The year (e.g. 2021)
  downloads: number;    // Number of downloads in that year
}
```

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
