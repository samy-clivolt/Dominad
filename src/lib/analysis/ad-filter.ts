/**
 * Ad filtering utility
 * Functions to filter ads based on various criteria for analysis
 */

import type { Ad, AdFilterOptions } from "@/lib/dashboard/types";

/**
 * Filter ads by region codes
 */
export function filterAdsByRegion(ads: Ad[], regionCodes: string[]): Ad[] {
  if (!regionCodes || regionCodes.length === 0) {
    return ads;
  }

  return ads.filter((ad) => {
    if (!ad.regions || ad.regions.length === 0) {
      return false;
    }
    // Check if ad has at least one of the specified regions
    return ad.regions.some((region) => regionCodes.includes(region));
  });
}

/**
 * Filter ads by impression range
 */
export function filterAdsByImpressions(
  ads: Ad[],
  min?: number,
  max?: number
): Ad[] {
  if (min === undefined && max === undefined) {
    return ads;
  }

  return ads.filter((ad) => {
    // If ad doesn't have impression data, exclude it
    if (ad.impressionsLowerBound === undefined && ad.impressionsUpperBound === undefined) {
      return false;
    }

    // Use the average of lower and upper bound for comparison
    const avgImpressions = ad.impressionsUpperBound !== undefined && ad.impressionsLowerBound !== undefined
      ? (ad.impressionsLowerBound + ad.impressionsUpperBound) / 2
      : ad.impressionsLowerBound ?? ad.impressionsUpperBound ?? 0;

    if (min !== undefined && avgImpressions < min) {
      return false;
    }
    if (max !== undefined && avgImpressions > max) {
      return false;
    }

    return true;
  });
}

/**
 * Filter ads by date range (based on firstSeenDate and lastSeenDate)
 */
export function filterAdsByDateRange(
  ads: Ad[],
  start?: string,
  end?: string
): Ad[] {
  if (!start && !end) {
    return ads;
  }

  const startDate = start ? new Date(start) : null;
  const endDate = end ? new Date(end) : null;

  return ads.filter((ad) => {
    const adFirstSeen = new Date(ad.firstSeenDate);
    const adLastSeen = new Date(ad.lastSeenDate);

    // Include ad if it was active during any part of the date range
    if (startDate && adLastSeen < startDate) {
      return false; // Ad ended before range started
    }
    if (endDate && adFirstSeen > endDate) {
      return false; // Ad started after range ended
    }

    return true;
  });
}

/**
 * Filter ads by activity length (minimum number of days ad has been active)
 */
export function filterAdsByActivityLength(
  ads: Ad[],
  minDays?: number
): Ad[] {
  if (minDays === undefined || minDays <= 0) {
    return ads;
  }

  return ads.filter((ad) => {
    const firstSeen = new Date(ad.firstSeenDate);
    const lastSeen = new Date(ad.lastSeenDate);

    // Calculate the number of days between first and last seen
    const daysDiff = Math.ceil(
      (lastSeen.getTime() - firstSeen.getTime()) / (1000 * 60 * 60 * 24)
    );

    return daysDiff >= minDays;
  });
}

/**
 * Apply all ad filters based on filter options
 */
export function applyAdFilters(ads: Ad[], filters?: AdFilterOptions): Ad[] {
  if (!filters) {
    return ads;
  }

  let filteredAds = ads;

  // Apply region filter
  if (filters.regions && filters.regions.length > 0) {
    filteredAds = filterAdsByRegion(filteredAds, filters.regions);
  }

  // Apply impressions filter
  if (filters.impressionsMin !== undefined || filters.impressionsMax !== undefined) {
    filteredAds = filterAdsByImpressions(
      filteredAds,
      filters.impressionsMin,
      filters.impressionsMax
    );
  }

  // Apply date range filter
  if (filters.dateRangeStart || filters.dateRangeEnd) {
    filteredAds = filterAdsByDateRange(
      filteredAds,
      filters.dateRangeStart,
      filters.dateRangeEnd
    );
  }

  // Apply activity length filter
  if (filters.activityLengthDays !== undefined) {
    filteredAds = filterAdsByActivityLength(filteredAds, filters.activityLengthDays);
  }

  return filteredAds;
}

/**
 * Get filter summary for display
 */
export function getFilterSummary(filters?: AdFilterOptions): string {
  if (!filters) {
    return "No filters applied";
  }

  const parts: string[] = [];

  if (filters.regions && filters.regions.length > 0) {
    parts.push(`Regions: ${filters.regions.join(", ")}`);
  }

  if (filters.impressionsMin !== undefined || filters.impressionsMax !== undefined) {
    const min = filters.impressionsMin ?? 0;
    const max = filters.impressionsMax ?? "∞";
    parts.push(`Impressions: ${min} - ${max}`);
  }

  if (filters.dateRangeStart || filters.dateRangeEnd) {
    const start = filters.dateRangeStart
      ? new Date(filters.dateRangeStart).toLocaleDateString()
      : "start";
    const end = filters.dateRangeEnd
      ? new Date(filters.dateRangeEnd).toLocaleDateString()
      : "end";
    parts.push(`Date range: ${start} - ${end}`);
  }

  if (filters.activityLengthDays !== undefined) {
    parts.push(`Min activity: ${filters.activityLengthDays} days`);
  }

  return parts.length > 0 ? parts.join(" | ") : "No filters applied";
}
