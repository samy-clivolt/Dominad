/**
 * Logging Examples
 *
 * This file demonstrates various logging patterns and best practices
 * for the Dominad application.
 */

import { logger, createChildLogger } from '@/lib/logger';
import { correlationIdStore, generateCorrelationId } from '@/lib/logger/correlation';

// ============================================================================
// Example 1: Basic Logging
// ============================================================================

export function basicLoggingExample() {
  // Simple info log
  logger.info('Application started');

  // Log with context
  logger.info('User logged in', {
    userId: '123',
    email: 'user@example.com',
    loginMethod: 'oauth',
  });

  // Warning log
  logger.warn('API rate limit approaching', {
    remainingRequests: 10,
    resetTime: new Date().toISOString(),
  });

  // Error log
  try {
    throw new Error('Database connection failed');
  } catch (error) {
    logger.error('Failed to connect to database', {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      failedOperation: 'database-connection',
    });
  }
}

// ============================================================================
// Example 2: Child Loggers
// ============================================================================

export function childLoggerExample() {
  // Create a child logger with persistent context
  const workflowLogger = createChildLogger({
    component: 'workflow',
    workflowId: 'wf_123',
  });

  // All logs will include the context
  workflowLogger.info('Workflow started');
  workflowLogger.info('Step 1: Data validation');
  workflowLogger.info('Step 2: Processing');
  workflowLogger.info('Workflow completed');

  // Create another child logger with additional context
  const stepLogger = workflowLogger.child({
    step: 'data-validation',
    stepIndex: 1,
  });

  stepLogger.debug('Validating input data');
  stepLogger.info('Validation completed');
}

// ============================================================================
// Example 3: Correlation IDs
// ============================================================================

export async function correlationIdExample() {
  const correlationId = generateCorrelationId();

  // Run code within correlation ID context
  correlationIdStore.run(correlationId, async () => {
    logger.info('Background job started');

    // Simulate async operation
    await processData();

    logger.info('Background job completed');
  });

  // Get correlation ID from context
  const currentCorrelationId = correlationIdStore.get();
  console.log('Current correlation ID:', currentCorrelationId);
}

async function processData() {
  // This will automatically include the correlation ID from the context
  logger.debug('Processing data');
  await new Promise(resolve => setTimeout(resolve, 100));
}

// ============================================================================
// Example 4: Error Logging with Context
// ============================================================================

export async function errorLoggingExample() {
  const operationLogger = createChildLogger({
    operation: 'competitor-analysis',
    competitorId: 'comp_123',
  });

  try {
    // Simulate an operation that fails
    await analyzeCompetitor('comp_123');
  } catch (error) {
    operationLogger.error('Competitor analysis failed', {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      errorStack: error instanceof Error ? error.stack : undefined,
      failedOperation: 'competitor-analysis',
      competitorId: 'comp_123',
    });

    // Re-throw or handle error
    throw error;
  }
}

async function analyzeCompetitor(id: string) {
  throw new Error('External API timeout');
}

// ============================================================================
// Example 5: API Request Logging
// ============================================================================

export async function apiRequestLoggingExample() {
  const apiLogger = createChildLogger({ component: 'api-client' });

  const startTime = Date.now();
  const url = 'https://api.example.com/data';
  const method = 'POST';

  try {
    apiLogger.info('API request started', {
      method,
      url,
      requestBody: { query: 'example' },
    });

    // Simulate API call
    const response = await fetch(url, {
      method,
      body: JSON.stringify({ query: 'example' }),
    });

    const duration = Date.now() - startTime;

    apiLogger.info('API request completed', {
      method,
      url,
      statusCode: response.status,
      duration,
    });

    return await response.json();
  } catch (error) {
    const duration = Date.now() - startTime;

    apiLogger.error('API request failed', {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      method,
      url,
      duration,
      failedOperation: 'api-request',
    });

    throw error;
  }
}

// ============================================================================
// Example 6: Workflow Lifecycle Logging
// ============================================================================

export async function workflowLifecycleExample() {
  const workflowLogger = createChildLogger({
    workflowName: 'competitor-analysis',
  });

  // Start
  workflowLogger.info('Workflow started', {
    workflowStatus: 'started',
    parameters: {
      competitorName: 'Acme Corp',
      website: 'https://acme.com',
    },
  });

  // In progress
  workflowLogger.info('Workflow step completed', {
    workflowStatus: 'in_progress',
    stepName: 'data-collection',
    stepIndex: 1,
  });

  // Completed
  workflowLogger.info('Workflow completed', {
    workflowStatus: 'completed',
    result: {
      competitorsFound: 5,
      dataPoints: 120,
    },
  });
}

// ============================================================================
// Example 7: Agent Execution Logging
// ============================================================================

export async function agentExecutionExample() {
  const agentLogger = createChildLogger({
    agentName: 'sample_agent',
  });

  agentLogger.info('Agent execution started', {
    model: 'gpt-4',
    tools: ['setPlan', 'updatePlanProgress', 'completePlan'],
    input: 'Analyze competitor website',
  });

  // Tool execution
  agentLogger.info('Tool executed', {
    toolName: 'setPlan',
    parameters: {
      steps: ['Research competitor', 'Analyze data', 'Generate report'],
    },
  });

  // Completion
  agentLogger.info('Agent execution completed', {
    outputLength: 1500,
    tokensUsed: 850,
    duration: 3500,
  });
}

// ============================================================================
// Example 8: Database Operation Logging
// ============================================================================

export async function databaseLoggingExample() {
  // Note: This uses the future database logger
  // Uncomment when database is integrated

  /*
  import { logQuery, logQueryError } from '@/lib/db/logger';

  const startTime = Date.now();
  const query = 'SELECT * FROM competitors WHERE id = ?';
  const params = ['comp_123'];

  try {
    const result = await db.query(query, params);
    logQuery(query, params, Date.now() - startTime);
    return result;
  } catch (error) {
    logQueryError(query, params, error);
    throw error;
  }
  */
}

// ============================================================================
// Example 9: Form Submission Logging
// ============================================================================

export async function formSubmissionExample() {
  const formLogger = createChildLogger({
    component: 'WorkflowTriggerDialog',
  });

  // Form opened
  formLogger.info('Workflow dialog opened', {
    competitorId: 'comp_123',
    competitorName: 'Acme Corp',
  });

  // Form validation
  const formData = {
    competitorName: 'Acme Corp',
    website: 'https://acme.com',
    googleAdvertiserId: 'AR-1234567890',
  };

  formLogger.debug('Form data validated', {
    formData,
  });

  // Form submission
  try {
    formLogger.info('Workflow submission started', formData);

    // Simulate submission
    await submitWorkflow(formData);

    formLogger.info('Workflow submitted successfully', {
      competitorName: formData.competitorName,
    });
  } catch (error) {
    formLogger.error('Workflow submission failed', {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      formData,
      failedOperation: 'workflow-submission',
    });

    throw error;
  }
}

async function submitWorkflow(data: any) {
  // Simulate submission
  await new Promise(resolve => setTimeout(resolve, 500));
}

// ============================================================================
// Example 10: Performance Monitoring
// ============================================================================

export async function performanceMonitoringExample() {
  const perfLogger = createChildLogger({
    component: 'performance',
  });

  const operationName = 'data-processing';
  const startTime = Date.now();

  try {
    // Simulate expensive operation
    await expensiveOperation();

    const duration = Date.now() - startTime;

    // Log performance metrics
    perfLogger.info('Operation completed', {
      operation: operationName,
      duration,
      status: 'success',
    });

    // Warn if operation is slow
    if (duration > 5000) {
      perfLogger.warn('Slow operation detected', {
        operation: operationName,
        duration,
        threshold: 5000,
      });
    }
  } catch (error) {
    const duration = Date.now() - startTime;

    perfLogger.error('Operation failed', {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      operation: operationName,
      duration,
    });
  }
}

async function expensiveOperation() {
  await new Promise(resolve => setTimeout(resolve, 1000));
}

// ============================================================================
// Run Examples (for testing)
// ============================================================================

export async function runAllExamples() {
  console.log('Running logging examples...\n');

  console.log('1. Basic Logging');
  basicLoggingExample();

  console.log('\n2. Child Loggers');
  childLoggerExample();

  console.log('\n3. Correlation IDs');
  await correlationIdExample();

  console.log('\n4. Error Logging');
  try {
    await errorLoggingExample();
  } catch (error) {
    // Expected
  }

  console.log('\n5. API Request Logging');
  try {
    await apiRequestLoggingExample();
  } catch (error) {
    // Expected
  }

  console.log('\n6. Workflow Lifecycle');
  await workflowLifecycleExample();

  console.log('\n7. Agent Execution');
  await agentExecutionExample();

  console.log('\n9. Form Submission');
  await formSubmissionExample();

  console.log('\n10. Performance Monitoring');
  await performanceMonitoringExample();

  console.log('\nAll examples completed!');
}

// Uncomment to run examples
// runAllExamples().catch(console.error);
