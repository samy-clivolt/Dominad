# Chore: Add DominAD Logo and Brand Colors to Application

## Chore Description
Integrate the DominAD logo (`public/Dominad final logo v2 kopie.svg`) across the application (landing page, dashboard, and chat) and apply brand colors to the app's design system. The logo should replace existing placeholder icons and text branding, and the color scheme should be updated to reflect the DominAD brand identity.

## Relevant Files
Use these files to resolve the chore:

### Landing Page Files
- **`src/components/landing/LandingNav.tsx`** - Contains the navigation bar with current Sparkles icon and "Dominad" text that needs to be replaced with the DominAD logo
- **`src/lib/landing/copywriting.ts`** - Contains the brand name "Dominad" that should be updated to "DominAD"
- **`src/app/page.tsx`** - Main landing page that uses LandingNav component

### Dashboard Files
- **`src/components/dashboard/Sidebar.tsx`** - Contains the dashboard sidebar with Target icon and "DominAD" text (lines 68-75) that should use the logo image
- **`src/app/dashboard/*/page.tsx`** - All dashboard pages that use the Sidebar component

### Chat Files
- **`src/app/dashboard/chat/page.tsx`** - Contains the chat interface with AppChatHeader component
- **`src/components/canvas/AppChatHeader.tsx`** - Header component for the chat interface that likely needs logo integration

### Styling Files
- **`src/app/globals.css`** - Global CSS file containing the color scheme (CSS custom properties) that needs to be updated with DominAD brand colors (lines 6-78)
- **`src/app/layout.tsx`** - Root layout that applies global styles

### Logo Asset
- **`public/Dominad final logo v2 kopie.svg`** - The logo file to be integrated (needs to be renamed to a web-friendly filename)

### New Files
- **`public/dominad-logo.svg`** - Renamed copy of the logo file with web-friendly naming (no spaces or special characters)

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Prepare Logo Asset
- Rename the logo file from `public/Dominad final logo v2 kopie.svg` to `public/dominad-logo.svg` for web-friendly naming
- Verify the SVG file is properly formatted and optimized for web use

### Step 2: Update Brand Name in Copywriting
- Update `src/lib/landing/copywriting.ts` to change brand name from "Dominad" to "DominAD"
- This ensures consistent branding across the application

### Step 3: Integrate Logo in Landing Page Navigation
- Update `src/components/landing/LandingNav.tsx` to:
  - Replace the Sparkles icon with an Image component using the DominAD logo
  - Remove or update the text brand name to use the logo properly
  - Ensure proper sizing and alignment of the logo in the navigation bar
  - Add proper alt text for accessibility

### Step 4: Integrate Logo in Dashboard Sidebar
- Update `src/components/dashboard/Sidebar.tsx` to:
  - Replace the Target icon in the SidebarHeader (lines 68-75) with the DominAD logo
  - Maintain the existing layout and responsive behavior
  - Ensure the logo scales properly when the sidebar is collapsed
  - Keep the subtitle "Competitive Intelligence" or update as needed

### Step 5: Integrate Logo in Chat Interface
- Read `src/components/canvas/AppChatHeader.tsx` to understand its current structure
- Update the AppChatHeader component to include the DominAD logo
- Ensure the logo is properly sized and positioned in the chat header
- Maintain consistency with other logo placements

### Step 6: Extract and Apply Brand Colors
- Read the logo SVG file to identify the brand colors used in the logo (likely in HEX or RGB format)
- Document the primary, secondary, and accent colors from the DominAD brand
- Convert the extracted colors to OKLCH format (the project uses Tailwind CSS v4 with OKLCH color space)
  - Use tools like https://oklch.com or color conversion utilities
  - OKLCH format: `oklch(lightness chroma hue)` where lightness is 0-1, chroma is 0-0.4, hue is 0-360
- Update `src/app/globals.css` to replace the current color palette with DominAD brand colors:
  - Update CSS custom properties in the `:root` selector (light mode) using OKLCH format
  - Update CSS custom properties in the `.dark` selector (dark mode) using OKLCH format
  - Ensure proper contrast ratios for accessibility
  - Update primary, secondary, accent, and other semantic color tokens

### Step 7: Update Metadata and Titles
- Update `src/app/layout.tsx` metadata to reflect DominAD branding
- Search for any hardcoded "Dominad" references and replace with "DominAD"
- Update page titles, descriptions, and other metadata

### Step 8: Visual Verification
- Start the development server and visually inspect:
  - Landing page navigation bar for proper logo display
  - Dashboard sidebar for proper logo display and responsive behavior
  - Chat interface for proper logo display
  - Color scheme consistency across all pages
  - Both light and dark mode appearances
  - Responsive behavior on different screen sizes

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm build` - Build the application to ensure no TypeScript errors or build failures
- `pnpm lint` - Run ESLint to ensure code quality standards are met
- Manual visual inspection of:
  - Landing page at `/` (logo in navigation)
  - Dashboard at `/dashboard` (logo in sidebar)
  - Chat interface at `/dashboard/chat` (logo in header)
  - Color consistency across all pages
  - Light and dark mode appearance
  - Responsive design on mobile/tablet/desktop viewports

## Notes
- The logo file has spaces and non-ASCII characters in the filename, which should be cleaned up for web use
- The current app uses "Dominad" in some places and "DominAD" in others - this chore will standardize on "DominAD"
- The color scheme should be carefully extracted from the logo to ensure brand consistency
- Accessibility considerations: Ensure proper alt text for the logo and sufficient color contrast ratios
- The sidebar uses a collapsible icon mode - ensure the logo scales appropriately when collapsed
- Consider creating multiple logo variants if needed (full logo, icon only, etc.) for different responsive states
