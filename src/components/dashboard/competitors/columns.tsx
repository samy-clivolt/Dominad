'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Competitor } from '@/lib/dashboard/types';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { ArrowUpDown, ExternalLink, Eye, FileText } from 'lucide-react';
import Link from 'next/link';
import { formatAnalysisDate } from '@/lib/dashboard/utils';
import { getCountryFlag } from '@/lib/dashboard/country-flags';
import { COUNTRIES } from '@/lib/dashboard/constants';

export const columns: ColumnDef<Competitor>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'name',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => (
      <Link
        href={`/dashboard/competitors/${row.original.id}`}
        className="text-sm hover:text-primary hover:underline transition-colors"
      >
        {row.getValue('name')}
      </Link>
    ),
  },
  {
    accessorKey: 'domain',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Domain
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const domain = row.getValue('domain') as string;
      const website = row.original.website;
      return (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-blue-600 hover:underline"
        >
          {domain}
          <ExternalLink className="h-3 w-3" />
        </a>
      );
    },
  },
  {
    accessorKey: 'googleAdvertiserId',
    header: 'Advertiser ID',
    cell: ({ row }) => (
      <code className="rounded bg-muted px-2 py-1 text-sm font-mono">
        {row.getValue('googleAdvertiserId')}
      </code>
    ),
  },
  {
    accessorKey: 'industry',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Industry
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => (
      <span className="text-sm">{row.getValue('industry')}</span>
    ),
  },
  {
    accessorKey: 'niche',
    header: 'Niche',
    cell: ({ row }) => (
      <span className="text-sm">{row.getValue('niche')}</span>
    ),
  },
  {
    accessorKey: 'targetCountries',
    header: 'Target Countries',
    cell: ({ row }) => {
      const countries = row.getValue('targetCountries') as string[];

      // Create a map for quick country name lookup
      const countryMap = COUNTRIES.reduce((acc, country) => {
        acc[country.code] = country.label;
        return acc;
      }, {} as Record<string, string>);

      return (
        <div className="flex flex-wrap gap-1">
          {countries.slice(0, 3).map((countryCode) => {
            const flag = getCountryFlag(countryCode);
            const countryName = countryMap[countryCode] || countryCode;
            return (
              <Badge
                key={countryCode}
                variant="outline"
                className="text-sm"
                title={countryName}
              >
                {flag}
              </Badge>
            );
          })}
          {countries.length > 3 && (
            <Badge variant="outline" className="text-sm">
              +{countries.length - 3}
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'targetLanguages',
    header: 'Languages',
    cell: ({ row }) => {
      const languages = row.getValue('targetLanguages') as string[];
      return (
        <div className="flex flex-wrap gap-1">
          {languages.slice(0, 2).map((lang) => (
            <Badge key={lang} variant="secondary" className="text-sm">
              {lang}
            </Badge>
          ))}
          {languages.length > 2 && (
            <Badge variant="secondary" className="text-sm">
              +{languages.length - 2}
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'lastAnalysisDate',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Last Analysis
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const date = row.getValue('lastAnalysisDate') as string | undefined;
      const formatted = formatAnalysisDate(date);
      return (
        <span className={formatted === 'Never' ? 'text-sm text-muted-foreground' : 'text-sm'}>
          {formatted}
        </span>
      );
    },
  },
  {
    id: 'spy',
    header: 'Spy',
    cell: ({ row, table }) => {
      const competitor = row.original;
      const meta = table.options.meta as { onScrape?: (competitor: Competitor) => void };

      return (
        <Button
          variant="outline"
          size="sm"
          onClick={() => meta?.onScrape?.(competitor)}
          className="gap-1"
        >
          <Eye className="h-3 w-3" />
          Spy
        </Button>
      );
    },
    enableSorting: false,
  },
  {
    id: 'reports',
    header: 'Reports',
    cell: ({ row }) => {
      const competitor = row.original;

      return (
        <Link href={`/dashboard/reports?competitorId=${competitor.id}`}>
          <Button variant="ghost" size="sm" className="gap-1">
            <FileText className="h-3 w-3" />
            Reports
          </Button>
        </Link>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: 'isMonitoring',
    header: 'Monitoring',
    cell: ({ row, table }) => {
      const competitor = row.original;
      const isMonitoring = row.getValue('isMonitoring') as boolean;
      const isInactive = competitor.status === 'Inactive';
      const meta = table.options.meta as {
        onToggleMonitoring?: (competitorId: string, isMonitoring: boolean) => void
      };

      return (
        <div className="flex items-center gap-2">
          <Checkbox
            checked={isMonitoring}
            disabled={isInactive}
            onCheckedChange={(checked) => {
              meta?.onToggleMonitoring?.(competitor.id, !!checked);
            }}
            aria-label="Active monitoring"
          />
          <span className="text-sm text-muted-foreground">
            {isMonitoring ? 'Active' : 'Disabled'}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: 'status',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Status
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const status = row.getValue('status') as string;
      const variant =
        status === 'Active'
          ? 'default'
          : status === 'Monitoring'
            ? 'secondary'
            : 'outline';
      return <Badge variant={variant} className="text-sm">{status}</Badge>;
    },
  },
  {
    id: 'view',
    header: '',
    cell: ({ row }) => (
      <Link href={`/dashboard/competitors/${row.original.id}`}>
        <Button variant="outline" size="sm">
          Open
        </Button>
      </Link>
    ),
    enableSorting: false,
    enableHiding: false,
  },
];
