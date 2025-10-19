"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Ad } from "@/lib/dashboard/types";
import { columns } from "@/components/dashboard/ads/columns";
import { AdsDataTable } from "@/components/dashboard/ads/data-table";
import { AdDetailDialog } from "@/components/dashboard/ads/AdDetailDialog";
import { DeleteAdsDialog } from "@/components/dashboard/ads/DeleteAdsDialog";

interface AdsManagementPanelProps {
  competitorId: string;
}

export function AdsManagementPanel({ competitorId }: AdsManagementPanelProps) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [adsToDelete, setAdsToDelete] = useState<string[]>([]);
  const [selectedRows, setSelectedRows] = useState<Ad[]>([]);

  const fetchAds = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/ads?competitorId=${competitorId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch ads');
      }

      const data = await response.json();
      setAds(data.ads || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load ads';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [competitorId]);

  const handleViewAdDetail = (ad: Ad) => {
    setSelectedAd(ad);
    setDetailDialogOpen(true);
  };

  const handleDeleteSingle = (adId: string) => {
    setAdsToDelete([adId]);
    setDeleteDialogOpen(true);
  };

  const handleDeleteSelected = (selectedAds: Ad[]) => {
    const adIds = selectedAds.map(ad => ad.id);
    setAdsToDelete(adIds);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    const deletePromises = adsToDelete.map(adId =>
      fetch(`/api/ads/${adId}`, {
        method: 'DELETE',
      })
    );

    try {
      const results = await Promise.allSettled(deletePromises);

      const failedCount = results.filter(r => r.status === 'rejected').length;
      const successCount = results.filter(r => r.status === 'fulfilled').length;

      if (failedCount > 0) {
        toast.error(`Failed to delete ${failedCount} ad(s)`);
      }

      if (successCount > 0) {
        toast.success(
          `Successfully deleted ${successCount} ${successCount === 1 ? 'ad' : 'ads'}`
        );
        await fetchAds();
      }
    } catch {
      toast.error('Failed to delete ads');
    } finally {
      setAdsToDelete([]);
    }
  };

  const handleRefresh = () => {
    fetchAds();
    toast.info('Refreshing ads...');
  };

  // Create table meta with callbacks
  const tableMeta = {
    onViewDetails: handleViewAdDetail,
    onDelete: handleDeleteSingle,
  };

  if (error && !isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Ad Management</span>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Ad Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle>Ad Management</CardTitle>
              <Badge variant="secondary">{ads.length} ads</Badge>
            </div>
            <div className="flex items-center gap-2">
              {selectedRows.length > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteSelected(selectedRows)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Selected ({selectedRows.length})
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {ads.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-muted-foreground">
                No ads found for this competitor
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Run a scan to discover ads for this competitor
              </p>
            </div>
          ) : (
            <AdsDataTable
              columns={columns}
              data={ads}
              meta={{
                ...tableMeta,
                onRowSelectionChange: (rows: Ad[]) => setSelectedRows(rows),
              }}
            />
          )}
        </CardContent>
      </Card>

      <AdDetailDialog
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        ad={selectedAd}
      />

      <DeleteAdsDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
        adCount={adsToDelete.length}
      />
    </>
  );
}
