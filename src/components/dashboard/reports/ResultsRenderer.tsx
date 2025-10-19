import { ComponentAnalysisResults } from './ComponentAnalysisResults';
import { BulkAnalysisResults } from './BulkAnalysisResults';
import { LandingPageAnalysisResults } from './LandingPageAnalysisResults';
import type {
  AnalysisResults,
  BulkAnalysisResult,
  ComponentAnalysisResult,
  LandingPageAnalysisResult,
} from '@/lib/dashboard/types';

interface ResultsRendererProps {
  results: AnalysisResults | string;
  analysisType: string;
}

// Type guard functions
function isBulkAnalysisResult(results: unknown): results is BulkAnalysisResult {
  if (typeof results !== 'object' || results === null) return false;
  const r = results as Record<string, unknown>;
  return (
    Array.isArray(r.patterns) &&
    Array.isArray(r.themes) &&
    Array.isArray(r.recommendations) &&
    Array.isArray(r.keyInsights)
  );
}

function isComponentAnalysisResult(results: unknown): results is ComponentAnalysisResult {
  if (typeof results !== 'object' || results === null) return false;
  const r = results as Record<string, unknown>;
  return (
    typeof r.aspect === 'string' &&
    Array.isArray(r.aspectInsights) &&
    Array.isArray(r.recommendations)
  );
}

function isLandingPageAnalysisResult(results: unknown): results is LandingPageAnalysisResult {
  if (typeof results !== 'object' || results === null) return false;
  const r = results as Record<string, unknown>;
  return (
    typeof r.valueProposition === 'object' &&
    r.valueProposition !== null &&
    Array.isArray(r.callsToAction)
  );
}

export function ResultsRenderer({ results, analysisType }: ResultsRendererProps) {
  // Parse string results if needed
  let parsedResults: AnalysisResults;
  if (typeof results === 'string') {
    try {
      parsedResults = JSON.parse(results);
    } catch (error) {
      console.error('Failed to parse results JSON:', error);
      return (
        <div className="text-sm bg-muted p-4 rounded-lg">
          <pre className="whitespace-pre-wrap">{results}</pre>
        </div>
      );
    }
  } else {
    parsedResults = results;
  }

  // Route to appropriate component based on analysis type and result structure
  if (analysisType === 'component-specific' && isComponentAnalysisResult(parsedResults)) {
    return <ComponentAnalysisResults results={parsedResults} />;
  }

  if (analysisType === 'bulk-ads' && isBulkAnalysisResult(parsedResults)) {
    return <BulkAnalysisResults results={parsedResults} />;
  }

  if (analysisType === 'landing-page-full' && isLandingPageAnalysisResult(parsedResults)) {
    return <LandingPageAnalysisResults results={parsedResults} />;
  }

  // Fallback to formatted JSON display
  return (
    <div className="space-y-4">
      {typeof parsedResults === 'object' && parsedResults !== null ? (
        Object.entries(parsedResults).map(([key, value]) => (
          <div key={key}>
            <h4 className="font-semibold capitalize mb-2 text-sm">
              {key.replace(/_/g, ' ').replace(/-/g, ' ')}
            </h4>
            <div className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
              {typeof value === 'object' ? (
                <pre className="whitespace-pre-wrap overflow-x-auto">
                  {JSON.stringify(value, null, 2)}
                </pre>
              ) : (
                <p>{String(value)}</p>
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="text-sm bg-muted p-4 rounded-lg">
          <pre className="whitespace-pre-wrap">{String(parsedResults)}</pre>
        </div>
      )}
    </div>
  );
}
