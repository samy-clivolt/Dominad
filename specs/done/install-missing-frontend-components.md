# Chore: Installation des Composants Frontend Manquants

## Chore Description
Ce chore consiste à installer tous les packages npm manquants nécessaires pour le bon fonctionnement de l'application frontend Dominad. Après analyse approfondie du codebase, plusieurs dépendances critiques utilisées dans le code ne sont pas présentes dans le `package.json`. Ces packages sont essentiels pour les composants shadcn/ui, la gestion des formulaires avec React Hook Form, la validation avec Zod, et la gestion des thèmes.

Les packages manquants incluent :
- **react-hook-form** : Utilisé pour la gestion des formulaires dans `CompetitorFormDialog` et `WorkflowTriggerDialog`
- **@hookform/resolvers** : Nécessaire pour l'intégration de Zod avec React Hook Form
- **sonner** : Bibliothèque de notifications toast utilisée dans l'application
- **next-themes** : Gestion du thème dark/light mode
- **@radix-ui/react-label** : Composant primitif Radix UI pour les labels
- **@radix-ui/react-dialog** : Composant primitif Radix UI pour les dialogues
- **@radix-ui/react-alert-dialog** : Composant primitif Radix UI pour les dialogues d'alerte
- **@radix-ui/react-select** : Composant primitif Radix UI pour les selects
- **@radix-ui/react-checkbox** : Composant primitif Radix UI pour les checkboxes
- **@radix-ui/react-separator** : Composant primitif Radix UI pour les séparateurs
- **@radix-ui/react-tooltip** : Composant primitif Radix UI pour les tooltips
- **@radix-ui/react-popover** : Composant primitif Radix UI pour les popovers

## Relevant Files
Use these files to resolve the chore:

### Files to Verify/Update

- **package.json** - Le fichier de configuration des dépendances npm qui doit être mis à jour avec les packages manquants
  - Raison : C'est le fichier central qui déclare toutes les dépendances du projet

- **src/components/ui/form.tsx** - Composant Form qui utilise `react-hook-form` et `@radix-ui/react-label`
  - Raison : Importe directement `react-hook-form` (lignes 7-14) et `@radix-ui/react-label` (ligne 4)

- **src/components/ui/sonner.tsx** - Composant Toaster qui utilise `sonner` et `next-themes`
  - Raison : Importe `sonner` (ligne 4) et `next-themes` (ligne 3)

- **src/components/dashboard/CompetitorFormDialog.tsx** - Dialogue de formulaire qui utilise `react-hook-form` et `@hookform/resolvers/zod`
  - Raison : Importe `useForm` de react-hook-form (ligne 4) et `zodResolver` de @hookform/resolvers/zod (ligne 5)

- **src/components/dashboard/WorkflowTriggerDialog.tsx** - Dialogue de workflow qui utilise `react-hook-form` et `@hookform/resolvers/zod`
  - Raison : Utilise React Hook Form pour la gestion du formulaire de déclenchement de workflow

- **src/components/ui/dialog.tsx** - Composant Dialog qui utilise `@radix-ui/react-dialog`
  - Raison : Importe `@radix-ui/react-dialog` pour le composant primitif

- **src/components/ui/alert-dialog.tsx** - Composant AlertDialog qui utilise `@radix-ui/react-alert-dialog`
  - Raison : Importe `@radix-ui/react-alert-dialog` pour le composant primitif

- **src/components/ui/select.tsx** - Composant Select qui utilise `@radix-ui/react-select`
  - Raison : Importe `@radix-ui/react-select` pour le composant primitif

- **src/components/ui/checkbox.tsx** - Composant Checkbox qui utilise `@radix-ui/react-checkbox`
  - Raison : Importe `@radix-ui/react-checkbox` pour le composant primitif

- **src/components/ui/label.tsx** - Composant Label qui utilise `@radix-ui/react-label`
  - Raison : Importe `@radix-ui/react-label` pour le composant primitif

- **src/components/ui/separator.tsx** - Composant Separator qui utilise `@radix-ui/react-separator`
  - Raison : Importe `@radix-ui/react-separator` pour le composant primitif

- **src/components/ui/tooltip.tsx** - Composant Tooltip qui utilise `@radix-ui/react-tooltip`
  - Raison : Importe `@radix-ui/react-tooltip` pour le composant primitif

- **src/components/ui/popover.tsx** - Composant Popover qui utilise `@radix-ui/react-popover`
  - Raison : Importe `@radix-ui/react-popover` pour le composant primitif

- **src/components/ui/accordion.tsx** - Composant Accordion qui utilise `@radix-ui/react-accordion`
  - Raison : Importe `@radix-ui/react-accordion` pour le composant primitif

### Packages Déjà Installés (Vérification)

Les packages suivants sont déjà présents dans package.json et ne nécessitent pas d'installation :
- ✅ `@radix-ui/react-accordion` (v1.2.12)
- ✅ `@radix-ui/react-avatar` (v1.1.10)
- ✅ `@radix-ui/react-dropdown-menu` (v2.1.16)
- ✅ `@radix-ui/react-progress` (v1.1.7)
- ✅ `@radix-ui/react-slot` (v1.2.3)
- ✅ `zod` (v3.25.76)

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Vérifier les Dépendances Actuelles
- Lire le fichier `package.json` pour confirmer les packages déjà installés
- Identifier les versions compatibles pour les nouveaux packages
- S'assurer que les versions sont compatibles avec React 19 et Next.js 15

### Step 2: Installer React Hook Form et Résolveurs
- Installer `react-hook-form` pour la gestion des formulaires
- Installer `@hookform/resolvers` pour l'intégration avec Zod
- Ces packages sont critiques pour `CompetitorFormDialog.tsx` et `WorkflowTriggerDialog.tsx`

### Step 3: Installer les Packages UI Manquants
- Installer `sonner` pour les notifications toast
- Installer `next-themes` pour la gestion des thèmes

### Step 4: Installer les Composants Radix UI Manquants
- Installer `@radix-ui/react-label` pour les labels de formulaire
- Installer `@radix-ui/react-dialog` pour les dialogues
- Installer `@radix-ui/react-alert-dialog` pour les dialogues d'alerte
- Installer `@radix-ui/react-select` pour les menus déroulants
- Installer `@radix-ui/react-checkbox` pour les cases à cocher
- Installer `@radix-ui/react-separator` pour les séparateurs visuels
- Installer `@radix-ui/react-tooltip` pour les info-bulles
- Installer `@radix-ui/react-popover` pour les popovers

### Step 5: Vérifier l'Installation Complète
- Exécuter `pnpm install` pour s'assurer que toutes les dépendances sont correctement installées
- Vérifier qu'aucune erreur de dépendance peer n'est présente

### Step 6: Vérifier la Compilation TypeScript
- Exécuter `pnpm tsc --noEmit` pour vérifier qu'il n'y a pas d'erreurs TypeScript
- S'assurer que tous les imports sont résolus correctement

### Step 7: Tester le Build de Production
- Exécuter `pnpm build` pour vérifier que l'application se compile sans erreurs
- Vérifier que tous les composants sont correctement importés et utilisés

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm install` - Installer toutes les dépendances (doit s'exécuter sans erreurs)
- `pnpm tsc --noEmit` - Vérifier la compilation TypeScript sans erreurs
- `pnpm build` - Build de production pour valider l'intégration complète
- `pnpm lint` - Vérifier le linting sans erreurs

## Notes

### Versions Recommandées
- **react-hook-form**: ^7.53.0 (compatible React 19)
- **@hookform/resolvers**: ^3.9.1 (compatible avec react-hook-form 7.x)
- **sonner**: ^1.7.3 (dernière version stable)
- **next-themes**: ^0.4.4 (compatible Next.js 15)
- **@radix-ui/react-label**: ^2.1.1 (dernière version)
- **@radix-ui/react-dialog**: ^1.1.5 (dernière version)
- **@radix-ui/react-alert-dialog**: ^1.1.5 (dernière version)
- **@radix-ui/react-select**: ^2.1.6 (dernière version)
- **@radix-ui/react-checkbox**: ^1.1.6 (dernière version)
- **@radix-ui/react-separator**: ^1.1.1 (dernière version)
- **@radix-ui/react-tooltip**: ^1.1.7 (dernière version)
- **@radix-ui/react-popover**: ^1.1.5 (dernière version)

### Contexte Important
Le projet utilise déjà plusieurs composants shadcn/ui qui sont correctement installés. Cette tâche complète l'installation en ajoutant les packages manquants identifiés lors de l'analyse du code.

### Commande d'Installation Groupée
Pour installer tous les packages manquants en une seule commande :

```bash
pnpm add react-hook-form @hookform/resolvers sonner next-themes @radix-ui/react-label @radix-ui/react-dialog @radix-ui/react-alert-dialog @radix-ui/react-select @radix-ui/react-checkbox @radix-ui/react-separator @radix-ui/react-tooltip @radix-ui/react-popover
```

### Vérification Post-Installation
Après l'installation, vérifier que :
1. Aucun avertissement de peer dependency n'est présent
2. Les types TypeScript sont correctement résolus
3. L'application démarre sans erreurs avec `pnpm dev`
4. Le build de production réussit avec `pnpm build`
