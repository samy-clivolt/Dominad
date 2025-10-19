"use client";

/**
 * Google Ad Preview Component
 *
 * This component renders a Google Ads text ad preview with realistic
 * Google Search result appearance. It provides an editable form with
 * real-time character counting and validation feedback.
 */

import React from 'react';
import { cn } from '@/lib/utils';
import type { GoogleAdData, ItemData } from '@/lib/canvas/types';
import { AD_FIELD_LIMITS } from '@/lib/canvas/google-ads-types';
import {
  validateHeadline,
  validateDescription,
  validateUrl,
  getCharacterCountStatus,
  getCharacterCountClass,
  formatDisplayUrl,
} from '@/lib/canvas/google-ads-validation';
import { ExternalLink } from 'lucide-react';

interface GoogleAdPreviewProps {
  data: GoogleAdData;
  onUpdateData: (updater: (prev: ItemData) => ItemData) => void;
}

/**
 * Google Ad Preview Component
 *
 * Displays a realistic Google Search ad preview and provides
 * editable form fields with character limit validation.
 */
export function GoogleAdPreview({ data, onUpdateData }: GoogleAdPreviewProps) {
  const { expanded_text_ad, final_urls } = data;

  // Character count statuses
  const headline1Status = getCharacterCountStatus(
    expanded_text_ad.headline_part1.length,
    AD_FIELD_LIMITS.HEADLINE_MAX
  );
  const headline2Status = getCharacterCountStatus(
    expanded_text_ad.headline_part2.length,
    AD_FIELD_LIMITS.HEADLINE_MAX
  );
  const descriptionStatus = getCharacterCountStatus(
    expanded_text_ad.description.length,
    AD_FIELD_LIMITS.DESCRIPTION_MAX
  );
  const path1Status = getCharacterCountStatus(
    expanded_text_ad.path1?.length || 0,
    AD_FIELD_LIMITS.PATH_MAX
  );
  const path2Status = getCharacterCountStatus(
    expanded_text_ad.path2?.length || 0,
    AD_FIELD_LIMITS.PATH_MAX
  );

  // Validation results
  const headline1Valid = validateHeadline(expanded_text_ad.headline_part1);
  const headline2Valid = validateHeadline(expanded_text_ad.headline_part2);
  const descriptionValid = validateDescription(expanded_text_ad.description);
  const urlValid = validateUrl(final_urls[0] || '');

  // Format display URL
  const displayUrl = formatDisplayUrl(
    final_urls[0] || '',
    expanded_text_ad.path1,
    expanded_text_ad.path2
  );

  // Combined headline for preview
  const fullHeadline = [
    expanded_text_ad.headline_part1,
    expanded_text_ad.headline_part2
  ]
    .filter(Boolean)
    .join(' | ');

  // Update handlers
  const updateHeadline1 = (value: string) => {
    onUpdateData((prev) => {
      const gad = prev as GoogleAdData;
      return {
        ...gad,
        expanded_text_ad: {
          ...gad.expanded_text_ad,
          headline_part1: value.slice(0, AD_FIELD_LIMITS.HEADLINE_MAX),
        },
      } as ItemData;
    });
  };

  const updateHeadline2 = (value: string) => {
    onUpdateData((prev) => {
      const gad = prev as GoogleAdData;
      return {
        ...gad,
        expanded_text_ad: {
          ...gad.expanded_text_ad,
          headline_part2: value.slice(0, AD_FIELD_LIMITS.HEADLINE_MAX),
        },
      } as ItemData;
    });
  };

  const updateDescription = (value: string) => {
    onUpdateData((prev) => {
      const gad = prev as GoogleAdData;
      return {
        ...gad,
        expanded_text_ad: {
          ...gad.expanded_text_ad,
          description: value.slice(0, AD_FIELD_LIMITS.DESCRIPTION_MAX),
        },
      } as ItemData;
    });
  };

  const updatePath1 = (value: string) => {
    onUpdateData((prev) => {
      const gad = prev as GoogleAdData;
      return {
        ...gad,
        expanded_text_ad: {
          ...gad.expanded_text_ad,
          path1: value.slice(0, AD_FIELD_LIMITS.PATH_MAX),
        },
      } as ItemData;
    });
  };

  const updatePath2 = (value: string) => {
    onUpdateData((prev) => {
      const gad = prev as GoogleAdData;
      return {
        ...gad,
        expanded_text_ad: {
          ...gad.expanded_text_ad,
          path2: value.slice(0, AD_FIELD_LIMITS.PATH_MAX),
        },
      } as ItemData;
    });
  };

  const updateFinalUrl = (value: string) => {
    onUpdateData((prev) => {
      const gad = prev as GoogleAdData;
      return {
        ...gad,
        final_urls: [value],
      } as ItemData;
    });
  };

  return (
    <div className="space-y-6">
      {/* Preview Section */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <span className="inline-block rounded border border-gray-400 px-1.5 py-0.5 text-[10px] font-medium text-gray-700">
            Ad
          </span>
          <span className="text-xs text-gray-500">Preview</span>
        </div>

        {/* Display URL */}
        <div className="mb-1 flex items-center gap-1">
          <ExternalLink className="h-3 w-3 text-green-600" />
          <div className="text-sm text-green-600">
            {displayUrl || 'example.com'}
          </div>
        </div>

        {/* Headline */}
        <div className="mb-2">
          <div className={cn(
            "text-xl font-normal text-blue-600 hover:underline cursor-pointer",
            !fullHeadline && "text-gray-400"
          )}>
            {fullHeadline || 'Your headline will appear here'}
          </div>
        </div>

        {/* Description */}
        <div className={cn(
          "text-sm text-gray-600",
          !expanded_text_ad.description && "text-gray-400"
        )}>
          {expanded_text_ad.description || 'Your description will appear here'}
        </div>
      </div>

      {/* Edit Form Section */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-700">Edit Ad Content</h3>

        {/* Headline Part 1 */}
        <div>
          <label className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
            <span>Headline 1</span>
            <span className={getCharacterCountClass(headline1Status)}>
              {expanded_text_ad.headline_part1.length}/{AD_FIELD_LIMITS.HEADLINE_MAX}
            </span>
          </label>
          <input
            type="text"
            value={expanded_text_ad.headline_part1}
            onChange={(e) => updateHeadline1(e.target.value)}
            placeholder="Enter first headline..."
            className={cn(
              "w-full rounded-md border px-3 py-2 text-sm transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-blue-500/50",
              !headline1Valid.valid
                ? "border-red-300 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400"
            )}
            maxLength={AD_FIELD_LIMITS.HEADLINE_MAX}
          />
          {!headline1Valid.valid && (
            <p className="mt-1 text-xs text-red-600">{headline1Valid.message}</p>
          )}
        </div>

        {/* Headline Part 2 */}
        <div>
          <label className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
            <span>Headline 2</span>
            <span className={getCharacterCountClass(headline2Status)}>
              {expanded_text_ad.headline_part2.length}/{AD_FIELD_LIMITS.HEADLINE_MAX}
            </span>
          </label>
          <input
            type="text"
            value={expanded_text_ad.headline_part2}
            onChange={(e) => updateHeadline2(e.target.value)}
            placeholder="Enter second headline..."
            className={cn(
              "w-full rounded-md border px-3 py-2 text-sm transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-blue-500/50",
              !headline2Valid.valid
                ? "border-red-300 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400"
            )}
            maxLength={AD_FIELD_LIMITS.HEADLINE_MAX}
          />
          {!headline2Valid.valid && (
            <p className="mt-1 text-xs text-red-600">{headline2Valid.message}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
            <span>Description</span>
            <span className={getCharacterCountClass(descriptionStatus)}>
              {expanded_text_ad.description.length}/{AD_FIELD_LIMITS.DESCRIPTION_MAX}
            </span>
          </label>
          <textarea
            value={expanded_text_ad.description}
            onChange={(e) => updateDescription(e.target.value)}
            placeholder="Enter ad description..."
            rows={3}
            className={cn(
              "w-full rounded-md border px-3 py-2 text-sm transition-colors resize-none",
              "focus:outline-none focus:ring-2 focus:ring-blue-500/50",
              !descriptionValid.valid
                ? "border-red-300 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400"
            )}
            maxLength={AD_FIELD_LIMITS.DESCRIPTION_MAX}
          />
          {!descriptionValid.valid && (
            <p className="mt-1 text-xs text-red-600">{descriptionValid.message}</p>
          )}
        </div>

        {/* Path Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Path 1 */}
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
              <span>Path 1</span>
              <span className={getCharacterCountClass(path1Status)}>
                {expanded_text_ad.path1?.length || 0}/{AD_FIELD_LIMITS.PATH_MAX}
              </span>
            </label>
            <input
              type="text"
              value={expanded_text_ad.path1 || ''}
              onChange={(e) => updatePath1(e.target.value)}
              placeholder="e.g., products"
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm transition-colors hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              maxLength={AD_FIELD_LIMITS.PATH_MAX}
            />
          </div>

          {/* Path 2 */}
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
              <span>Path 2</span>
              <span className={getCharacterCountClass(path2Status)}>
                {expanded_text_ad.path2?.length || 0}/{AD_FIELD_LIMITS.PATH_MAX}
              </span>
            </label>
            <input
              type="text"
              value={expanded_text_ad.path2 || ''}
              onChange={(e) => updatePath2(e.target.value)}
              placeholder="e.g., sale"
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm transition-colors hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              maxLength={AD_FIELD_LIMITS.PATH_MAX}
            />
          </div>
        </div>

        {/* Final URL */}
        <div>
          <label className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
            <span>Final URL (Landing Page)</span>
          </label>
          <input
            type="url"
            value={final_urls[0] || ''}
            onChange={(e) => updateFinalUrl(e.target.value)}
            placeholder="https://example.com"
            className={cn(
              "w-full rounded-md border px-3 py-2 text-sm transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-blue-500/50",
              !urlValid.valid
                ? "border-red-300 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400"
            )}
          />
          {!urlValid.valid && (
            <p className="mt-1 text-xs text-red-600">{urlValid.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
