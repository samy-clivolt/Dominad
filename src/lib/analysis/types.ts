/**
 * Analysis-specific type definitions for ad analysis features
 */

import { z } from 'zod';

/**
 * Zod schema for bulk analysis results
 */
export const BulkAnalysisResultSchema = z.object({
  patterns: z.array(z.object({
    name: z.string(),
    description: z.string(),
    frequency: z.number(),
    examples: z.array(z.string()),
  })),
  themes: z.array(z.object({
    name: z.string(),
    description: z.string(),
    adsCount: z.number(),
  })),
  strategyEvolution: z.object({
    description: z.string(),
    timeline: z.array(z.object({
      period: z.string(),
      changes: z.array(z.string()),
    })),
  }).optional(),
  recommendations: z.array(z.string()),
  keyInsights: z.array(z.string()),
  metrics: z.object({
    totalAdsAnalyzed: z.number(),
    dateRange: z.string(),
    regionsAnalyzed: z.array(z.string()),
  }).optional(),
});

/**
 * Bulk analysis result structure
 */
export type BulkAnalysisResult = z.infer<typeof BulkAnalysisResultSchema>;

/**
 * Zod schema for component analysis results
 */
export const ComponentAnalysisResultSchema = z.object({
  aspect: z.string(),
  aspectInsights: z.array(z.object({
    insight: z.string(),
    strength: z.enum(['high', 'medium', 'low']),
    relevance: z.string(),
  })),
  bestExamples: z.array(z.object({
    adId: z.string(),
    adTitle: z.string(),
    example: z.string(),
    whyItWorks: z.string(),
  })),
  weaknesses: z.array(z.object({
    issue: z.string(),
    impact: z.string(),
    suggestion: z.string(),
  })),
  recommendations: z.array(z.string()),
  metrics: z.object({
    totalAdsAnalyzed: z.number(),
    aspectCoverage: z.string(),
    averageEffectiveness: z.string(),
  }).optional(),
});

/**
 * Component analysis result structure
 */
export type ComponentAnalysisResult = z.infer<typeof ComponentAnalysisResultSchema>;

/**
 * Zod schema for landing page analysis results
 */
export const LandingPageReportResultSchema = z.object({
  cohesionScore: z.number().min(0).max(100),
  cohesionAnalysis: z.string(),
  gapAnalysis: z.array(z.object({
    category: z.string(),
    gap: z.string(),
    impact: z.string(),
    priority: z.enum(['high', 'medium', 'low']),
  })),
  recommendations: z.array(z.string()),
  strengths: z.array(z.object({
    area: z.string(),
    description: z.string(),
  })),
  weaknesses: z.array(z.object({
    area: z.string(),
    description: z.string(),
    improvement: z.string(),
  })),
  messageConsistency: z.object({
    score: z.number().min(0).max(100),
    analysis: z.string(),
    inconsistencies: z.array(z.string()),
  }).optional(),
  conversionOptimization: z.object({
    suggestions: z.array(z.string()),
    priorityAreas: z.array(z.string()),
  }).optional(),
});

/**
 * Landing page analysis result structure
 */
export type LandingPageReportResult = z.infer<typeof LandingPageReportResultSchema>;

/**
 * Zod schema for image and text batch analysis results
 */
export const ImageTextBatchAnalysisResultSchema = z.object({
  imageAdsAnalyzed: z.number(),
  textAdsAnalyzed: z.number(),
  imageInsights: z.object({
    textExtractionSummary: z.string(),
    brandConsistency: z.string(),
    visualPatterns: z.array(z.object({
      pattern: z.string(),
      frequency: z.number(),
      description: z.string(),
    })),
  }).optional(),
  textInsights: z.object({
    messagingThemes: z.array(z.object({
      theme: z.string(),
      frequency: z.number(),
      description: z.string(),
    })),
    valuePropPatterns: z.array(z.string()),
    keywordAnalysis: z.object({
      topKeywords: z.array(z.string()),
      emotionalTone: z.string(),
    }),
  }).optional(),
  crossFormatComparison: z.object({
    imageVsTextEffectiveness: z.string(),
    complementaryInsights: z.array(z.string()),
    formatRecommendations: z.array(z.string()),
  }),
  keyInsights: z.array(z.string()),
  recommendations: z.array(z.string()),
  patterns: z.array(z.object({
    name: z.string(),
    description: z.string(),
    occurrences: z.number(),
  })),
});

/**
 * Image and text batch analysis result structure
 */
export type ImageTextBatchAnalysisResult = z.infer<typeof ImageTextBatchAnalysisResultSchema>;

/**
 * Analysis progress status
 */
export interface AnalysisProgress {
  reportId: string;
  status: 'pending' | 'analyzing' | 'completed' | 'failed';
  progress: number; // 0-100
  currentStep?: string;
  error?: string;
}
