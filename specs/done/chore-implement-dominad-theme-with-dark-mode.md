# Chore: Implement DominAD Theme with Dark Mode Toggle

## Chore Description
Apply the DominAD theme from tweakcn (https://tweakcn.com/r/themes/cmgtuh9d2000204jo6aqg01kr) which includes custom colors, typography (Poppins, Libre Baskerville, IBM Plex Mono), and design tokens. Implement a dark/light mode toggle component that allows users to switch between themes, with dark mode set as the default. The theme uses a blue and orange-brown color palette optimized for competitive intelligence dashboards.

## Relevant Files
Use these files to resolve the chore:

### Configuration Files
- **`components.json`** - shadcn/ui configuration file that needs to be updated with the new theme settings
- **`package.json`** - Contains `next-themes@0.4.6` dependency (already installed)

### Styling Files
- **`src/app/globals.css`** - Global CSS file where theme colors and design tokens are defined (currently has custom DominAD colors that will be replaced with the tweakcn theme)
- **`src/app/layout.tsx`** - Root layout where ThemeProvider needs to be added (currently uses Manrope font, needs to be replaced with Poppins)

### Layout Files
- **`src/app/dashboard/layout.tsx`** - Dashboard layout where the theme toggle component should be added to the header
- **`src/components/dashboard/Sidebar.tsx`** - Sidebar component that may need theme-aware styling

### Provider Files
- **`src/components/ErrorBoundaryProvider.tsx`** - Existing provider that wraps the app
- **`src/components/providers/CopilotKitProvider.tsx`** - Example of provider pattern in the codebase

### New Files

#### Component Files
- **`src/components/theme-provider.tsx`** - ThemeProvider wrapper component using next-themes
- **`src/components/ui/theme-toggle.tsx`** - Theme toggle button component for switching between light/dark modes

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Install Theme from tweakcn
- Run `pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/cmgtuh9d2000204jo6aqg01kr`
- This command will automatically:
  - Update `components.json` with the new theme configuration
  - Update `src/app/globals.css` with the DominAD color palette and design tokens
  - Install and configure the Poppins, Libre Baskerville, and IBM Plex Mono fonts
  - Set the border radius to 0.375rem
  - Apply both light and dark mode color schemes

### Step 2: Update Root Layout with Theme Fonts
- Update `src/app/layout.tsx` to replace Manrope font with Poppins (sans), Libre Baskerville (serif), and IBM Plex Mono (mono)
- Import the new fonts from `next/font/google`
- Update the font variables in the className
- Keep GeistMono as fallback if needed or replace with IBM Plex Mono
- Ensure `suppressHydrationWarning` is set on `<html>` tag (already present)

### Step 3: Create ThemeProvider Component
- Create `src/components/theme-provider.tsx` following next-themes best practices
- Import `ThemeProvider` from `next-themes`
- Configure with:
  - `attribute="class"` for Tailwind CSS v4 compatibility
  - `defaultTheme="dark"` to set dark mode as default
  - `enableSystem={false}` to disable system preference (default to dark)
  - `disableTransitionOnChange={false}` for smooth theme transitions
- Export the component for use in layouts

### Step 4: Integrate ThemeProvider in Root Layout
- Update `src/app/layout.tsx` to wrap children with ThemeProvider
- Place ThemeProvider inside ErrorBoundaryProvider
- Ensure proper nesting order: html > body > ErrorBoundaryProvider > ThemeProvider > children

### Step 5: Create Theme Toggle Component
- Create `src/components/ui/theme-toggle.tsx` component
- Use `useTheme` hook from `next-themes`
- Implement toggle button with:
  - Sun icon for light mode
  - Moon icon for dark mode
  - Smooth transition animation
  - Accessible button with proper ARIA labels
- Style using shadcn/ui Button component with variant="ghost" or "outline"
- Add loading state to prevent hydration mismatch

### Step 6: Add Theme Toggle to Dashboard Header
- Update `src/app/dashboard/layout.tsx` to include the theme toggle component
- Position the toggle in the header area (line 25-31) near the "DominAD Dashboard" title
- Place it on the right side of the header for easy access
- Ensure it's visible and accessible on all dashboard pages
- The toggle should be a client component, so ensure proper "use client" directive

### Step 7: Add Theme Toggle to Landing Page Navigation
- Update `src/components/landing/LandingNav.tsx` to include the theme toggle
- Position it next to the "Sign Up" button in the navigation bar
- Maintain consistent styling with the dashboard theme toggle
- Ensure responsive behavior on mobile devices

### Step 8: Verify Theme Colors and Typography
- Inspect `src/app/globals.css` to ensure all theme colors were applied correctly:
  - Light mode: white background, deep blue-gray foreground, medium blue primary, orange-brown secondary
  - Dark mode: deep navy-blue background, white foreground, medium blue primary, orange-brown secondary
  - Chart colors: 5-color palette from warm reds through oranges to browns
  - Sidebar colors: properly themed for both modes
- Verify font variables are correctly defined in CSS
- Check that all OKLCH color values are properly formatted

### Step 9: Test Theme Persistence
- Verify that theme selection persists across page navigation
- Test that dark mode is the default on first visit
- Ensure theme preference is saved in localStorage
- Test theme switching doesn't cause layout shifts or flashes

### Step 10: Update Global CSS Custom Properties
- Review and adjust any custom CSS in `src/app/globals.css` that may conflict with the new theme
- Ensure the `.copilotKitMessages` styles (lines 183-209) work well with both themes
- Update any hardcoded colors to use CSS custom properties
- Verify the `.blur-content` and `.dialog-scrollable` styles are theme-aware

### Step 11: Run Validation Commands
- Execute all validation commands listed below to ensure zero regressions

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm build` - Build the application to ensure no TypeScript errors or build failures
- `pnpm lint` - Run ESLint to ensure code quality standards are met
- Manual testing checklist:
  - Visit `/` (landing page) and verify theme toggle works
  - Visit `/dashboard` and verify theme toggle works
  - Verify dark mode is default on first visit
  - Toggle between light and dark modes multiple times
  - Refresh page and verify theme preference persists
  - Check all UI components render correctly in both themes:
    - Buttons, inputs, cards, tables
    - Sidebar and navigation
    - CopilotKit chat interface
    - Dialogs and popovers
  - Verify fonts are loaded correctly (Poppins for sans, Libre Baskerville for serif, IBM Plex Mono for mono)
  - Test responsive behavior on mobile/tablet/desktop
  - Verify no console errors or warnings
  - Check color contrast meets accessibility standards in both themes

## Notes

### Theme Details from tweakcn
The DominAD theme includes:
- **Typography:**
  - Sans: Poppins (replaces Manrope)
  - Serif: Libre Baskerville
  - Mono: IBM Plex Mono (can replace GeistMono)
  - Border radius: 0.375rem

- **Color Palette:**
  - Light mode: White background, blue-gray text, medium blue primary, orange-brown secondary
  - Dark mode: Navy-blue background, white text, medium blue primary, orange-brown secondary
  - Chart colors optimized for data visualization
  - Sidebar themed with orange-brown and blue accents

- **Design System:**
  - Uses OKLCH color space (compatible with Tailwind CSS v4)
  - Shadow system with consistent tokens (2xs to 2xl)
  - 12% opacity shadows with 16px blur

### Implementation Considerations
- `next-themes` is already installed (v0.4.6), no need to reinstall
- The theme will be applied via the tweakcn CLI command, which automates most of the color/font setup
- Default theme should be "dark" as requested by the user
- Theme toggle should be accessible and visible on all pages
- The current custom DominAD colors in `globals.css` will be replaced by the tweakcn theme
- Ensure no hydration mismatches by using `suppressHydrationWarning` and proper client component patterns
- The theme provider must be client-side only ("use client" directive required)

### shadcn/ui Theme Installation
The command `pnpm dlx shadcn@latest add <theme-url>` will:
1. Update `components.json` with theme config
2. Replace colors in `globals.css`
3. Add font imports if needed
4. Apply design tokens (radius, shadows, etc.)

This is the recommended way to apply themes from the shadcn/ui ecosystem and tweakcn registry.
