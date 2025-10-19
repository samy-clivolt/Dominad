'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Ad } from '@/lib/dashboard/types';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowUpDown, MoreHorizontal, Eye, Copy, Trash2, Globe, Youtube, Monitor, Facebook, Instagram, Linkedin } from 'lucide-react';
import { formatRelativeDate, getStatusColor, calculateActivityLength } from '@/lib/dashboard/utils';

function getPlatformIcon(platform: string) {
  switch (platform) {
    case 'Google Search':
      return Globe;
    case 'Google Display':
      return Monitor;
    case 'YouTube':
      return Youtube;
    case 'Facebook':
      return Facebook;
    case 'Instagram':
      return Instagram;
    case 'LinkedIn':
      return Linkedin;
    default:
      return Globe;
  }
}

export const columns: ColumnDef<Ad>[] = [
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
    id: 'view',
    header: '',
    cell: ({ row, table }) => {
      const meta = table.options.meta as { onViewDetails?: (ad: Ad) => void };
      return (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          onClick={() => meta?.onViewDetails?.(row.original)}
        >
          <span className="sr-only">View details</span>
          <Eye className="h-4 w-4" />
        </Button>
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'title',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Title
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row, table }) => {
      const meta = table.options.meta as { onViewDetails?: (ad: Ad) => void };
      return (
        <button
          onClick={() => meta?.onViewDetails?.(row.original)}
          className="text-sm hover:text-primary hover:underline transition-colors text-left max-w-md truncate"
        >
          {row.getValue('title')}
        </button>
      );
    },
  },
  {
    accessorKey: 'platform',
    header: 'Platform',
    cell: ({ row }) => {
      const platform = row.getValue('platform') as string;
      const Icon = getPlatformIcon(platform);

      return (
        <Badge variant="outline" className="gap-1.5">
          <Icon className="h-3.5 w-3.5" />
          {platform}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'adType',
    header: 'Type',
    cell: ({ row }) => {
      const adType = row.getValue('adType') as string;
      return (
        <Badge variant="secondary" className="capitalize">
          {adType}
        </Badge>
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
      const colorClass = getStatusColor(status);

      return (
        <Badge className={colorClass}>
          {status}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'firstSeenDate',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          First Seen
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const date = row.getValue('firstSeenDate') as string;
      return (
        <span className="text-sm">
          {formatRelativeDate(date)}
        </span>
      );
    },
  },
  {
    accessorKey: 'lastSeenDate',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Last Seen
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const date = row.getValue('lastSeenDate') as string;
      return (
        <span className="text-sm">
          {formatRelativeDate(date)}
        </span>
      );
    },
  },
  {
    id: 'activityLength',
    header: 'Activity Length',
    cell: ({ row }) => {
      const firstSeen = row.original.firstSeenDate;
      const lastSeen = row.original.lastSeenDate;
      const activityLength = calculateActivityLength(firstSeen, lastSeen);

      return (
        <span className="text-sm text-muted-foreground">
          {activityLength}
        </span>
      );
    },
  },
  {
    id: 'impressions',
    header: 'Impressions',
    cell: ({ row }) => {
      const lowerBound = row.original.impressionsLowerBound;
      const upperBound = row.original.impressionsUpperBound;

      if (!lowerBound && !upperBound) {
        return <span className="text-sm text-muted-foreground">N/A</span>;
      }

      if (lowerBound && upperBound) {
        return (
          <span className="text-sm">
            {lowerBound.toLocaleString()} - {upperBound.toLocaleString()}
          </span>
        );
      }

      return (
        <span className="text-sm">
          {(lowerBound || upperBound)?.toLocaleString()}
        </span>
      );
    },
  },
  {
    id: 'regions',
    header: 'Regions',
    cell: ({ row }) => {
      const regions = row.original.regions || [];

      if (regions.length === 0) {
        return <span className="text-sm text-muted-foreground">N/A</span>;
      }

      return (
        <div className="flex flex-wrap gap-1">
          {regions.slice(0, 3).map((region) => (
            <Badge key={region} variant="outline" className="text-xs">
              {region}
            </Badge>
          ))}
          {regions.length > 3 && (
            <Badge variant="outline" className="text-xs">
              +{regions.length - 3}
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    id: 'actions',
    cell: ({ row, table }) => {
      const ad = row.original;
      const meta = table.options.meta as {
        onViewDetails?: (ad: Ad) => void;
        onDelete?: (adId: string) => void;
      };

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => meta?.onViewDetails?.(ad)}>
              <Eye className="mr-2 h-4 w-4" />
              View Details
            </DropdownMenuItem>
            {ad.clickThroughUrl && (
              <DropdownMenuItem
                onClick={() => navigator.clipboard.writeText(ad.clickThroughUrl || '')}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy URL
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => meta?.onDelete?.(ad.id)}
              className="text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Ad
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
