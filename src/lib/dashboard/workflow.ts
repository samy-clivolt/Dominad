/**
 * Workflow-related types and utilities for the Dominad application
 */

import { Competitor } from './types';
import { createChildLogger } from '@/lib/logger';

// Create workflow logger for structured logging
const workflowLogger = createChildLogger({ component: 'workflow' });

/**
 * Workflow parameters interface for triggering competitor analysis
 * @property competitorName - Name of the competitor (required)
 * @property website - Website URL of the competitor (required, must be valid URL)
 * @property googleAdvertiserId - Google Ads Advertiser ID (required, format: "AR-XXXXXXXXXX" or "ARXXXXXXXXXXXXXXXXXXXX")
 */
export interface WorkflowParameters {
  competitorName: string;
  website: string;
  googleAdvertiserId: string;
}

/**
 * Result of workflow parameter submission
 * @property success - Whether the workflow trigger was successful
 * @property message - Human-readable message describing the result
 * @property parameters - The workflow parameters that were submitted (optional)
 * @property timestamp - ISO date string of when the workflow was triggered
 */
export interface WorkflowTriggerResult {
  success: boolean;
  message: string;
  parameters?: WorkflowParameters;
  timestamp: string;
}

/**
 * Validates Google Advertiser ID format
 * Accepts two formats:
 * - "AR-" followed by 10 digits (e.g., AR-1234567890)
 * - "AR" followed by 20 digits (e.g., AR07273534039263281153)
 *
 * @param id - The Google Advertiser ID to validate
 * @returns true if valid, false otherwise
 *
 * @example
 * validateGoogleAdvertiserId("AR-1234567890") // returns true
 * validateGoogleAdvertiserId("AR07273534039263281153") // returns true
 * validateGoogleAdvertiserId("AR-123") // returns false (too short)
 * validateGoogleAdvertiserId("1234567890") // returns false (missing prefix)
 * validateGoogleAdvertiserId("") // returns false (empty)
 */
export function validateGoogleAdvertiserId(id: string): boolean {
  workflowLogger.debug('Validating Google Advertiser ID', {
    advertiserId: id?.substring(0, 5) + '***', // Partially mask for privacy
  });

  if (!id || typeof id !== 'string') {
    workflowLogger.warn('Invalid Google Advertiser ID: empty or non-string', {
      type: typeof id,
    });
    return false;
  }

  // Accept either AR-XXXXXXXXXX (10 digits) or ARXXXXXXXXXXXXXXXXXXXX (20 digits)
  const regex = /^AR(-\d{10}|\d{20})$/;
  const isValid = regex.test(id);

  if (!isValid) {
    workflowLogger.warn('Invalid Google Advertiser ID format', {
      advertiserId: id?.substring(0, 5) + '***',
      expectedFormat: 'AR-XXXXXXXXXX (10 digits) or ARXXXXXXXXXXXXXXXXXXXX (20 digits)',
    });
  } else {
    workflowLogger.debug('Google Advertiser ID validated successfully');
  }

  return isValid;
}

/**
 * Creates workflow parameters from a Competitor object
 *
 * @param competitor - The competitor object to create parameters from
 * @returns WorkflowParameters object ready for workflow submission
 *
 * @example
 * const params = createWorkflowParameters(competitor);
 * // Returns: { competitorName: "...", website: "...", googleAdvertiserId: "..." }
 */
export function createWorkflowParameters(competitor: Competitor): WorkflowParameters {
  workflowLogger.info('Creating workflow parameters', {
    competitorId: competitor.id,
    competitorName: competitor.name,
  });

  return {
    competitorName: competitor.name,
    website: competitor.website,
    googleAdvertiserId: competitor.googleAdvertiserId,
  };
}

/**
 * Validates a complete WorkflowParameters object
 *
 * @param params - The workflow parameters to validate
 * @returns Object with isValid boolean and error message (if invalid)
 */
export function validateWorkflowParameters(params: WorkflowParameters): {
  isValid: boolean;
  error?: string;
} {
  workflowLogger.debug('Validating workflow parameters', {
    competitorName: params.competitorName,
    website: params.website,
  });

  if (!params.competitorName || params.competitorName.trim().length === 0) {
    workflowLogger.warn('Workflow validation failed: missing competitor name');
    return { isValid: false, error: 'Competitor name is required' };
  }

  // Basic URL validation
  try {
    new URL(params.website);
  } catch {
    workflowLogger.warn('Workflow validation failed: invalid website URL', {
      website: params.website,
    });
    return { isValid: false, error: 'Website must be a valid URL' };
  }

  if (!validateGoogleAdvertiserId(params.googleAdvertiserId)) {
    workflowLogger.warn('Workflow validation failed: invalid Google Advertiser ID');
    return {
      isValid: false,
      error: 'Invalid Google Advertiser ID format. Expected: AR-XXXXXXXXXX (10 digits) or ARXXXXXXXXXXXXXXXXXXXX (20 digits)',
    };
  }

  workflowLogger.info('Workflow parameters validated successfully', {
    competitorName: params.competitorName,
  });

  return { isValid: true };
}
