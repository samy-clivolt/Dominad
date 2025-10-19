# Chore: Fix Ad Detail Dialog Sizing and Layout

## Chore Description
The Ad Detail Dialog (`AdDetailDialog.tsx`) is not displaying the ad content and AI analysis properly to users. Based on the provided screenshots, the issues are:

1. **Dialog Size Issues**: The dialog is currently set to 75vw width which may not be optimal for displaying video content and extensive AI analysis together
2. **Content Overflow**: The AI analysis section (AdAnalysisCard) is being cut off and not fully visible to users
3. **Layout Management**: The vertical spacing and scrolling behavior needs improvement to ensure all content sections (media, information, charts, AI analysis) are properly displayed
4. **Video Player Height**: The fixed 500px height for videos may not work well with the dialog constraints
5. **Responsive Behavior**: The dialog needs to handle different screen sizes more gracefully

The goal is to extend the dialog size appropriately and manage the CSS correctly so users can view both the ad media and the complete AI analysis without truncation or awkward scrolling.

## Relevant Files
Use these files to resolve the chore:

- **`src/components/dashboard/ads/AdDetailDialog.tsx`** (Lines 145-353)
  - Main dialog component that needs sizing and layout improvements
  - Currently uses `!w-[75vw] !max-w-[75vw] max-h-[90vh]` which constrains the dialog
  - Contains media section (video/image), information grid, charts, and AI analysis
  - Video container has fixed `h-[500px]` height that may need adjustment
  - Overall vertical layout needs better spacing management

- **`src/components/dashboard/ads/AdAnalysisCard.tsx`** (Lines 80-252)
  - AI analysis card component that displays comprehensive marketing insights
  - Contains expandable sections with Accordion components
  - May need internal layout adjustments to work better within the dialog
  - Currently uses default card spacing which may contribute to overflow

- **`src/components/ui/dialog.tsx`** (Lines 49-81)
  - Base dialog component from shadcn/ui
  - Default DialogContent has `sm:max-w-lg` which limits width on larger screens
  - Has base padding of `p-6` which may need adjustment for larger dialogs
  - Contains the core styling that can be overridden by className prop

- **`src/app/globals.css`** (Lines 1-186)
  - Global styles and Tailwind configuration
  - May need custom scrollbar styles for better UX in scrollable dialog
  - Contains theme variables that affect overall appearance

### New Files
No new files need to be created for this chore.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update DialogContent Sizing in AdDetailDialog
- Modify the DialogContent className in `src/components/dashboard/ads/AdDetailDialog.tsx` (line 145)
- Change from `!w-[75vw] !max-w-[75vw] max-h-[90vh]` to a more appropriate sizing strategy:
  - Use `!w-[90vw] !max-w-[1400px]` for better horizontal space on large screens
  - Change `max-h-[90vh]` to `max-h-[92vh]` for more vertical space
  - Ensure `overflow-y-auto` remains for scrolling capability
- Add responsive breakpoints for smaller screens to prevent dialog from being too wide on mobile/tablet

### Step 2: Optimize Video/Media Container Height
- Update the media container height in `src/components/dashboard/ads/AdDetailDialog.tsx` (lines 166, 209)
- Change from fixed `h-[500px]` to a responsive approach:
  - Use `h-[400px] md:h-[480px] lg:h-[560px]` for better scaling across screen sizes
  - Ensure `object-contain` is maintained for proper video/image aspect ratio
  - Consider using `max-h-[50vh]` to prevent videos from dominating the dialog on smaller screens

### Step 3: Improve Main Content Container Layout
- Update the main content `div` in `src/components/dashboard/ads/AdDetailDialog.tsx` (line 160)
- Modify `space-y-6` to use better vertical spacing:
  - Change to `space-y-4` to reduce excessive vertical gaps
  - Add `pb-4` for consistent bottom padding before the dialog footer
- Ensure all sections flow properly within the scrollable area

### Step 4: Optimize Information Grid Spacing
- Update the information grid section in `src/components/dashboard/ads/AdDetailDialog.tsx` (lines 229-312)
- Change grid spacing from `gap-4` to `gap-3` for more compact layout
- Update the parent `space-y-4` to `space-y-3` for consistency
- Ensure URLs and long text have proper `break-words` or `break-all` classes

### Step 5: Enhance Charts Section Layout
- Update the charts grid in `src/components/dashboard/ads/AdDetailDialog.tsx` (line 329)
- Ensure charts are responsive and properly sized within the dialog
- Consider adding `min-h-[200px] max-h-[300px]` constraints if charts are too large
- Verify that charts render correctly at the new dialog width

### Step 6: Improve AI Analysis Card Integration
- Modify `AdAnalysisCard.tsx` to work better within the dialog context
- Update CardContent padding from default to `p-4` for more compact layout (line 91)
- Reduce spacing between sections from `space-y-6` to `space-y-4` (line 91)
- Optimize separator spacing by adding `my-3` instead of relying on parent spacing
- Ensure accordion sections expand/collapse smoothly without layout shifts

### Step 7: Add Custom Scrollbar Styling
- Add custom scrollbar styles to `src/app/globals.css` for better UX in the dialog
- Create a utility class for styled scrollbars that work well with the dialog's scrollable content:
  ```css
  .dialog-scrollable {
    scrollbar-width: thin;
    scrollbar-color: hsl(var(--muted-foreground) / 0.3) transparent;
  }
  .dialog-scrollable::-webkit-scrollbar {
    width: 8px;
  }
  .dialog-scrollable::-webkit-scrollbar-track {
    background: transparent;
  }
  .dialog-scrollable::-webkit-scrollbar-thumb {
    background-color: hsl(var(--muted-foreground) / 0.3);
    border-radius: 4px;
  }
  .dialog-scrollable::-webkit-scrollbar-thumb:hover {
    background-color: hsl(var(--muted-foreground) / 0.5);
  }
  ```
- Apply the `dialog-scrollable` class to the DialogContent in AdDetailDialog

### Step 8: Enhance DialogHeader Layout
- Update DialogHeader in `src/components/dashboard/ads/AdDetailDialog.tsx` (lines 146-158)
- Ensure the title has proper right padding (`pr-8`) to avoid overlap with close button
- Add `pb-2` to DialogDescription for better spacing from content below
- Consider wrapping title with `line-clamp-2` to handle very long ad titles gracefully

### Step 9: Optimize Dialog Footer Spacing
- Update DialogFooter in `src/components/dashboard/ads/AdDetailDialog.tsx` (lines 347-351)
- Add `pt-4` to create clear separation from content above
- Consider adding a `border-t` with `mt-4` for visual separation
- Ensure the Close button is easily accessible and visible

### Step 10: Add Responsive Breakpoints
- Add responsive considerations throughout the dialog:
  - On mobile (`< 768px`): Use `!w-[96vw]` with minimal padding
  - On tablet (`768px - 1024px`): Use `!w-[85vw]`
  - On desktop (`> 1024px`): Use `!w-[90vw]` with `!max-w-[1400px]`
- Update the DialogContent className with responsive utilities:
  - `!w-[96vw] md:!w-[85vw] lg:!w-[90vw]`
  - `!max-w-[96vw] md:!max-w-[85vw] lg:!max-w-[1400px]`

### Step 11: Test Dialog with Various Content Scenarios
- Manually test the dialog with:
  - Video ads with full AI analysis
  - Ads without video (image only)
  - Ads with minimal vs. extensive analysis data
  - Different screen sizes (mobile, tablet, desktop, ultrawide)
  - Dark mode to ensure styling works in both themes
- Verify that scrolling behavior is smooth and intuitive
- Check that all content sections are fully visible and accessible

### Step 12: Run Validation Commands
- Execute all validation commands to ensure no regressions
- Fix any TypeScript errors that arise from the changes
- Verify the build completes successfully
- Test the application end-to-end in the browser

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Run TypeScript type checking to ensure no type errors
- `pnpm lint` - Run ESLint to check for code quality issues
- `pnpm build` - Build the application to verify no build errors
- `pnpm dev` - Start the development server and manually verify the dialog in browser (check competitor detail page → click on any ad card → verify dialog displays properly with full content visible)

## Notes
- The main issue is that the dialog is too narrow (75vw) and has fixed heights that don't adapt well to the large amount of content (especially the AI analysis section)
- By increasing to 90vw with a max-width of 1400px, we provide more horizontal space for content while maintaining readability
- Reducing vertical spacing throughout (from `space-y-6` to `space-y-4`) helps fit more content without feeling cramped
- The responsive video heights ensure the media doesn't dominate the viewport on smaller screens
- Custom scrollbar styling improves the UX when scrolling through the extensive AI analysis
- Testing with various content scenarios is critical since ads can have different combinations of media, metadata, and analysis data
- The dialog should feel spacious but not overwhelming, with clear visual hierarchy between sections
- Consider that users need to see both the ad creative AND the analysis insights, so horizontal layout (possible future enhancement) might be considered if vertical scrolling becomes an issue
