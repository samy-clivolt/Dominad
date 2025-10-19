'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { WorkflowTriggerDialog } from './WorkflowTriggerDialog';
import { CompetitorFormDialog } from './CompetitorFormDialog';
import { DeleteCompetitorDialog } from './DeleteCompetitorDialog';
import { GoogleAdsScrapeDialog } from './competitor-detail/GoogleAdsScrapeDialog';
import { DataTable } from './competitors/data-table';
import { columns } from './competitors/columns';
import { useCompetitors } from '@/hooks/useCompetitors';
import { logger } from '@/lib/logger';
import { logUserInteraction } from '@/lib/dashboard/utils';
import type { Competitor, Ad } from '@/lib/dashboard/types';
import type { WorkflowParameters, WorkflowTriggerResult } from '@/lib/dashboard/workflow';

export function CompetitorsTable() {
  const { competitors, createCompetitor, updateCompetitor, deleteCompetitor, toggleMonitoring, correlationId } = useCompetitors();

  // Dialog states
  const [selectedCompetitor, setSelectedCompetitor] = useState<Competitor | null>(null);
  const [workflowDialogOpen, setWorkflowDialogOpen] = useState(false);
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [scrapeDialogOpen, setScrapeDialogOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');

  /**
   * Handle creating a new competitor
   */
  const handleCreateCompetitor = () => {
    logUserInteraction('CompetitorsTable', 'create-competitor-clicked', { correlationId });

    setFormMode('create');
    setSelectedCompetitor(null);
    setFormDialogOpen(true);
  };

  /**
   * Handle editing an existing competitor
   */
  const handleEditCompetitor = (competitor: Competitor) => {
    logUserInteraction('CompetitorsTable', 'edit-competitor-clicked', {
      correlationId,
      competitorId: competitor.id,
      competitorName: competitor.name,
    });

    setFormMode('edit');
    setSelectedCompetitor(competitor);
    setFormDialogOpen(true);
  };


  /**
   * Submit new or edited competitor
   */
  const handleSubmitCompetitor = (competitorData: Omit<Competitor, 'id'>) => {
    if (formMode === 'create') {
      logger.info('Creating new competitor from table', {
        correlationId,
        competitorName: competitorData.name,
      });

      createCompetitor(competitorData);

      toast.success('Competitor Added', {
        description: `${competitorData.name} has been added to your list.`,
      });
    } else if (formMode === 'edit' && selectedCompetitor) {
      logger.info('Updating competitor from table', {
        correlationId,
        competitorId: selectedCompetitor.id,
        competitorName: competitorData.name,
      });

      updateCompetitor(selectedCompetitor.id, competitorData);

      toast.success('Competitor Updated', {
        description: `${competitorData.name} has been updated.`,
      });
    }
  };

  /**
   * Confirm delete competitor
   */
  const handleConfirmDelete = () => {
    if (selectedCompetitor) {
      logger.info('Deleting competitor from table', {
        correlationId,
        competitorId: selectedCompetitor.id,
        competitorName: selectedCompetitor.name,
      });

      deleteCompetitor(selectedCompetitor.id);

      toast.success('Competitor Deleted', {
        description: `${selectedCompetitor.name} has been removed from your list.`,
      });
    }
  };


  /**
   * Handle workflow trigger submission
   */
  const handleTriggerWorkflow = (params: WorkflowParameters) => {
    const result: WorkflowTriggerResult = {
      success: true,
      message: 'Workflow parameters captured successfully',
      parameters: params,
      timestamp: new Date().toISOString(),
    };

    // Store in localStorage for persistence
    const storedHistory = localStorage.getItem('workflow_trigger_history');
    const history = storedHistory ? JSON.parse(storedHistory) : [];
    history.push(result);
    localStorage.setItem('workflow_trigger_history', JSON.stringify(history));

    console.log('🚀 Workflow Triggered:', {
      competitorName: params.competitorName,
      website: params.website,
      googleAdvertiserId: params.googleAdvertiserId,
      timestamp: result.timestamp,
    });

    toast.success('Workflow Triggered Successfully', {
      description: `Analysis started for ${params.competitorName}`,
      duration: 4000,
    });
  };

  /**
   * Handle toggling monitoring status
   */
  const handleToggleMonitoring = (competitorId: string, isMonitoring: boolean) => {
    const competitor = competitors.find(c => c.id === competitorId);
    if (!competitor) return;

    logger.info('Toggling competitor monitoring status', {
      correlationId,
      competitorId,
      competitorName: competitor.name,
      previousStatus: competitor.isMonitoring,
      newStatus: isMonitoring,
    });

    toggleMonitoring(competitorId);

    toast.success(
      isMonitoring ? 'Monitoring Enabled' : 'Monitoring Disabled',
      {
        description: `${competitor.name} is now ${isMonitoring ? 'being actively monitored' : 'not being monitored'}.`,
      }
    );
  };

  /**
   * Handle running analysis for a competitor
   */
  const handleRunAnalysis = (competitor: Competitor) => {
    logUserInteraction('CompetitorsTable', 'run-analysis-clicked', {
      correlationId,
      competitorId: competitor.id,
      competitorName: competitor.name,
    });

    setSelectedCompetitor(competitor);
    setWorkflowDialogOpen(true);
  };

  /**
   * Handle opening scrape dialog for a competitor
   */
  const handleScrape = (competitor: Competitor) => {
    logUserInteraction('CompetitorsTable', 'scrape-clicked', {
      correlationId,
      competitorId: competitor.id,
      competitorName: competitor.name,
    });
    setSelectedCompetitor(competitor);
    setScrapeDialogOpen(true);
  };

  /**
   * Handle scrape completion
   */
  const handleScrapeComplete = (ads: Ad[]) => {
    if (!selectedCompetitor) return;
    toast.success(`Successfully scraped ads!`, {
      description: `${ads.length} ads scraped for ${selectedCompetitor.name}`,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button onClick={handleCreateCompetitor}>
          <Plus className="h-4 w-4 mr-2" />
          Add Competitor
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={competitors}
        meta={{
          onToggleMonitoring: handleToggleMonitoring,
          onRunAnalysis: handleRunAnalysis,
          onEdit: handleEditCompetitor,
          onScrape: handleScrape,
        }}
      />

      {/* Dialogs */}
      <WorkflowTriggerDialog
        competitor={selectedCompetitor}
        open={workflowDialogOpen}
        onOpenChange={setWorkflowDialogOpen}
        onSubmit={handleTriggerWorkflow}
      />

      <CompetitorFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        onSubmit={handleSubmitCompetitor}
        competitor={selectedCompetitor}
        mode={formMode}
      />

      <DeleteCompetitorDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        competitor={selectedCompetitor}
      />

      <GoogleAdsScrapeDialog
        competitor={selectedCompetitor}
        open={scrapeDialogOpen}
        onOpenChange={setScrapeDialogOpen}
        onScrapeComplete={handleScrapeComplete}
      />
    </div>
  );
}
