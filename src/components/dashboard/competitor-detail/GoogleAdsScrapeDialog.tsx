/**
 * Google Ads Scrape Dialog Component
 *
 * Dialog for configuring and triggering Google Ads scraping via Apify.
 * Allows users to specify date range, region, and results limit.
 */

'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

import type { Competitor, Ad, ScrapeGoogleAdsResponse, AdFormat } from '@/lib/dashboard/types';
import { COUNTRIES } from '@/lib/dashboard/constants';
import { AdFormatSelector } from './AdFormatSelector';
import { DEFAULT_AD_FORMATS, MAX_RESULTS_LIMIT, DEFAULT_RESULTS_LIMIT } from '@/lib/dashboard/ad-format-utils';

/**
 * Form validation schema
 */
const formSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  region: z.string().default('FR'),
  resultsLimit: z.coerce.number().min(1).max(MAX_RESULTS_LIMIT).default(DEFAULT_RESULTS_LIMIT),
  formats: z.array(z.enum(['TEXT', 'IMAGE', 'VIDEO'] as const)).min(1, 'At least one format must be selected').default(DEFAULT_AD_FORMATS as AdFormat[]),
});

type FormValues = z.infer<typeof formSchema>;

interface GoogleAdsScrapeDialogProps {
  competitor: Competitor | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScrapeComplete: (ads: Ad[]) => void;
}

/**
 * GoogleAdsScrapeDialog Component
 *
 * Displays a dialog for configuring Google Ads scraping parameters.
 * Calls the /api/scrape-google-ads endpoint and passes results to parent.
 */
export function GoogleAdsScrapeDialog({
  competitor,
  open,
  onOpenChange,
  onScrapeComplete,
}: GoogleAdsScrapeDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      startDate: '',
      endDate: '',
      region: 'FR',
      resultsLimit: DEFAULT_RESULTS_LIMIT,
      formats: DEFAULT_AD_FORMATS as AdFormat[],
    },
  });

  /**
   * Handles form submission and triggers scraping
   */
  const onSubmit = async (values: FormValues) => {
    if (!competitor) {
      toast.error('No competitor selected');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/scrape-google-ads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          competitorId: competitor.id,
          googleAdvertiserId: competitor.googleAdvertiserId,
          startDate: values.startDate || undefined,
          endDate: values.endDate || undefined,
          region: values.region,
          resultsLimit: values.resultsLimit,
          formats: values.formats,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || errorData.error || 'Failed to scrape Google Ads');
      }

      const data: ScrapeGoogleAdsResponse = await response.json();

      if (data.success) {
        toast.success(`Successfully scraped ${data.totalCount} ads!`);
        onScrapeComplete(data.ads);
        onOpenChange(false);
        form.reset();
      } else {
        throw new Error(data.errorMessage || 'Scraping failed');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      toast.error(errorMessage);
      console.error('Error scraping Google Ads:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handles dialog close
   */
  const handleClose = () => {
    if (!isLoading) {
      onOpenChange(false);
      setError(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Scrape Google Ads</DialogTitle>
          <DialogDescription>
            Configure scraping parameters for {competitor?.name}. Select which ad formats to scrape from Google&apos;s Ad Transparency Center.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Ad Format Selector */}
            <FormField
              control={form.control}
              name="formats"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormControl>
                    <AdFormatSelector
                      selectedFormats={field.value}
                      onFormatsChange={field.onChange}
                      error={fieldState.error?.message}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="region"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Region</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a region" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COUNTRIES.map((country) => (
                        <SelectItem key={country.code} value={country.code}>
                          {country.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The geographic region to filter ads (ISO country code)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="startDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Date (Optional)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormDescription>Filter ads shown after this date</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="endDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Date (Optional)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormDescription>Filter ads shown before this date</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="resultsLimit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Results Limit</FormLabel>
                  <FormControl>
                    <Input type="number" min={1} max={MAX_RESULTS_LIMIT} {...field} />
                  </FormControl>
                  <FormDescription>
                    Maximum number of ads to scrape (1-{MAX_RESULTS_LIMIT}). This limit is shared across all selected formats.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Scraping...
                  </>
                ) : (
                  'Start Scraping'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
