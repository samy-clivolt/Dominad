/**
 * Base context interface for all logging operations
 * Contains common metadata fields that can be attached to any log entry
 */
export interface LogContext {
  /** Unique ID to track request flows across async operations */
  correlationId?: string;
  /** User identifier if available */
  userId?: string;
  /** Task or workflow identifier */
  taskId?: string;
  /** Name of the agent executing the operation */
  agentName?: string;
  /** Name of the tool being executed */
  toolName?: string;
  /** Current step in workflow/plan */
  stepIndex?: number;
  /** ISO timestamp (added automatically by logger) */
  timestamp?: string;
  /** Environment (dev, staging, prod) */
  environment?: string;
  /** Allow additional custom fields */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Error context for logging errors with full details
 * Extends LogContext to include error-specific information
 */
export interface ErrorContext extends LogContext {
  /** Error object or value */
  error: Error | unknown;
  /** Human-readable error message */
  errorMessage: string;
  /** Stack trace */
  errorStack?: string;
  /** Application-specific error code */
  errorCode?: string;
  /** Description of operation that failed */
  failedOperation?: string;
}

/**
 * API call context for logging external API interactions
 * Extends LogContext to include request/response details
 */
export interface APICallContext extends LogContext {
  /** HTTP method (GET, POST, etc.) */
  method: string;
  /** API endpoint URL */
  url: string;
  /** Request payload (sanitized) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  requestBody?: any;
  /** HTTP status code */
  responseStatus?: number;
  /** Response payload (sanitized) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  responseBody?: any;
  /** Request duration in milliseconds */
  duration?: number;
}

/**
 * Workflow context for logging workflow lifecycle events
 * Extends LogContext to include workflow-specific information
 */
export interface WorkflowContext extends LogContext {
  /** Name of the workflow */
  workflowName: string;
  /** Current workflow status */
  workflowStatus: 'started' | 'in_progress' | 'completed' | 'failed' | 'blocked';
  /** Current step name */
  stepName?: string;
  /** Current step status */
  stepStatus?: string;
  /** Workflow parameters */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  parameters?: Record<string, any>;
  /** Workflow result */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result?: any;
}

/**
 * Competitor context for logging competitor-related operations
 * Extends LogContext to include competitor-specific information
 */
export interface CompetitorContext extends LogContext {
  /** Competitor ID */
  competitorId?: string;
  /** Competitor name */
  competitorName?: string;
  /** Operation type */
  operation?: 'create' | 'read' | 'update' | 'delete' | 'toggle_monitoring';
  /** Fields that were changed in the operation */
  changedFields?: string[];
  /** Previous values before the operation */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  previousValues?: Record<string, any>;
  /** New values after the operation */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  newValues?: Record<string, any>;
}

/**
 * Form context for logging form interactions
 * Extends LogContext to include form-specific information
 */
export interface FormContext extends LogContext {
  /** Name of the form */
  formName?: string;
  /** Form mode (create or edit) */
  formMode?: 'create' | 'edit';
  /** Form action */
  formAction?: 'open' | 'submit' | 'close' | 'validate';
  /** Validation errors if any */
  validationErrors?: string[];
}

/**
 * Next.js-specific error context for comprehensive error logging
 * Extends ErrorContext to include Next.js-specific metadata
 */
export interface NextJSErrorContext extends ErrorContext {
  /** Error severity level for prioritization */
  severity?: 'critical' | 'error' | 'warning';
  /** Flag indicating if this is a hydration mismatch error */
  isHydrationError?: boolean;
  /** Detailed hydration error information */
  hydrationDetails?: {
    expected: string;
    received: string;
  };
  /** React component hierarchy when error occurred */
  componentTree?: string[];
  /** Execution environment where error occurred */
  environment?: 'client' | 'server' | 'edge';
  /** Current page route */
  pageRoute?: string;
  /** Route parameters */
  pageParams?: Record<string, string>;
  /** Flag indicating if this is a server-side rendering error */
  isSSRError?: boolean;
  /** Flag indicating if this is a build-time error */
  isBuildError?: boolean;
  /** Browser user agent string */
  userAgent?: string;
  /** Parsed browser information */
  browserInfo?: {
    name: string;
    version: string;
  };
  /** Error digest from Next.js (for production errors) */
  digest?: string;
}
