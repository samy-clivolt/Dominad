'use client';

import { useContext, useEffect } from 'react';
import { CompetitorContext } from '@/contexts/CompetitorContext';
import { logger } from '@/lib/logger';

/**
 * Custom hook for accessing competitor context
 * Provides type-safe access to competitor state and operations
 *
 * @throws Error if used outside of CompetitorProvider
 * @returns CompetitorContext value
 *
 * @example
 * const { competitors, createCompetitor, updateCompetitor } = useCompetitors();
 */
export function useCompetitors() {
  const context = useContext(CompetitorContext);

  if (context === undefined) {
    const error = new Error(
      'useCompetitors must be used within a CompetitorProvider. ' +
      'Ensure your component is wrapped with <CompetitorProvider>.'
    );

    logger.error('useCompetitors hook used outside of CompetitorProvider', {
      error,
      errorMessage: error.message,
      failedOperation: 'hook-initialization',
    });

    throw error;
  }

  // Log hook initialization (only once per component mount)
  useEffect(() => {
    logger.debug('useCompetitors hook initialized', {
      correlationId: context.correlationId,
      competitorCount: context.competitors.length,
    });
  }, [context.correlationId, context.competitors.length]);

  return context;
}
