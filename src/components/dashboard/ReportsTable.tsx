'use client';

import { DataTable } from './reports/data-table';
import { columns } from './reports/columns';
import type { Report } from '@/lib/dashboard/types';

interface ReportsTableProps {
  data: Report[];
}

export function ReportsTable({ data }: ReportsTableProps) {
  return <DataTable columns={columns} data={data} />;
}
