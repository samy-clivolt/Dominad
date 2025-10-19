# Chore: Integrate AdDetailDialog with AdTimeline and Remove AdsManagementPanel

## Chore Description
This chore aims to streamline the competitor detail page by:
1. Removing the `AdsManagementPanel` component from the competitor detail page
2. Integrating the `AdDetailDialog` component with `AdTimeline` to display ad details in a modal when an ad card is clicked
3. Updating the `AdDetailDialog` component to accept the required props (`open`, `onOpenChange`, `ad`)
4. Ensuring video ads (especially YouTube ads) are properly displayed in the dialog

The goal is to simplify the user experience by having a single, unified view for browsing ads (AdTimeline) with clickable cards that open detailed information in a modal dialog.

## Relevant Files
Use these files to resolve the chore:

- **`src/app/dashboard/competitors/[id]/page.tsx`** (Line 18, 179)
  - Currently imports and renders `AdsManagementPanel` component
  - Needs to remove the import and the component rendering
  - Main page component that orchestrates the competitor detail view

- **`src/components/dashboard/competitor-detail/AdsManagementPanel.tsx`**
  - Component to be removed from the page (but file should remain for potential future use or other pages)
  - Contains ads table management, which is now redundant with AdTimeline functionality

- **`src/components/dashboard/competitor-detail/AdTimeline.tsx`** (Line 208)
  - Currently has a placeholder `console.log` when an ad is clicked
  - Needs to add state management for the dialog (open/close, selected ad)
  - Needs to import and render `AdDetailDialog` component
  - Must pass the clicked ad to the dialog

- **`src/components/dashboard/ads/AdDetailDialog.tsx`** (Line 39-43, 58, 76)
  - Already has the correct props interface: `open`, `onOpenChange`, `ad`
  - Already handles video display for video ads (Line 76, 101-118)
  - No changes needed to this component - it's already properly structured

- **`src/components/dashboard/competitor-detail/AdCard.tsx`** (Line 22-23)
  - Already receives an `onClick` prop and triggers it
  - Already displays video preview for video ads (Line 18, 28-43)
  - No changes needed - already properly configured

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Remove AdsManagementPanel from Competitor Detail Page
- Open `src/app/dashboard/competitors/[id]/page.tsx`
- Remove the import statement for `AdsManagementPanel` (Line 18)
- Remove the `<AdsManagementPanel competitorId={competitor.id} />` component rendering from the JSX (Line 179)
- Verify that the layout still renders correctly with the remaining components

### Step 2: Update AdTimeline to Integrate AdDetailDialog
- Open `src/components/dashboard/competitor-detail/AdTimeline.tsx`
- Add import for `AdDetailDialog` component from `@/components/dashboard/ads/AdDetailDialog`
- Add import for `useState` hook from React (if not already imported - it's already imported on Line 1)
- Add state variables for dialog management:
  - `selectedAd` (type: `Ad | null`) - to store the clicked ad
  - `detailDialogOpen` (type: `boolean`) - to control dialog visibility
- Replace the placeholder `console.log('Ad clicked:', ad.id)` on Line 208 with a function that:
  - Sets the `selectedAd` state to the clicked ad
  - Sets `detailDialogOpen` to `true`
- Create a handler function `handleAdClick` that accepts an `ad: Ad` parameter and performs the above actions
- Update the `onClick` prop passed to `AdCard` to use the new `handleAdClick` function
- Add the `AdDetailDialog` component after the closing `</Card>` tag with the following props:
  - `open={detailDialogOpen}`
  - `onOpenChange={setDetailDialogOpen}`
  - `ad={selectedAd}`

### Step 3: Verify Video Display Support
- Review `AdDetailDialog.tsx` to confirm video support is implemented:
  - Check Line 76: `isVideo` constant checks for `ad.adType === 'video' || ad.platform === 'YouTube'`
  - Check Lines 101-118: Video element with proper error handling
  - Confirm video controls are enabled and preload is set to "metadata"
- Review `AdCard.tsx` to confirm video preview is displayed:
  - Check Line 18: `isVideoAd` constant checks for `ad.adType === 'video'`
  - Check Lines 28-43: Video element with controls, muted, and loop attributes
  - Verify Play icon overlay is displayed for video ads
- No code changes needed - verification only

### Step 4: Test the Integration
- Start the development server
- Navigate to a competitor detail page
- Verify that the `AdsManagementPanel` is no longer visible
- Click on an ad card in the `AdTimeline` section
- Confirm that the `AdDetailDialog` opens with the correct ad details
- Test with both regular ads and video ads (YouTube ads) to ensure proper display
- Test closing the dialog and opening different ads
- Verify that pagination and filters still work in AdTimeline

### Step 5: Run Validation Commands
Execute all validation commands to ensure the chore is complete with zero regressions.

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run lint` - Run ESLint to check for linting errors and ensure code quality
- `pnpm run build` - Build the application to ensure no TypeScript or build errors
- `pnpm run dev` - Start the development server and manually test the integration

## Notes
- The `AdsManagementPanel` component file is not deleted, only its usage is removed from the competitor detail page. This preserves the component for potential future use or in case it's used elsewhere.
- The `AdDetailDialog` component is already well-structured and includes:
  - Proper video/image media handling with error states
  - YouTube ad detection via platform check
  - Video element with controls for user interaction
  - Responsive layout with scrollable content
  - Charts for impressions and regions data
- The `AdCard` component already supports video preview with a play icon overlay
- The integration should be seamless since both components are already designed to work together
- Consider adding analytics tracking for ad card clicks in a future iteration
- The video display logic checks both `ad.adType === 'video'` and `ad.platform === 'YouTube'` to ensure YouTube ads are always displayed as videos
