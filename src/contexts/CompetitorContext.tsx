'use client';

import React, { createContext, useState, useCallback, useEffect } from 'react';
import { logger, sanitizeBody } from '@/lib/logger';
import { generateCorrelationId } from '@/lib/logger/correlation';
import type { Competitor } from '@/lib/dashboard/types';
import type { CompetitorContext as CompetitorLogContext } from '@/lib/logger/types';
import { toast } from 'sonner';

/**
 * Competitor context interface defining state and operations
 */
interface CompetitorContextType {
  competitors: Competitor[];
  loading: boolean;
  error: string | null;
  correlationId: string;
  createCompetitor: (competitor: Omit<Competitor, 'id'>) => Promise<void>;
  updateCompetitor: (id: string, updates: Partial<Competitor>) => Promise<void>;
  deleteCompetitor: (id: string) => Promise<void>;
  toggleMonitoring: (id: string) => Promise<void>;
  getCompetitorById: (id: string) => Competitor | undefined;
  getActiveCompetitors: () => Competitor[];
  refreshCompetitors: () => Promise<void>;
}

/**
 * Create the competitor context
 */
export const CompetitorContext = createContext<CompetitorContextType | undefined>(undefined);

/**
 * Competitor provider component
 * Manages global competitor state with comprehensive logging and API integration
 */
export function CompetitorProvider({ children }: { children: React.ReactNode }) {
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [correlationId] = useState<string>(() => {
    // Try to get from session storage first, otherwise generate new one
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem('dashboard_correlation_id');
      if (stored) return stored;
    }
    return generateCorrelationId();
  });

  // Store correlation ID in session storage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('dashboard_correlation_id', correlationId);
    }
  }, [correlationId]);

  /**
   * Fetch competitors from API
   */
  const fetchCompetitors = useCallback(async () => {
    try {
      logger.info('Fetching competitors from API', { correlationId });
      setLoading(true);

      const response = await fetch('/api/competitors');
      if (!response.ok) {
        throw new Error(`Failed to fetch competitors: ${response.statusText}`);
      }

      const data = await response.json();
      setCompetitors(data.competitors || []);
      setError(null);

      logger.info('Competitors fetched successfully', {
        correlationId,
        competitorCount: data.competitors?.length || 0,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      logger.error('Failed to fetch competitors', {
        correlationId,
        error: err,
        errorMessage,
        failedOperation: 'fetch-competitors',
      });
      setError(errorMessage);
      toast.error('Failed to load competitors');
    } finally {
      setLoading(false);
    }
  }, [correlationId]);

  // Initialize state with API data
  useEffect(() => {
    fetchCompetitors();
  }, [fetchCompetitors]);

  /**
   * Create a new competitor
   */
  const createCompetitor = useCallback(
    async (competitorData: Omit<Competitor, 'id'>) => {
      try {
        const logContext: Partial<CompetitorLogContext> = {
          correlationId,
          competitorName: competitorData.name,
          operation: 'create',
          newValues: sanitizeBody(competitorData),
        };

        logger.info('Creating new competitor', logContext);

        const response = await fetch('/api/competitors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(competitorData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create competitor');
        }

        const newCompetitor = await response.json();
        setCompetitors((prev) => [...prev, newCompetitor]);

        logger.info('Competitor created successfully', {
          ...logContext,
          competitorId: newCompetitor.id,
          totalCompetitors: competitors.length + 1,
        });

        toast.success('Competitor created successfully');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        logger.error('Failed to create competitor', {
          correlationId,
          error: err,
          errorMessage,
          failedOperation: 'create-competitor',
          newValues: sanitizeBody(competitorData),
        });
        setError(errorMessage);
        toast.error(`Failed to create competitor: ${errorMessage}`);
      }
    },
    [correlationId, competitors.length]
  );

  /**
   * Update an existing competitor
   */
  const updateCompetitor = useCallback(
    async (id: string, updates: Partial<Competitor>) => {
      try {
        const competitor = competitors.find((c) => c.id === id);
        if (!competitor) {
          logger.warn('Competitor not found for update', {
            correlationId,
            competitorId: id,
            operation: 'update',
          });
          toast.error('Competitor not found');
          return;
        }

        const changedFields = Object.keys(updates);
        const previousValues: Record<string, unknown> = {};
        changedFields.forEach((field) => {
          previousValues[field] = competitor[field as keyof Competitor];
        });

        const logContext: CompetitorLogContext = {
          correlationId,
          competitorId: id,
          competitorName: competitor.name,
          operation: 'update',
          changedFields,
          previousValues: sanitizeBody(previousValues),
          newValues: sanitizeBody(updates),
        };

        logger.info('Updating competitor', logContext);

        const response = await fetch(`/api/competitors/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to update competitor');
        }

        const updatedCompetitor = await response.json();
        setCompetitors((prev) => prev.map((c) => (c.id === id ? updatedCompetitor : c)));

        logger.info('Competitor updated successfully', logContext);
        toast.success('Competitor updated successfully');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        logger.error('Failed to update competitor', {
          correlationId,
          competitorId: id,
          error: err,
          errorMessage,
          failedOperation: 'update-competitor',
          newValues: sanitizeBody(updates),
        });
        setError(errorMessage);
        toast.error(`Failed to update competitor: ${errorMessage}`);
      }
    },
    [competitors, correlationId]
  );

  /**
   * Delete a competitor
   */
  const deleteCompetitor = useCallback(
    async (id: string) => {
      try {
        const competitor = competitors.find((c) => c.id === id);
        if (!competitor) {
          logger.warn('Competitor not found for deletion', {
            correlationId,
            competitorId: id,
            operation: 'delete',
          });
          toast.error('Competitor not found');
          return;
        }

        const logContext: CompetitorLogContext = {
          correlationId,
          competitorId: id,
          competitorName: competitor.name,
          operation: 'delete',
          previousValues: sanitizeBody(competitor),
        };

        logger.info('Deleting competitor', logContext);

        const response = await fetch(`/api/competitors/${id}`, {
          method: 'DELETE',
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to delete competitor');
        }

        setCompetitors((prev) => prev.filter((c) => c.id !== id));

        logger.info('Competitor deleted successfully', {
          ...logContext,
          totalCompetitors: competitors.length - 1,
        });

        toast.success('Competitor deleted successfully');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        logger.error('Failed to delete competitor', {
          correlationId,
          competitorId: id,
          error: err,
          errorMessage,
          failedOperation: 'delete-competitor',
        });
        setError(errorMessage);
        toast.error(`Failed to delete competitor: ${errorMessage}`);
      }
    },
    [competitors, correlationId]
  );

  /**
   * Toggle monitoring status for a competitor
   */
  const toggleMonitoring = useCallback(
    async (id: string) => {
      try {
        const competitor = competitors.find((c) => c.id === id);
        if (!competitor) {
          logger.warn('Competitor not found for toggle monitoring', {
            correlationId,
            competitorId: id,
            operation: 'toggle_monitoring',
          });
          toast.error('Competitor not found');
          return;
        }

        const newMonitoringStatus = !competitor.isMonitoring;

        const logContext: CompetitorLogContext = {
          correlationId,
          competitorId: id,
          competitorName: competitor.name,
          operation: 'toggle_monitoring',
          changedFields: ['isMonitoring'],
          previousValues: { isMonitoring: competitor.isMonitoring },
          newValues: { isMonitoring: newMonitoringStatus },
        };

        logger.info('Toggling competitor monitoring status', logContext);

        const response = await fetch(`/api/competitors/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isMonitoring: newMonitoringStatus }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to toggle monitoring');
        }

        const updatedCompetitor = await response.json();
        setCompetitors((prev) => prev.map((c) => (c.id === id ? updatedCompetitor : c)));

        logger.info('Competitor monitoring status toggled successfully', logContext);
        toast.success(
          `Monitoring ${newMonitoringStatus ? 'enabled' : 'disabled'} for ${competitor.name}`
        );
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        logger.error('Failed to toggle competitor monitoring', {
          correlationId,
          competitorId: id,
          error: err,
          errorMessage,
          failedOperation: 'toggle-monitoring',
        });
        setError(errorMessage);
        toast.error(`Failed to toggle monitoring: ${errorMessage}`);
      }
    },
    [competitors, correlationId]
  );

  /**
   * Get competitor by ID
   */
  const getCompetitorById = useCallback(
    (id: string): Competitor | undefined => {
      logger.debug('Fetching competitor by ID', {
        correlationId,
        competitorId: id,
        operation: 'read',
      });
      return competitors.find((c) => c.id === id);
    },
    [competitors, correlationId]
  );

  /**
   * Get all active competitors (monitoring enabled)
   */
  const getActiveCompetitors = useCallback((): Competitor[] => {
    logger.debug('Fetching active competitors', {
      correlationId,
      operation: 'read',
    });
    return competitors.filter((c) => c.isMonitoring);
  }, [competitors, correlationId]);

  const value: CompetitorContextType = {
    competitors,
    loading,
    error,
    correlationId,
    createCompetitor,
    updateCompetitor,
    deleteCompetitor,
    toggleMonitoring,
    getCompetitorById,
    getActiveCompetitors,
    refreshCompetitors: fetchCompetitors,
  };

  return <CompetitorContext.Provider value={value}>{children}</CompetitorContext.Provider>;
}
