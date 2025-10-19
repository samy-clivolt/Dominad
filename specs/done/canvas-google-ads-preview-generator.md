# Chore: Transform Canvas IA into Google Ads Preview Generator

## Chore Description
Convert the current AI Canvas from a basic card display system (project, entity, note, chart) into a Google Ads preview generator. Replace the generic card rendering with text-based Google Ads previews that use the google-ads-api structure. The Canvas will enable users to ask the AI to generate Google Ads through natural language prompts (e.g., "Create a Google Ad for a Mars cruise promotion") and see previews rendered with proper Google Ads formatting.

This transformation includes:

1. Creating a new `googlead` card type to replace or supplement existing types
2. Implementing TypeScript types matching google-ads-api resources and enums (expanded_text_ad format)
3. Building a GoogleAdPreview component that renders text ads with realistic Google Ads appearance
4. Creating a mock ad generator with structure ready for future google-ads-api integration
5. Adding CopilotKit actions to allow the AI agent to create and manage Google Ads
6. Preserving existing Canvas state management (useCoAgent) and CopilotKit integration
7. Implementing proper field validation (headline 30 chars max, description 90 chars max)

**Key API Structure**: The implementation will follow the google-ads-api expanded_text_ad format:
```typescript
{
  expanded_text_ad: {
    headline_part1: "Cruise to Mars",      // max 30 chars
    headline_part2: "Best Space Cruise Line", // max 30 chars
    description: "Buy your tickets now!",   // max 90 chars
    path1: "cruises",                       // display path segment 1
    path2: "mars",                          // display path segment 2
  },
  final_urls: ["https://example.com"],
  type: AdType.EXPANDED_TEXT_AD,
}
```

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Read/Modify

- **`src/lib/canvas/types.ts`** (line 1-73)
  - Contains all card type definitions and data interfaces
  - Currently defines: ProjectData, EntityData, NoteData, ChartData
  - Need to add: GoogleAdData interface with expanded_text_ad structure
  - Update CardType union to include "googlead"
  - Add AdType enum matching google-ads-api specification

- **`src/lib/canvas/state.ts`** (line 1-47)
  - Contains initialState and defaultDataFor function
  - Need to add default data case for "googlead" type (line 20-44)
  - Implements data initialization pattern for new card types

- **`src/components/canvas/CardRenderer.tsx`** (line 1-241)
  - Main component that renders different card types
  - Currently renders: note, chart, project, entity cards
  - Need to add: GoogleAdPreview rendering case for "googlead" type
  - Implements the pattern for type-specific rendering (line 17-95)

- **`src/app/page.tsx`** (line 1-1032)
  - Main Canvas page with CopilotKit integration
  - Contains all useCopilotAction hooks for agent interactions (line 306-822)
  - Contains field schema documentation for agent instructions (line 155-183)
  - Need to add: Google Ad specific actions (setGoogleAdHeadline1, setGoogleAdHeadline2, setGoogleAdDescription, setGoogleAdPaths, setGoogleAdFinalUrls)
  - Update: field schema documentation to include Google Ad fields
  - Update: suggestions to include "Create a Google Ad" option (line 892-897)
  - Preserves existing state management with useCoAgent (line 24-35)

- **`src/components/canvas/NewItemMenu.tsx`**
  - Menu component for creating new canvas items
  - Need to add: "Google Ad" option to the dropdown menu
  - Update icons and labels for the new card type

- **`src/lib/canvas/updates.ts`**
  - Contains update helper functions (projectAddField4Item, chartAddField1Metric, etc.)
  - May need: Helper functions for Google Ad field updates if complex logic is required
  - Pattern reference for implementing field update utilities

- **`package.json`** (line 1-77)
  - Current dependencies list
  - Verify existing packages support Google Ads preview rendering
  - No new dependencies should be needed (using existing UI components)

- **`README.md`** (line 1-274)
  - Project documentation
  - AI Canvas description (line 67-71)
  - May need update to reflect Google Ads preview capability

### New Files

- **`src/components/canvas/GoogleAdPreview.tsx`**
  - New component to render Google Ads text preview
  - Visual design mimicking Google Search results appearance
  - Display structure:
    - Headline (headline_part1 + " | " + headline_part2)
    - Display URL (green text: domain/path1/path2)
    - Description (90 char max)
    - Ad badge/indicator
  - Character count validation and visual feedback
  - Responsive design for desktop and mobile preview modes

- **`src/lib/canvas/google-ads-types.ts`**
  - TypeScript types matching google-ads-api structure
  - AdType enum (EXPANDED_TEXT_AD, RESPONSIVE_SEARCH_AD, etc.)
  - ExpandedTextAd interface
  - GoogleAdResource interface
  - API-ready structure for future integration

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Define Google Ads TypeScript Types

- Create `src/lib/canvas/google-ads-types.ts`
- Define AdType enum:
  ```typescript
  export enum AdType {
    EXPANDED_TEXT_AD = "EXPANDED_TEXT_AD",
    RESPONSIVE_SEARCH_AD = "RESPONSIVE_SEARCH_AD",
    // Add other ad types as needed
  }
  ```
- Define ExpandedTextAd interface:
  ```typescript
  export interface ExpandedTextAd {
    headline_part1: string; // max 30 characters
    headline_part2: string; // max 30 characters
    description: string;    // max 90 characters
    path1?: string;         // display path segment 1 (max 15 chars)
    path2?: string;         // display path segment 2 (max 15 chars)
  }
  ```
- Define GoogleAdResource interface:
  ```typescript
  export interface GoogleAdResource {
    expanded_text_ad: ExpandedTextAd;
    final_urls: string[];
    type: AdType;
  }
  ```
- Add character limit constants:
  ```typescript
  export const AD_FIELD_LIMITS = {
    HEADLINE_MAX: 30,
    DESCRIPTION_MAX: 90,
    PATH_MAX: 15,
  } as const;
  ```
- Add JSDoc comments documenting the google-ads-api alignment
- Export all types and constants

### Step 2: Extend Canvas Type Definitions

- Update `src/lib/canvas/types.ts`:
  - Import google-ads-api types: `import { ExpandedTextAd, AdType } from './google-ads-types'`
  - Add "googlead" to CardType union (line 13):
    ```typescript
    export type CardType = "project" | "entity" | "note" | "chart" | "googlead";
    ```
  - Define GoogleAdData interface after ChartData (line 43):
    ```typescript
    export interface GoogleAdData {
      expanded_text_ad: ExpandedTextAd;
      final_urls: string[];
      type: AdType;
    }
    ```
  - Update ItemData union to include GoogleAdData (line 45):
    ```typescript
    export type ItemData = ProjectData | EntityData | NoteData | ChartData | GoogleAdData;
    ```
- Add JSDoc comments explaining the Google Ads API structure
- Ensure all exports are properly typed

### Step 3: Update State Initialization

- Modify `src/lib/canvas/state.ts`:
  - Import GoogleAdData and AdType: `import type { GoogleAdData } from './google-ads-types'`
  - Add case for "googlead" in defaultDataFor function (after line 39):
    ```typescript
    case "googlead":
      return {
        expanded_text_ad: {
          headline_part1: "",
          headline_part2: "",
          description: "",
          path1: "",
          path2: "",
        },
        final_urls: [""],
        type: AdType.EXPANDED_TEXT_AD,
      } as GoogleAdData;
    ```
  - Ensure proper type safety with return type annotation

### Step 4: Create Google Ad Preview Component

- Create `src/components/canvas/GoogleAdPreview.tsx`
- Import required dependencies:
  - React, cn utility from @/lib/utils
  - GoogleAdData type from @/lib/canvas/types
  - AD_FIELD_LIMITS from @/lib/canvas/google-ads-types
  - Badge, Alert components from shadcn/ui
  - ExternalLink icon from lucide-react
- Define component props interface:
  ```typescript
  interface GoogleAdPreviewProps {
    data: GoogleAdData;
    onUpdateData: (updater: (prev: GoogleAdData) => GoogleAdData) => void;
  }
  ```
- Implement visual preview section:
  - Create a bordered card mimicking Google Search result appearance
  - "Ad" badge indicator (small pill with border)
  - Display URL in green (domain + path1/path2)
  - Headline: `headline_part1 + " | " + headline_part2` in blue, clickable style
  - Description in gray below headline
  - Use Google's typical font sizes and spacing
- Implement editable form section:
  - Input for headline_part1 with character counter (30 max)
  - Input for headline_part2 with character counter (30 max)
  - Textarea for description with character counter (90 max)
  - Input for path1 with character counter (15 max)
  - Input for path2 with character counter (15 max)
  - Input for final_urls[0] with URL validation
- Add character count indicators:
  - Show "X/30" for headlines, "X/90" for description
  - Change color to red when limit exceeded
  - Disable submit/update when limits exceeded
- Add validation feedback:
  - Real-time character count updates
  - Visual warning when approaching limits (orange at 90%)
  - Error state when limits exceeded (red)
- Use consistent styling with existing card components
- Add hover states and focus indicators matching the Canvas design
- Implement responsive design (stack fields on mobile, side-by-side on desktop)
- Add preview/edit toggle if space permits

### Step 5: Update Card Renderer

- Modify `src/components/canvas/CardRenderer.tsx`:
  - Import GoogleAdPreview component and GoogleAdData type
  - Add conditional rendering for "googlead" type (insert after chart rendering, before entity rendering):
    ```typescript
    if (item.type === "googlead") {
      const d = item.data as GoogleAdData;
      return <GoogleAdPreview data={d} onUpdateData={onUpdateData} />;
    }
    ```
  - Ensure proper type narrowing and safety
  - Maintain existing rendering patterns for other card types

### Step 6: Add Google Ad Menu Option

- Modify `src/components/canvas/NewItemMenu.tsx`:
  - Find the menu items list/array
  - Add new menu option:
    ```typescript
    {
      type: "googlead",
      label: "Google Ad",
      description: "Create a Google Ads text preview",
      icon: <MegaphoneIcon className="h-4 w-4" /> // or appropriate icon
    }
    ```
  - Import appropriate icon from lucide-react (Megaphone, Target, or Newspaper)
  - Ensure menu option triggers addItem("googlead") on click
  - Update menu styling to accommodate 5 items instead of 4

### Step 7: Add CopilotKit Actions for Google Ads

- Modify `src/app/page.tsx`:
  - Add Google Ad field setter actions after existing actions (after line 763):

  **Action: setGoogleAdHeadline1**
  ```typescript
  useCopilotAction({
    name: "setGoogleAdHeadline1",
    description: "Set Google Ad headline part 1 (max 30 characters).",
    available: "remote",
    parameters: [
      { name: "value", type: "string", required: true, description: "Headline part 1 (max 30 chars)." },
      { name: "itemId", type: "string", required: true, description: "Target item id (googlead)." },
    ],
    handler: ({ value, itemId }: { value: string; itemId: string }) => {
      const truncated = value.slice(0, 30);
      updateItemData(itemId, (prev) => {
        const gad = prev as GoogleAdData;
        if (gad.expanded_text_ad) {
          return {
            ...gad,
            expanded_text_ad: { ...gad.expanded_text_ad, headline_part1: truncated }
          } as GoogleAdData;
        }
        return prev;
      });
    },
  });
  ```

  **Action: setGoogleAdHeadline2**
  ```typescript
  useCopilotAction({
    name: "setGoogleAdHeadline2",
    description: "Set Google Ad headline part 2 (max 30 characters).",
    available: "remote",
    parameters: [
      { name: "value", type: "string", required: true, description: "Headline part 2 (max 30 chars)." },
      { name: "itemId", type: "string", required: true, description: "Target item id (googlead)." },
    ],
    handler: ({ value, itemId }: { value: string; itemId: string }) => {
      const truncated = value.slice(0, 30);
      updateItemData(itemId, (prev) => {
        const gad = prev as GoogleAdData;
        if (gad.expanded_text_ad) {
          return {
            ...gad,
            expanded_text_ad: { ...gad.expanded_text_ad, headline_part2: truncated }
          } as GoogleAdData;
        }
        return prev;
      });
    },
  });
  ```

  **Action: setGoogleAdDescription**
  ```typescript
  useCopilotAction({
    name: "setGoogleAdDescription",
    description: "Set Google Ad description (max 90 characters).",
    available: "remote",
    parameters: [
      { name: "value", type: "string", required: true, description: "Ad description (max 90 chars)." },
      { name: "itemId", type: "string", required: true, description: "Target item id (googlead)." },
    ],
    handler: ({ value, itemId }: { value: string; itemId: string }) => {
      const truncated = value.slice(0, 90);
      updateItemData(itemId, (prev) => {
        const gad = prev as GoogleAdData;
        if (gad.expanded_text_ad) {
          return {
            ...gad,
            expanded_text_ad: { ...gad.expanded_text_ad, description: truncated }
          } as GoogleAdData;
        }
        return prev;
      });
    },
  });
  ```

  **Action: setGoogleAdPaths**
  ```typescript
  useCopilotAction({
    name: "setGoogleAdPaths",
    description: "Set Google Ad display paths (path1, path2; max 15 chars each).",
    available: "remote",
    parameters: [
      { name: "path1", type: "string", required: false, description: "Display path segment 1 (max 15 chars)." },
      { name: "path2", type: "string", required: false, description: "Display path segment 2 (max 15 chars)." },
      { name: "itemId", type: "string", required: true, description: "Target item id (googlead)." },
    ],
    handler: ({ path1, path2, itemId }: { path1?: string; path2?: string; itemId: string }) => {
      updateItemData(itemId, (prev) => {
        const gad = prev as GoogleAdData;
        if (gad.expanded_text_ad) {
          const updates: Partial<ExpandedTextAd> = {};
          if (path1 !== undefined) updates.path1 = path1.slice(0, 15);
          if (path2 !== undefined) updates.path2 = path2.slice(0, 15);
          return {
            ...gad,
            expanded_text_ad: { ...gad.expanded_text_ad, ...updates }
          } as GoogleAdData;
        }
        return prev;
      });
    },
  });
  ```

  **Action: setGoogleAdFinalUrls**
  ```typescript
  useCopilotAction({
    name: "setGoogleAdFinalUrls",
    description: "Set Google Ad final URLs (landing page URLs).",
    available: "remote",
    parameters: [
      { name: "urls", type: "string[]", required: true, description: "Array of final destination URLs." },
      { name: "itemId", type: "string", required: true, description: "Target item id (googlead)." },
    ],
    handler: ({ urls, itemId }: { urls: string[]; itemId: string }) => {
      updateItemData(itemId, (prev) => {
        const gad = prev as GoogleAdData;
        return { ...gad, final_urls: urls } as GoogleAdData;
      });
    },
  });
  ```

- Update field schema in useCopilotAdditionalInstructions (line 155-171):
  - Add Google Ad schema documentation:
    ```typescript
    "- googlead.data:",
    "  - expanded_text_ad.headline_part1: string (max 30 chars)",
    "  - expanded_text_ad.headline_part2: string (max 30 chars)",
    "  - expanded_text_ad.description: string (max 90 chars)",
    "  - expanded_text_ad.path1: string (max 15 chars, optional display path)",
    "  - expanded_text_ad.path2: string (max 15 chars, optional display path)",
    "  - final_urls: string[] (landing page URLs)",
    "  - type: AdType.EXPANDED_TEXT_AD",
    ```

- Update tool usage hints (line 172-183):
  - Add Google Ad specific hints:
    ```typescript
    "- Google Ad fields have strict character limits enforced by setters.",
    "- Use setGoogleAdHeadline1/2 for headlines, setGoogleAdDescription for description.",
    "- Use setGoogleAdPaths for path1/path2 display URL segments.",
    "- Use setGoogleAdFinalUrls for landing page URLs (accepts array).",
    ```

- Update chat suggestions (line 892-897, line 1021-1026):
  - Add suggestion: `{ title: "Create a Google Ad", message: "Create a new Google Ad preview." }`
  - Add suggestion with example: `{ title: "Mars Cruise Ad", message: "Create a Google Ad for a Mars cruise promotion." }`

### Step 8: Update Agent Instructions and Schema

- Modify `src/mastra/agents/index.ts`:
  - Update AgentState schema to include googlead data structure:
    - The existing passthrough object should handle this automatically
    - Verify schema accommodates nested expanded_text_ad structure
  - Update agent instructions to mention Google Ad creation capabilities:
    ```typescript
    instructions: "You are a helpful assistant managing a canvas of items including Google Ads previews. Prefer shared state over chat history. When creating Google Ads, respect character limits strictly."
    ```
  - Add examples to agent memory/context if needed
  - No tool changes required (tools are generic planning tools)

### Step 9: Add Character Limit Validation Utilities

- Create or update `src/lib/canvas/google-ads-validation.ts`:
  - Implement validateHeadline function:
    ```typescript
    export function validateHeadline(value: string): { valid: boolean; message?: string } {
      if (value.length > AD_FIELD_LIMITS.HEADLINE_MAX) {
        return { valid: false, message: `Headline exceeds ${AD_FIELD_LIMITS.HEADLINE_MAX} characters` };
      }
      return { valid: true };
    }
    ```
  - Implement validateDescription function (90 char max)
  - Implement validatePath function (15 char max)
  - Implement validateUrl function (basic URL format check)
  - Implement truncateWithEllipsis utility for preview
  - Export character counting utilities
- Use these validators in GoogleAdPreview component
- Add visual feedback based on validation results

### Step 10: Style Google Ad Preview Component

- In `src/components/canvas/GoogleAdPreview.tsx`:
  - Create realistic Google Search result appearance:
    - Green display URL: `text-green-600` or `text-emerald-600`
    - Blue headline: `text-blue-600 hover:text-blue-800` with underline on hover
    - Gray description: `text-gray-600`
    - Small "Ad" badge: `text-[10px] border border-gray-400 px-1 rounded`
  - Use existing Canvas component patterns:
    - Input styling matching CardRenderer inputs (border, padding, focus states)
    - Consistent rounded corners (rounded-md)
    - Hover states with ring-border
    - Focus states with ring-accent/50
  - Add character counter styling:
    - Right-aligned in input labels
    - Green when under 80% capacity
    - Orange/amber when 80-100% capacity
    - Red when over 100% capacity
  - Responsive layout:
    - Single column on mobile (< 768px)
    - Two-column layout on desktop for form fields where appropriate
  - Add smooth transitions for focus states
  - Ensure accessibility: aria-labels, proper focus management

### Step 11: Update Documentation

- Update `README.md`:
  - Modify AI Canvas description (line 67-71) to mention Google Ads preview generation:
    ```markdown
    ### **AI Canvas** (`/`)
    - Use natural language to create strategy cards and Google Ads previews
    - Ask the AI to generate Google Ads with proper formatting and character limits
    - Organize research with interactive cards (Project, Entity, Note, Chart, Google Ad)
    - Toggle between visual and JSON views
    - Real-time preview of Google Search ad appearance
    ```
  - Add example use case:
    ```markdown
    - Generate Google Ads: Ask AI to "Create a Google Ad for summer sale" and see instant preview
    ```
- Add JSDoc comments to all new components and functions
- Document the google-ads-api alignment in code comments
- Add inline comments explaining character limit enforcement

### Step 12: Testing and Validation

- Manual testing checklist:
  1. Open Canvas page (`/`)
  2. Click "Add Google Ad" from NewItemMenu
  3. Verify empty Google Ad card appears with form fields
  4. Test manual input:
     - Enter headline_part1 (test 30 char limit)
     - Enter headline_part2 (test 30 char limit)
     - Enter description (test 90 char limit)
     - Enter path1 and path2 (test 15 char limits)
     - Enter final_urls URL
  5. Verify preview updates in real-time
  6. Test AI generation:
     - Ask: "Create a Google Ad for a Mars cruise promotion"
     - Verify AI creates googlead item and populates fields
     - Ask: "Update the headline to mention free WiFi"
     - Verify AI uses setGoogleAdHeadline actions
  7. Test character counters:
     - Verify colors change (green → orange → red)
     - Verify truncation at limits
  8. Test multiple Google Ad cards:
     - Create 2-3 ads simultaneously
     - Verify each maintains independent state
  9. Test JSON view:
     - Toggle to JSON view
     - Verify googlead data structure matches API format
  10. Test persistence:
     - Refresh page
     - Verify Google Ad state is maintained (via useCoAgent)
  11. Test edge cases:
     - Empty fields
     - Special characters in text
     - Very long URLs
     - Invalid URL formats
  12. Test responsive design:
     - Verify layout on mobile (< 768px)
     - Verify layout on tablet (768-1024px)
     - Verify layout on desktop (> 1024px)
  13. Test accessibility:
     - Keyboard navigation through form fields
     - Screen reader compatibility
     - Focus indicators visible and clear

- TypeScript validation:
  - Ensure no type errors with `pnpm tsc --noEmit`
  - Verify all imports resolve correctly
  - Verify GoogleAdData properly extends ItemData

- Component integration testing:
  - Test that googlead cards render alongside other card types
  - Verify delete functionality works for Google Ad cards
  - Test that switching between cards maintains state
  - Verify no regressions in existing card types (project, entity, note, chart)

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run lint` - Run ESLint to check for code quality issues and ensure no linting errors
- `pnpm tsc --noEmit` - Verify TypeScript compilation with no type errors
- `pnpm run build` - Build the Next.js application to verify production build succeeds
- Manual testing of Google Ad creation flow in development mode (`pnpm run dev`)
- Manual testing of AI-generated Google Ads via CopilotKit chat interface
- Visual regression testing of Google Ad preview appearance

## Notes

### Important Implementation Details

1. **Character Limits Enforcement**: All character limits (30 for headlines, 90 for description, 15 for paths) must be strictly enforced both in the UI and in CopilotKit actions. Use `.slice(0, limit)` to truncate rather than rejecting input.

2. **Google Ads API Alignment**: The structure follows the google-ads-api v17 expanded_text_ad resource format. While we're not making actual API calls yet, the data structure is production-ready for future integration.

3. **AdType Enum**: We're initially implementing EXPANDED_TEXT_AD only. The enum structure allows for easy addition of RESPONSIVE_SEARCH_AD and other ad types in the future.

4. **Visual Preview Accuracy**: The preview should closely mimic Google Search results appearance as of 2024:
   - 18-20px blue headline
   - 14px green display URL
   - 14px gray description
   - Small "Ad" badge
   - Proper spacing and padding

5. **No External API Calls**: This is purely a UI/preview generator. No actual Google Ads API integration is implemented. The structure is API-ready for when that integration is needed.

6. **State Management**: Google Ad data is stored in the same AgentState as other canvas items, ensuring consistent synchronization with the AI agent via CopilotKit's useCoAgent.

7. **Backward Compatibility**: All existing canvas functionality (project, entity, note, chart cards) must remain functional. The Google Ad type is additive, not replacing existing types.

8. **URL Validation**: While we validate URL format for final_urls, we don't enforce strict protocols or TLD requirements. Basic format checking (starts with http:// or https://) is sufficient for the mock generator.

9. **Path Fields**: The path1 and path2 fields create the display URL shown in green text: `example.com/path1/path2`. These are purely cosmetic and don't affect the final_urls.

10. **Character Counters**: Real-time character counting provides immediate feedback:
    - 0-24 chars (0-80%): Green - safe
    - 25-27 chars (80-90%): Orange - approaching limit
    - 28-30 chars (90-100%): Amber - at limit
    - 30+ chars: Red - truncated (enforced in handlers)

### AI Agent Behavior

- When user requests "Create a Google Ad for X", agent should:
  1. Call createItem with type="googlead"
  2. Call setGoogleAdHeadline1 with compelling headline about X
  3. Call setGoogleAdHeadline2 with supporting headline
  4. Call setGoogleAdDescription with persuasive description
  5. Call setGoogleAdPaths with relevant path segments
  6. Call setGoogleAdFinalUrls with logical landing page URL

- The agent should respect character limits and create concise, effective ad copy
- The agent should understand advertising best practices (call-to-action, benefits, urgency)
- The agent can iterate on ads based on user feedback

### Future Enhancements

- Add RESPONSIVE_SEARCH_AD support with multiple headline/description variants
- Implement ad strength/quality scoring (like Google Ads Quality Score)
- Add preview modes for different devices (mobile vs desktop)
- Implement A/B testing comparison view for multiple ad variants
- Add export functionality to download ad specs as JSON or CSV
- Integrate with actual google-ads-api for campaign deployment
- Add keyword targeting and bidding suggestions
- Implement ad policy violation checking
- Add performance prediction/scoring based on copy quality

### Performance Considerations

- Google Ad preview rendering should be lightweight (no external images, pure CSS styling)
- Character counting should debounce if performance issues arise (currently immediate)
- Multiple Google Ad cards should not cause performance degradation
- JSON view should handle large numbers of Google Ads efficiently

### Security Considerations

- All inputs are sanitized through React's built-in XSS protection
- URLs in final_urls should be validated but not executed (no auto-navigation)
- No external API calls means no API key management required
- Data stays client-side in browser state (no server persistence yet)

### Accessibility Considerations

- All form fields must have proper labels and aria-labels
- Character counters should have aria-live regions for screen reader updates
- Color is not the only indicator (use text + color for counters)
- Keyboard navigation must work seamlessly through all form fields
- Focus indicators must be clearly visible
- Preview section should be readable by screen readers with proper semantic HTML
