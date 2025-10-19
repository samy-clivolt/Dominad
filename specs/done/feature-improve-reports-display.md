# Feature: Amélioration de l'Affichage des Rapports d'Analyse

## Metadata
prompt: `Nous avons besoin d'améliorer l'affichage des rapports d'analyse dans l'application. Actuellement, il y a trois problèmes à résoudre :

  ## 1. Historique des Analyses dans AdAnalysisPanel
  Le panneau `AdAnalysisPanel.tsx` affiche actuellement une section "Active & Recent Tasks" mais elle est vide ou ne montre pas les vraies analyses.

  Objectif : Récupérer et afficher l'historique réel des analyses depuis la base de données (dev.db) en utilisant la table `reports` et ses relations. Montrer les analyses
  récentes (30 derniers jours) avec leur statut, date, type, et nombre d'ads analysés.

  ## 2. LatestReports Component
  Le composant `LatestReports` (probablement dans le dashboard) est actuellement vide.

  Objectif : Implémenter la logique pour récupérer les derniers rapports depuis la base de données et les afficher avec les informations pertinentes (nom, type, date, statut).

  ## 3. Visualisation des Reports dans /dashboard/reports/
  Sur la page `/dashboard/reports/`, on peut voir la liste des rapports dans un tableau mais il n'y a aucun moyen d'ouvrir ou de voir le contenu détaillé d'un rapport. Pas de
  bouton "View", pas de dialog, rien.

  Objectif : Ajouter un moyen de visualiser le contenu complet d'un rapport (résultats de l'analyse, insights, recommendations, ads analysés, etc.). Cela peut être via :
  - Un bouton "View Details" dans chaque ligne du tableau
  - Un dialog/modal qui s'ouvre au clic
  - Une page dédiée `/dashboard/reports/[id]`

  ## Contraintes Techniques
  - Utiliser les repositories existants dans `src/lib/db/repositories/` (reports.ts, report-ads.ts)
  - La table `reports` contient les champs : results (JSON), insights (JSON), metadata (JSON), type, analysisType
  - Les reports sont liés aux ads via la table junction `report_ads` qui référence `ad_creatives`
  - Respecter les types TypeScript existants dans `src/lib/dashboard/types.ts`
  - Utiliser les composants UI shadcn/ui existants (Dialog, Card, Table, etc.)

  Crée une solution complète qui résout ces trois problèmes de manière cohérente.`

## Feature Description

Cette fonctionnalité vise à améliorer l'expérience utilisateur concernant la visualisation et l'accès aux rapports d'analyse d'ads dans l'application Dominad. Actuellement, bien que les rapports soient stockés dans la base de données, l'interface utilisateur ne permet pas de les consulter efficacement. Cette amélioration se concentre sur trois domaines clés :

1. **Affichage de l'historique dans AdAnalysisPanel** : Remplacement des tâches d'analyse par des rapports réels depuis la base de données avec statut, date, et nombre d'ads analysés.

2. **Activation du composant LatestReports** : Connexion du composant à l'API pour récupérer et afficher les rapports récents avec leurs insights.

3. **Visualisation détaillée des rapports** : Création d'un système permettant de consulter le contenu complet d'un rapport (résultats d'analyse, insights, recommendations, ads analysés) via un dialog modal accessible depuis le tableau de rapports.

## User Story

**En tant qu'** utilisateur d'Dominad analysant les stratégies publicitaires de mes concurrents

**Je souhaite** pouvoir consulter facilement l'historique et les détails complets de mes rapports d'analyse

**Afin de** comprendre les insights générés par l'IA, prendre des décisions marketing éclairées, et suivre l'évolution de mes analyses au fil du temps.

## Problem Statement

Actuellement, l'application Dominad génère des rapports d'analyse d'ads et les stocke dans la base de données avec des informations riches (résultats, insights, metadata, liens vers les ads analysés). Cependant, plusieurs problèmes limitent l'utilité de ces rapports :

1. **Historique incomplet** : Le panneau `AdAnalysisPanel` montre une section "Active & Recent Tasks" qui affiche les tâches d'analyse en cours mais ne montre pas les rapports terminés ni leur historique.

2. **Composant non fonctionnel** : Le composant `LatestReports` utilise des données mockées (`getReportsByCompetitorId`) et n'affiche pas les vrais rapports depuis la base de données.

3. **Aucune visualisation détaillée** : Sur la page `/dashboard/reports/`, les utilisateurs voient un tableau listant les rapports mais n'ont aucun moyen d'ouvrir ou de consulter le contenu détaillé (résultats, insights, ads analysés).

Ces limitations empêchent les utilisateurs de tirer pleinement parti des analyses générées par l'IA et réduisent la valeur perçue du produit.

## Solution Statement

La solution consiste à créer une expérience cohérente de consultation des rapports en trois parties :

1. **Intégration de l'historique dans AdAnalysisPanel** :
   - Modifier `AdAnalysisPanel` pour récupérer les rapports depuis l'API `/api/reports` avec filtrage par `competitorId`
   - Afficher les 5 derniers rapports (30 jours) dans l'accordéon "Active & Recent Tasks"
   - Montrer le statut, type d'analyse, date, et nombre d'ads analysés pour chaque rapport
   - Ajouter un lien "View Details" pour ouvrir le dialog de détails

2. **Activation du composant LatestReports** :
   - Connecter `LatestReports` à l'API `/api/reports` pour récupérer les vrais rapports
   - Utiliser `getWithAds()` du repository pour obtenir les rapports avec leurs adIds
   - Afficher les insights réels depuis le champ `insights` (JSON)
   - Conserver l'UI existante avec les cartes de prévisualisation

3. **Dialog de visualisation détaillée** :
   - Créer un nouveau composant `ReportDetailDialog` réutilisable
   - Ajouter une colonne "Actions" dans le tableau de rapports avec un bouton "View"
   - Le dialog affiche :
     - En-tête avec nom, type, statut, date
     - Section Results (JSON structuré)
     - Section Insights (liste à puces)
     - Section Analyzed Ads (liste des ads avec liens vers AdDetailDialog)
     - Metadata additionnel
   - Rendre les rows du tableau cliquables pour ouvrir le dialog

Cette approche garantit une expérience utilisateur fluide et cohérente à travers l'application.

## Relevant Files

### Existing Files to Modify

- **`src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`** : Ajouter la récupération des rapports depuis l'API et afficher l'historique réel dans l'accordéon "Active & Recent Tasks"

- **`src/components/dashboard/competitor-detail/LatestReports.tsx`** : Remplacer la logique mockée par des appels API réels pour récupérer les rapports depuis la base de données

- **`src/components/dashboard/competitor-detail/ReportPreviewCard.tsx`** : Adapter pour afficher les vrais insights depuis `report.insights` JSON

- **`src/components/dashboard/reports/columns.tsx`** : Ajouter une colonne "Actions" avec un bouton "View Details" pour ouvrir le dialog

- **`src/components/dashboard/reports/data-table.tsx`** : Ajouter la gestion de l'état du dialog et passer le handler aux colonnes

- **`src/app/dashboard/reports/page.tsx`** : Intégrer le `ReportDetailDialog` et gérer l'ouverture/fermeture

- **`src/app/dashboard/competitors/[id]/page.tsx`** : Modifier `getReportsByCompetitorId` pour utiliser l'API `/api/reports` au lieu des données mockées

- **`src/lib/dashboard/data.ts`** : Créer une nouvelle fonction `getReportsByCompetitorIdFromAPI()` qui fait un fetch réel vers `/api/reports?competitorId=X`

### New Files to Create

- **`src/components/dashboard/reports/ReportDetailDialog.tsx`** : Nouveau composant dialog pour afficher les détails complets d'un rapport avec sections Results, Insights, Analyzed Ads, et Metadata

- **`src/components/dashboard/reports/ReportHistoryItem.tsx`** (optionnel) : Composant réutilisable pour afficher un item de rapport dans l'historique (utilisé dans AdAnalysisPanel)

## Implementation Plan

### Phase 1: Foundation - API Integration & Data Layer

**Objectif** : Établir la couche de données pour récupérer les rapports réels depuis l'API

**Actions** :
1. Créer la fonction `getReportsByCompetitorIdFromAPI()` dans `src/lib/dashboard/data.ts`
2. Tester l'endpoint `/api/reports` avec les paramètres `competitorId`, `limit`, `orderBy`
3. Vérifier que `getWithAds()` du repository retourne bien les `adIds` associés
4. Valider la structure des données retournées (results, insights, metadata en JSON)

### Phase 2: Core Implementation - Components Development

**Objectif** : Implémenter les composants principaux pour afficher les rapports

**Actions** :
1. Créer le composant `ReportDetailDialog` avec sections Results, Insights, Ads
2. Modifier `AdAnalysisPanel` pour intégrer l'historique des rapports
3. Mettre à jour `LatestReports` pour utiliser l'API réelle
4. Ajouter la colonne "Actions" dans `columns.tsx` avec bouton "View"

### Phase 3: Integration - UI/UX Polish & Testing

**Objectif** : Intégrer tous les composants et assurer une expérience utilisateur cohérente

**Actions** :
1. Intégrer le `ReportDetailDialog` dans la page `/dashboard/reports`
2. Gérer l'état d'ouverture/fermeture du dialog
3. Rendre les rows du tableau cliquables
4. Ajouter des états de chargement et de gestion d'erreurs
5. Tester le flux complet de consultation des rapports
6. Valider l'affichage des insights et des résultats JSON

## Step by Step Tasks

### 1. Créer la fonction API pour récupérer les rapports par competitorId

- Ouvrir `src/lib/dashboard/data.ts`
- Ajouter une nouvelle fonction `getReportsByCompetitorIdFromAPI(competitorId: string): Promise<Report[]>`
- Implémenter un fetch vers `/api/reports?competitorId=${id}&orderBy=date&orderDirection=desc&limit=10`
- Gérer les erreurs et retourner un tableau vide en cas d'échec
- Logger les erreurs avec le logger existant

### 2. Créer le composant ReportDetailDialog

- Créer le fichier `src/components/dashboard/reports/ReportDetailDialog.tsx`
- Importer les composants shadcn/ui : `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `Card`, `Badge`, `ScrollArea`
- Créer l'interface props : `{ report: Report | null; open: boolean; onOpenChange: (open: boolean) => void }`
- Implémenter les sections :
  - **Header** : Nom du rapport, type (Badge), statut (Badge), date formatée
  - **Results Section** : Afficher `report.results` en JSON formaté ou comme objet structuré
  - **Insights Section** : Liste à puces avec `report.insights` (array de strings)
  - **Analyzed Ads Section** : Liste des `report.adIds` avec nombre total et liens potentiels
  - **Metadata Section** : Afficher `report.metadata` en JSON formaté (collapsible)
- Ajouter un bouton "Close" dans le footer
- Gérer le cas où `report` est `null` (afficher un loading ou message)

### 3. Modifier AdAnalysisPanel pour afficher l'historique des rapports

- Ouvrir `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`
- Ajouter un state `[reports, setReports] = useState<Report[]>([])`
- Ajouter un `useEffect` pour fetch les rapports :
  ```typescript
  useEffect(() => {
    async function fetchReports() {
      const data = await getReportsByCompetitorIdFromAPI(competitor.id);
      setReports(data.slice(0, 5)); // 5 derniers rapports
    }
    fetchReports();
  }, [competitor.id]);
  ```
- Filtrer les rapports des 30 derniers jours :
  ```typescript
  const recentReports = reports.filter(report => {
    const reportDate = new Date(report.date);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return reportDate >= thirtyDaysAgo;
  });
  ```
- Dans l'accordéon "Active & Recent Tasks", afficher les `recentReports` en plus des `recentTasks`
- Pour chaque rapport, afficher :
  - Icône de rapport (FileText)
  - Nom du rapport
  - Type d'analyse (Badge)
  - Date relative (formatRelativeDate)
  - Nombre d'ads analysés (si disponible via `report.adIds?.length`)
  - Bouton "View Details" qui ouvre un dialog (TODO: implémenter dans étape suivante)

### 4. Mettre à jour LatestReports pour utiliser l'API réelle

- Ouvrir `src/components/dashboard/competitor-detail/LatestReports.tsx`
- Ajouter un state pour les rapports : `[reports, setReports] = useState<Report[]>([])`
- Ajouter un state pour le loading : `[loading, setLoading] = useState(true)`
- Remplacer la prop `reports` par un `competitorId` prop
- Implémenter un `useEffect` pour fetch les rapports :
  ```typescript
  useEffect(() => {
    async function fetchReports() {
      setLoading(true);
      try {
        const response = await fetch(`/api/reports?competitorId=${competitorId}&limit=4&orderBy=date&orderDirection=desc`);
        const data = await response.json();
        if (data.success) {
          setReports(data.reports);
        }
      } catch (error) {
        console.error('Error fetching reports:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchReports();
  }, [competitorId]);
  ```
- Ajouter un état de chargement avec Skeleton
- Modifier `ReportPreviewCard` pour accepter `report.insights` réel (array de strings)
- Gérer le cas où `insights` est vide ou undefined

### 5. Modifier ReportPreviewCard pour afficher les vrais insights

- Ouvrir `src/components/dashboard/competitor-detail/ReportPreviewCard.tsx`
- Modifier la logique pour utiliser `report.insights` s'il est disponible :
  ```typescript
  const displayInsights = report.insights && report.insights.length > 0
    ? report.insights
    : defaultInsights;
  ```
- S'assurer que le parsing du JSON fonctionne si `insights` est une string JSON
- Afficher jusqu'à 3 insights dans la carte

### 6. Ajouter la colonne Actions dans le tableau de rapports

- Ouvrir `src/components/dashboard/reports/columns.tsx`
- Ajouter une nouvelle colonne à la fin du tableau `columns` :
  ```typescript
  {
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) => {
      const report = row.original;
      return (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            // Cette fonction sera passée via le contexte du table
            row.original.onViewDetails?.(report);
          }}
        >
          <Eye className="h-4 w-4 mr-2" />
          View
        </Button>
      );
    },
    enableSorting: false,
    enableHiding: false,
  }
  ```
- Importer l'icône `Eye` de `lucide-react`
- Note : Le handler `onViewDetails` sera injecté au niveau du DataTable

### 7. Gérer l'ouverture du dialog dans le DataTable

- Ouvrir `src/components/dashboard/reports/data-table.tsx`
- Ajouter un state pour le dialog :
  ```typescript
  const [selectedReport, setSelectedReport] = useState<TData | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  ```
- Créer un handler :
  ```typescript
  const handleViewDetails = (report: TData) => {
    setSelectedReport(report);
    setDialogOpen(true);
  };
  ```
- Modifier la configuration du `useReactTable` pour injecter le handler :
  ```typescript
  const table = useReactTable({
    data: data.map(item => ({ ...item, onViewDetails: handleViewDetails })),
    // ... reste de la config
  });
  ```
- Rendre les rows cliquables en ajoutant un `onClick` sur `TableRow` :
  ```typescript
  <TableRow
    key={row.id}
    data-state={row.getIsSelected() && 'selected'}
    onClick={() => handleViewDetails(row.original)}
    className="cursor-pointer hover:bg-muted/50"
  >
  ```

### 8. Intégrer ReportDetailDialog dans la page Reports

- Ouvrir `src/app/dashboard/reports/page.tsx`
- Importer le `ReportDetailDialog`
- Ajouter le state pour le dialog au niveau de la page :
  ```typescript
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  ```
- Passer ces props au `ReportsTable` (via un wrapper ou modification de ReportsTable)
- Ajouter le dialog après le tableau :
  ```typescript
  <ReportDetailDialog
    report={selectedReport}
    open={dialogOpen}
    onOpenChange={setDialogOpen}
  />
  ```
- Modifier `ReportsTable` pour accepter les props de gestion du dialog

### 9. Récupérer les adIds pour chaque rapport dans le dialog

- Dans `ReportDetailDialog`, ajouter un état pour les adIds :
  ```typescript
  const [adIds, setAdIds] = useState<string[]>([]);
  const [loadingAds, setLoadingAds] = useState(false);
  ```
- Ajouter un `useEffect` pour fetch les adIds quand le rapport change :
  ```typescript
  useEffect(() => {
    if (!report?.id) return;

    async function fetchReportWithAds() {
      setLoadingAds(true);
      try {
        const response = await fetch(`/api/reports/${report.id}`);
        const data = await response.json();
        if (data.success && data.report.adIds) {
          setAdIds(data.report.adIds);
        }
      } catch (error) {
        console.error('Error fetching report ads:', error);
      } finally {
        setLoadingAds(false);
      }
    }

    fetchReportWithAds();
  }, [report?.id]);
  ```
- Afficher les adIds dans la section "Analyzed Ads" avec le nombre total

### 10. Modifier la page competitor detail pour utiliser l'API réelle

- Ouvrir `src/app/dashboard/competitors/[id]/page.tsx`
- Remplacer l'appel à `getReportsByCompetitorId(competitorId)` par un appel API :
  ```typescript
  useEffect(() => {
    params.then(({ id: competitorId }) => {
      setId(competitorId);

      // Fetch reports from API instead of mock data
      fetch(`/api/reports?competitorId=${competitorId}&limit=5&orderBy=date&orderDirection=desc`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setReports(data.reports);
          }
        })
        .catch(err => {
          console.error('Error fetching reports:', err);
          setReports([]);
        });

      // ... autres fetches
    });
  }, [params]);
  ```
- Passer `competitorId` au composant `LatestReports` au lieu du tableau `reports`

### 11. Ajouter la gestion d'erreurs et les états de chargement

- Dans `AdAnalysisPanel`, ajouter un state `loadingReports` et afficher un skeleton pendant le chargement
- Dans `LatestReports`, afficher des cartes skeleton pendant le chargement
- Dans `ReportDetailDialog`, afficher un spinner dans la section "Analyzed Ads" pendant `loadingAds`
- Ajouter des messages d'erreur avec `toast` en cas d'échec des requêtes
- Utiliser le `logger` pour enregistrer les erreurs

### 12. Formatter l'affichage des résultats JSON dans le dialog

- Dans `ReportDetailDialog`, créer une fonction helper pour formatter le JSON :
  ```typescript
  const formatResults = (results: any) => {
    if (!results) return 'No results available';

    // Si c'est une string, essayer de parser
    if (typeof results === 'string') {
      try {
        results = JSON.parse(results);
      } catch {
        return results;
      }
    }

    // Si c'est un objet structuré avec des clés spécifiques
    if (typeof results === 'object') {
      return (
        <div className="space-y-4">
          {Object.entries(results).map(([key, value]) => (
            <div key={key}>
              <h4 className="font-semibold capitalize mb-2">
                {key.replace(/_/g, ' ')}
              </h4>
              <p className="text-sm text-muted-foreground">
                {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
              </p>
            </div>
          ))}
        </div>
      );
    }

    return String(results);
  };
  ```
- Utiliser cette fonction dans la section Results

### 13. Ajouter des tests pour les nouveaux composants (optionnel mais recommandé)

- Créer `src/components/dashboard/reports/__tests__/ReportDetailDialog.test.tsx`
- Tester l'affichage du dialog avec différentes données de rapport
- Tester l'ouverture/fermeture du dialog
- Tester le cas où le rapport est null
- Tester le loading des adIds

### 14. Documentation et polish final

- Ajouter des commentaires JSDoc sur les nouvelles fonctions et composants
- Vérifier la cohérence des types TypeScript (Report, AnalysisReport)
- S'assurer que tous les imports sont corrects
- Vérifier que les styles sont cohérents avec le design system
- Tester le responsive design du dialog sur mobile
- Valider l'accessibilité (keyboard navigation, aria-labels)

## Testing Strategy

### Unit Tests

1. **getReportsByCompetitorIdFromAPI()** :
   - Tester avec un competitorId valide (mock fetch)
   - Tester la gestion d'erreur réseau
   - Vérifier que le filtre par competitorId fonctionne
   - Vérifier le tri et la limite

2. **ReportDetailDialog** :
   - Tester le rendu avec un rapport complet
   - Tester le rendu avec un rapport sans insights
   - Tester le rendu avec un rapport sans adIds
   - Tester l'ouverture et fermeture du dialog
   - Tester le loading state pour les adIds

3. **AdAnalysisPanel** :
   - Tester l'affichage des rapports récents (30 jours)
   - Tester le tri par date
   - Tester le cas où il n'y a aucun rapport
   - Tester le loading state

4. **LatestReports** :
   - Tester l'affichage avec des rapports valides
   - Tester l'affichage sans rapports (empty state)
   - Tester le loading state
   - Tester l'affichage des insights réels

### Integration Tests

1. **Flow complet de visualisation d'un rapport** :
   - Naviguer vers `/dashboard/reports`
   - Cliquer sur un rapport dans le tableau
   - Vérifier que le dialog s'ouvre
   - Vérifier que les sections Results, Insights, et Ads sont affichées
   - Fermer le dialog

2. **Flow depuis la page competitor detail** :
   - Naviguer vers `/dashboard/competitors/[id]`
   - Vérifier que `LatestReports` affiche les rapports
   - Vérifier que `AdAnalysisPanel` affiche l'historique
   - Cliquer sur "View Details" dans un rapport
   - Vérifier l'ouverture du dialog

3. **Performance avec de nombreux rapports** :
   - Tester avec 100+ rapports dans le tableau
   - Vérifier la pagination
   - Vérifier le filtrage
   - Vérifier que le chargement est performant

### Edge Cases

1. **Rapport sans insights** : Le dialog doit afficher un message "No insights available"
2. **Rapport sans adIds** : La section "Analyzed Ads" doit afficher "No ads analyzed"
3. **Results en format texte** : Doit s'afficher correctement sans erreur de parsing JSON
4. **Results en JSON complexe** : Doit formatter correctement les objets imbriqués
5. **Rapport très ancien** : Doit s'afficher même si les ads associés n'existent plus
6. **API timeout** : Doit afficher un message d'erreur utilisateur-friendly
7. **Rapport en cours de génération** : Statut "Draft" doit être clairement visible
8. **Aucun rapport disponible** : Empty states doivent être affichés partout

## Acceptance Criteria

### Critère 1: Historique des rapports dans AdAnalysisPanel
- [ ] L'accordéon "Active & Recent Tasks" affiche les 5 derniers rapports (30 jours max)
- [ ] Chaque rapport montre : nom, type d'analyse (Badge), date relative, nombre d'ads
- [ ] Les rapports sont triés du plus récent au plus ancien
- [ ] Un message "No recent reports" s'affiche s'il n'y a aucun rapport
- [ ] Un état de chargement (skeleton) est affiché pendant le fetch

### Critère 2: LatestReports fonctionnel
- [ ] Le composant récupère les rapports depuis l'API `/api/reports`
- [ ] Les 4 derniers rapports du competitor sont affichés
- [ ] Les insights réels depuis `report.insights` sont affichés (jusqu'à 3 par carte)
- [ ] Un état de chargement est affiché pendant le fetch
- [ ] Un empty state s'affiche s'il n'y a aucun rapport
- [ ] Le lien "View All Reports" redirige vers `/dashboard/reports?competitor=X`

### Critère 3: Visualisation détaillée des rapports
- [ ] Un bouton "View" est présent dans chaque ligne du tableau
- [ ] Cliquer sur le bouton ouvre le `ReportDetailDialog`
- [ ] Cliquer sur une ligne du tableau ouvre également le dialog
- [ ] Le dialog affiche :
  - [ ] Header avec nom, type (Badge), statut (Badge), date formatée
  - [ ] Section "Results" avec le contenu formaté de `report.results`
  - [ ] Section "Insights" avec la liste des insights (puces)
  - [ ] Section "Analyzed Ads" avec le nombre total d'ads et leurs IDs
  - [ ] Section "Metadata" (optionnelle, collapsible)
- [ ] Un bouton "Close" ferme le dialog
- [ ] Le dialog est responsive (mobile, tablet, desktop)
- [ ] Le dialog est accessible (keyboard navigation, escape to close)

### Critère 4: Gestion d'erreurs et loading states
- [ ] Les erreurs API sont loggées avec le logger existant
- [ ] Les erreurs sont affichées à l'utilisateur avec `toast`
- [ ] Les états de chargement sont visuels et clairs (skeleton, spinner)
- [ ] Les timeouts réseau sont gérés gracieusement

### Critère 5: Cohérence et intégration
- [ ] Les types TypeScript sont respectés partout
- [ ] Les composants shadcn/ui sont utilisés correctement
- [ ] Le style visuel est cohérent avec le reste de l'app
- [ ] Les données mockées dans `data.ts` ne sont plus utilisées pour les rapports
- [ ] La navigation entre les pages fonctionne correctement

## Validation Commands

Execute these commands to validate the feature is complete:

**1. Type-checking TypeScript**
```bash
pnpm tsc --noEmit
```
- Doit compiler sans erreur TypeScript

**2. Linting**
```bash
pnpm lint
```
- Aucune erreur ESLint ne doit être présente

**3. Build de production**
```bash
pnpm build
```
- Le build doit se terminer avec succès

**4. Tests manuels - Vérifier le flow complet**
```bash
pnpm dev
```
Puis dans le navigateur :
- Naviguer vers `/dashboard/reports`
- Vérifier que les rapports s'affichent dans le tableau
- Cliquer sur un rapport → vérifier l'ouverture du dialog
- Vérifier que Results, Insights, et Ads s'affichent correctement
- Fermer le dialog
- Naviguer vers `/dashboard/competitors/[id]` (ex: id=1)
- Vérifier que `LatestReports` affiche les rapports
- Vérifier que `AdAnalysisPanel` affiche l'historique dans l'accordéon
- Cliquer sur "View Details" dans un rapport
- Vérifier l'ouverture du dialog

**5. Vérifier les logs**
```bash
# Vérifier que les logs sont présents pour les requêtes API
# Ouvrir la console du navigateur et vérifier qu'il n'y a pas d'erreur
```

**6. Tester avec la base de données dev**
```bash
# S'assurer que dev.db contient des rapports
pnpm db:studio
```
- Vérifier dans Drizzle Studio que la table `reports` contient des données
- Vérifier que `report_ads` a des relations
- Si nécessaire, créer des rapports de test via l'API `/api/analyze-ads`

**7. Tester le responsive design**
- Tester sur mobile (DevTools responsive mode)
- Tester sur tablet
- Vérifier que le dialog s'adapte correctement

## Notes

### Dépendances existantes

Aucune nouvelle librairie n'est nécessaire. Tous les composants et outils requis sont déjà disponibles :
- shadcn/ui : Dialog, Card, Badge, Button, ScrollArea, Skeleton
- lucide-react : Eye, FileText, ArrowRight icons
- fetch API native pour les requêtes
- Logger existant dans `src/lib/logger.ts`
- Repositories existants dans `src/lib/db/repositories/`

### Considérations futures

1. **Pagination des rapports** : Si le nombre de rapports augmente significativement, implémenter une pagination dans `LatestReports` et `AdAnalysisPanel`

2. **Filtrage avancé** : Ajouter des filtres par type d'analyse, date range, statut dans la page `/dashboard/reports`

3. **Export des rapports** : Ajouter un bouton "Export PDF" ou "Export JSON" dans le dialog

4. **Partage des rapports** : Permettre de générer un lien de partage pour un rapport

5. **Comparaison de rapports** : Permettre de sélectionner plusieurs rapports et les comparer côte à côte

6. **Notifications** : Notifier l'utilisateur quand un nouveau rapport est généré

7. **Amélioration du formatting des Results** : Créer des renderers spécifiques pour chaque type d'analyse (bulk-ads, component-specific, landing-page-full)

8. **Liens vers les ads** : Dans la section "Analyzed Ads", rendre les IDs cliquables pour ouvrir l'AdDetailDialog correspondant

### Migration des données mockées

La fonction `getReportsByCompetitorId()` dans `data.ts` utilise actuellement des données mockées et un matching simple par nom de competitor. Cette implémentation sera remplacée par l'API réelle. Cependant, les `mockReports` peuvent être conservés pour les tests unitaires et le développement.

### Structure du JSON Results

Le champ `results` dans la table `reports` peut avoir différents formats selon le type d'analyse :
- **bulk-ads** : `{ summary: string, patterns: [], themes: [], evolution: {} }`
- **component-specific** : `{ aspect: string, findings: [], examples: [], recommendations: [] }`
- **landing-page-full** : `{ alignment_score: number, cohesion: [], optimization: [], issues: [] }`

Le formatter dans `ReportDetailDialog` doit être suffisamment flexible pour gérer ces différents formats.

### Performance considerations

- Implémenter un cache côté client pour les rapports récemment consultés
- Utiliser React Query ou SWR pour la gestion du cache et de la synchronisation (future improvement)
- Paginer les `adIds` si un rapport contient plus de 50 ads
