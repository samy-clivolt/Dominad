'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MultiSelect, MultiSelectOption } from '@/components/ui/multi-select';
import { Ad } from '@/lib/dashboard/types';
import { AdCard } from './AdCard';
import { AdDetailDialog } from '@/components/dashboard/ads/AdDetailDialog';
import { SearchX, ChevronLeft, ChevronRight } from 'lucide-react';

interface AdTimelineProps {
  ads: Ad[];
}

const ADS_PER_PAGE = 12;

// Utility function for filtering
function getUniqueKeywords(ads: Ad[]): MultiSelectOption[] {
  const keywordFrequency = new Map<string, number>();

  // Count keyword frequency
  ads.forEach((ad) => {
    if (ad.targetKeywords && Array.isArray(ad.targetKeywords)) {
      ad.targetKeywords.forEach((keyword) => {
        const count = keywordFrequency.get(keyword) || 0;
        keywordFrequency.set(keyword, count + 1);
      });
    }
  });

  // Sort by frequency, take top 20, then sort alphabetically
  return Array.from(keywordFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([keyword]) => ({
      value: keyword,
      label: keyword,
    }));
}

export function AdTimeline({ ads }: AdTimelineProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [adTypeFilter, setAdTypeFilter] = useState<string>('all');
  const [keywordsFilter, setKeywordsFilter] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Memoize unique keywords for filter dropdown
  const keywordOptions = useMemo(() => getUniqueKeywords(ads), [ads]);

  // Apply filters
  const filteredAds = useMemo(() => {
    let filtered = [...ads];

    // Search filter - search in title and description
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (ad) =>
          ad.title.toLowerCase().includes(query) ||
          ad.description.toLowerCase().includes(query)
      );
    }

    // Ad type filter
    if (adTypeFilter !== 'all') {
      filtered = filtered.filter((ad) => ad.adType === adTypeFilter);
    }

    // Keywords filter
    if (keywordsFilter.length > 0) {
      filtered = filtered.filter((ad) => {
        if (!ad.targetKeywords || ad.targetKeywords.length === 0) return false;
        return ad.targetKeywords.some((keyword) => keywordsFilter.includes(keyword));
      });
    }

    // Sort by detected date (most recent first)
    filtered.sort((a, b) => new Date(b.detectedDate).getTime() - new Date(a.detectedDate).getTime());

    return filtered;
  }, [ads, searchQuery, adTypeFilter, keywordsFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredAds.length / ADS_PER_PAGE);
  const paginatedAds = filteredAds.slice(
    (currentPage - 1) * ADS_PER_PAGE,
    currentPage * ADS_PER_PAGE
  );

  // Reset to page 1 when filters change
  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setAdTypeFilter('all');
    setKeywordsFilter([]);
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchQuery ||
    adTypeFilter !== 'all' ||
    keywordsFilter.length > 0;

  // Handle ad card click
  const handleAdClick = (ad: Ad) => {
    setSelectedAd(ad);
    setDetailDialogOpen(true);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Ad Timeline
              <Badge variant="secondary">{filteredAds.length}</Badge>
            </CardTitle>
            <CardDescription>Chronological history of detected ads</CardDescription>
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filter Controls */}
        <div className="space-y-3">
          {/* Row 1: Search (full width) */}
          <Input
            placeholder="Search ads by title or description..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              handleFilterChange();
            }}
          />

          {/* Row 2: Ad Type + Keywords (2 columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Select
              value={adTypeFilter}
              onValueChange={(value) => {
                setAdTypeFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Ad Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="Text">Text</SelectItem>
                <SelectItem value="Image">Image</SelectItem>
                <SelectItem value="Video">Video</SelectItem>
              </SelectContent>
            </Select>

            <MultiSelect
              options={keywordOptions}
              selected={keywordsFilter}
              onChange={(selected) => {
                setKeywordsFilter(selected);
                handleFilterChange();
              }}
              placeholder="All Keywords"
              emptyText="No keywords found"
            />
          </div>
        </div>

        {/* Ads Grid */}
        {paginatedAds.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <SearchX className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm font-medium mb-1">No ads found</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your ad type, keywords, or search filters
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedAds.map((ad) => (
                <AdCard key={ad.id} ad={ad} onClick={() => handleAdClick(ad)} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages} ({filteredAds.length} total ads)
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>

      {/* Ad Detail Dialog */}
      <AdDetailDialog
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        ad={selectedAd}
      />
    </Card>
  );
}
