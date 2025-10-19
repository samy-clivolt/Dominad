# Chore: Intégration de la base de données LibSQL pour remplacer les données mock

## Chore Description
Supprimer les données mock actuelles dans la liste des compétiteurs et dans les pages des compétiteurs, et mettre en place une base de données LibSQL pour le développement. Cette base de données stockera:
1. La liste des compétiteurs (competitors)
2. Les données scrapées Google Ads (scraped ads)
3. Les métadonnées associées aux vidéos téléchargées

Cette tâche remplace complètement le système de données mock existant dans `src/lib/dashboard/data.ts` par un système persistant utilisant LibSQL avec Drizzle ORM. L'application utilisera le package `@mastra/libsql` déjà présent dans `package.json`.

## Relevant Files
Files utilisés pour résoudre cette tâche:

**Configuration et schéma de base de données:**
- `src/lib/db/schema.ts` - Définir le schéma de la base de données avec Drizzle ORM (tables: competitors, ads, analysis_tasks, ad_insights)
- `src/lib/db/client.ts` - Client LibSQL et configuration de connexion
- `src/lib/db/migrations.ts` - Système de migration pour créer les tables
- `.env` - Configuration de la connexion à la base de données (ajouter TURSO_DATABASE_URL et TURSO_AUTH_TOKEN)

**Data access layer:**
- `src/lib/db/repositories/competitors.ts` - Repository pour les opérations CRUD sur les competitors
- `src/lib/db/repositories/ads.ts` - Repository pour les opérations sur les ads
- `src/lib/db/repositories/analysis-tasks.ts` - Repository pour les analysis tasks
- `src/lib/db/repositories/ad-insights.ts` - Repository pour les ad insights

**Modifications des composants existants:**
- `src/contexts/CompetitorContext.tsx` - Remplacer `mockCompetitors` par des appels API à la base de données
- `src/lib/dashboard/data.ts` - Retirer toutes les données mock et remplacer par des fonctions qui appellent l'API
- `src/app/dashboard/competitors/page.tsx` - Adapter pour utiliser les données de la base de données
- `src/app/dashboard/competitors/[id]/page.tsx` - Adapter pour utiliser les données de la base de données

**Nouvelles routes API:**
- `src/app/api/competitors/route.ts` - GET (list), POST (create)
- `src/app/api/competitors/[id]/route.ts` - GET (single), PATCH (update), DELETE
- `src/app/api/ads/route.ts` - GET (list by competitor), POST (create)
- `src/app/api/ads/[id]/route.ts` - GET, PATCH, DELETE
- `src/app/api/analysis-tasks/route.ts` - GET, POST
- `src/app/api/ad-insights/route.ts` - GET

**Modifications des routes API existantes:**
- `src/app/api/scrape-google-ads/route.ts` - Modifier pour sauvegarder les ads scrapées dans la base de données au lieu de simplement les retourner

### New Files
- `src/lib/db/schema.ts`
- `src/lib/db/client.ts`
- `src/lib/db/migrations.ts`
- `src/lib/db/repositories/competitors.ts`
- `src/lib/db/repositories/ads.ts`
- `src/lib/db/repositories/analysis-tasks.ts`
- `src/lib/db/repositories/ad-insights.ts`
- `src/lib/db/seed.ts` - Script pour initialiser la base de données avec des données de test
- `src/app/api/competitors/route.ts`
- `src/app/api/competitors/[id]/route.ts`
- `src/app/api/ads/route.ts`
- `src/app/api/ads/[id]/route.ts`
- `src/app/api/analysis-tasks/route.ts`
- `src/app/api/ad-insights/route.ts`
- `scripts/db-setup.ts` - Script pour initialiser la base de données

## Step by Step Tasks

### 1. Installer les dépendances nécessaires
- Vérifier que `@libsql/client`, `@mastra/libsql` et `drizzle-orm` sont présents dans `package.json`
- Installer `drizzle-kit` comme dev dependency pour les migrations
- Ajouter le script `db:generate` pour générer les migrations
- Ajouter le script `db:push` pour appliquer les migrations
- Ajouter le script `db:seed` pour remplir la base de données avec des données initiales

### 2. Configurer la base de données LibSQL
- Créer `src/lib/db/client.ts` avec la configuration du client LibSQL
- Supporter à la fois Turso (cloud) et SQLite local (file:./dev.db) pour le développement
- Ajouter les variables d'environnement dans `.env.example`:
  - `DATABASE_URL=file:./dev.db` (pour développement local)
  - `TURSO_DATABASE_URL` (optionnel, pour production)
  - `TURSO_AUTH_TOKEN` (optionnel, pour production)
- Configurer la gestion des erreurs de connexion avec logging

### 3. Créer le schéma de base de données
- Créer `src/lib/db/schema.ts` avec les tables suivantes:
  - **competitors**: id (text primary key), name, website, domain, status, googleAdvertiserId, targetCountries (json), targetLanguages (json), niche, industry, lastAnalysisDate, isMonitoring, createdAt, updatedAt
  - **ads**: id (text primary key), competitorId (foreign key), title, description, platform, imageUrl, detectedDate, firstSeenDate, lastSeenDate, status, adType, targetKeywords (json), clickThroughUrl, previewUrl, impressionsLowerBound, impressionsUpperBound, regions (json), createdAt, updatedAt
  - **analysis_tasks**: id (text primary key), competitorId (foreign key), type, status, parameters (json), startDate, endDate, progress, results, errorMessage, createdAt, updatedAt
  - **ad_insights**: id (text primary key), competitorId (foreign key), metricName, value, previousValue, trend, period, category, createdAt
- Utiliser Drizzle ORM avec des types TypeScript alignés avec `src/lib/dashboard/types.ts`
- Créer des indexes sur competitorId pour les performances

### 4. Créer le système de migration
- Créer `src/lib/db/migrations.ts` qui applique les migrations au démarrage
- Utiliser `drizzle-kit` pour générer les fichiers de migration
- Créer un script `scripts/db-setup.ts` pour initialiser la base de données
- Ajouter la logique d'auto-migration au démarrage de l'application (en développement uniquement)

### 5. Créer les repositories (Data Access Layer)
- Créer `src/lib/db/repositories/competitors.ts`:
  - `getAll()`: Récupérer tous les competitors
  - `getById(id: string)`: Récupérer un competitor par ID
  - `create(data)`: Créer un competitor
  - `update(id, data)`: Mettre à jour un competitor
  - `delete(id)`: Supprimer un competitor
  - `toggleMonitoring(id)`: Basculer le statut de monitoring
- Créer `src/lib/db/repositories/ads.ts`:
  - `getByCompetitorId(competitorId: string)`: Récupérer les ads d'un competitor
  - `getById(id: string)`: Récupérer une ad par ID
  - `create(data)`: Créer une ad
  - `createMany(data[])`: Créer plusieurs ads
  - `update(id, data)`: Mettre à jour une ad
  - `delete(id)`: Supprimer une ad
- Créer `src/lib/db/repositories/analysis-tasks.ts`:
  - `getByCompetitorId(competitorId: string)`: Récupérer les tasks d'un competitor
  - `create(data)`: Créer une task
  - `update(id, data)`: Mettre à jour une task
- Créer `src/lib/db/repositories/ad-insights.ts`:
  - `getByCompetitorId(competitorId: string)`: Récupérer les insights d'un competitor
  - `create(data)`: Créer un insight
- Tous les repositories doivent inclure la gestion des erreurs et le logging

### 6. Créer les routes API pour Competitors
- Créer `src/app/api/competitors/route.ts`:
  - **GET**: Retourner la liste de tous les competitors (utiliser `competitorsRepository.getAll()`)
  - **POST**: Créer un nouveau competitor (valider avec Zod, utiliser `competitorsRepository.create()`)
- Créer `src/app/api/competitors/[id]/route.ts`:
  - **GET**: Retourner un competitor spécifique
  - **PATCH**: Mettre à jour un competitor (valider partiellement avec Zod)
  - **DELETE**: Supprimer un competitor
- Utiliser le système de gestion d'erreurs existant de `src/lib/api-error-handler.ts`
- Ajouter le logging avec `src/lib/logger.ts`
- Valider toutes les entrées avec Zod

### 7. Créer les routes API pour Ads
- Créer `src/app/api/ads/route.ts`:
  - **GET**: Retourner les ads filtrées par competitorId (query param)
  - **POST**: Créer une ou plusieurs ads
- Créer `src/app/api/ads/[id]/route.ts`:
  - **GET**: Retourner une ad spécifique
  - **PATCH**: Mettre à jour une ad
  - **DELETE**: Supprimer une ad
- Utiliser la gestion d'erreurs et le logging existants

### 8. Créer les routes API pour Analysis Tasks et Ad Insights
- Créer `src/app/api/analysis-tasks/route.ts`:
  - **GET**: Retourner les tasks filtrées par competitorId
  - **POST**: Créer une nouvelle task
- Créer `src/app/api/ad-insights/route.ts`:
  - **GET**: Retourner les insights filtrés par competitorId
- Utiliser la gestion d'erreurs et le logging existants

### 9. Modifier la route de scraping Google Ads
- Modifier `src/app/api/scrape-google-ads/route.ts`:
  - Après le scraping réussi, sauvegarder les ads dans la base de données avec `adsRepository.createMany()`
  - Lier les ads au competitorId fourni dans la requête
  - Gérer les doublons (upsert logic) basés sur l'ID de l'ad ou une combinaison unique
  - Retourner les ads sauvegardées avec leurs IDs de base de données

### 10. Modifier le CompetitorContext pour utiliser les APIs
- Modifier `src/contexts/CompetitorContext.tsx`:
  - Remplacer `useState` avec `mockCompetitors` par un appel `fetch` à `/api/competitors` au montage
  - Modifier `createCompetitor` pour appeler `POST /api/competitors`
  - Modifier `updateCompetitor` pour appeler `PATCH /api/competitors/[id]`
  - Modifier `deleteCompetitor` pour appeler `DELETE /api/competitors/[id]`
  - Modifier `toggleMonitoring` pour appeler `PATCH /api/competitors/[id]`
  - Gérer les états de chargement et d'erreur avec les toasts
  - Conserver le système de logging existant

### 11. Modifier les fonctions helper de data.ts
- Modifier `src/lib/dashboard/data.ts`:
  - Supprimer toutes les exports `mockCompetitors`, `mockAds`, `mockAnalysisTasks`, `mockAdInsights`, `mockReports`
  - Transformer `getAdsByCompetitorId` pour appeler `/api/ads?competitorId=${id}`
  - Transformer `getTasksByCompetitorId` pour appeler `/api/analysis-tasks?competitorId=${id}`
  - Transformer `getInsightsByCompetitorId` pour appeler `/api/ad-insights?competitorId=${id}`
  - Garder `getReportsByCompetitorId` tel quel (mock reports non affecté par cette tâche)
  - Ajouter la gestion des erreurs et le caching si nécessaire

### 12. Modifier la page de détail des competitors
- Modifier `src/app/dashboard/competitors/[id]/page.tsx`:
  - Les données des ads, tasks et insights seront automatiquement récupérées via les fonctions helper mises à jour
  - S'assurer que le composant `GoogleAdsScrapeDialog` sauvegarde les ads scrapées dans la base via l'API
  - Rafraîchir les données après un scraping réussi en rechargeant depuis l'API

### 13. Créer un script de seed
- Créer `src/lib/db/seed.ts`:
  - Importer les données mock existantes de l'ancien `data.ts`
  - Créer une fonction qui insère ces données dans la base de données
  - Permettre l'exécution avec `pnpm db:seed`
  - Vérifier l'existence des données avant insertion (éviter les doublons)
- Créer `scripts/db-setup.ts`:
  - Initialiser la base de données
  - Exécuter les migrations
  - Optionnellement exécuter le seed

### 14. Mettre à jour la documentation
- Mettre à jour `README.md`:
  - Ajouter une section "Database Setup" expliquant comment initialiser la base de données
  - Documenter les variables d'environnement requises
  - Ajouter les commandes pour gérer la base de données (`db:generate`, `db:push`, `db:seed`)
  - Expliquer la différence entre développement local (SQLite) et production (Turso)

### 15. Nettoyer le code obsolète
- Supprimer ou commenter les anciennes données mock dans `src/lib/dashboard/data.ts`
- Vérifier qu'aucun fichier n'importe directement les données mock
- Nettoyer les imports inutilisés
- S'assurer que tous les fichiers utilisent maintenant les APIs

### 16. Validation complète
- Exécuter les commandes de validation (voir section "Validation Commands")
- Tester manuellement toutes les fonctionnalités:
  - Créer un competitor
  - Modifier un competitor
  - Supprimer un competitor
  - Scraper des Google Ads et vérifier qu'elles sont sauvegardées
  - Vérifier que les pages de détail affichent les données correctes
  - Tester le toggle monitoring
- Vérifier les logs pour détecter les erreurs
- Vérifier que la base de données contient les données attendues

## Validation Commands
Exécuter chaque commande pour valider que la tâche est complète sans régressions:

- `pnpm db:generate` - Générer les migrations Drizzle
- `pnpm db:push` - Appliquer les migrations à la base de données
- `pnpm db:seed` - Remplir la base de données avec les données initiales
- `pnpm build` - Construire l'application pour détecter les erreurs TypeScript
- `pnpm lint` - Vérifier le code avec ESLint
- `pnpm dev` - Démarrer le serveur de développement et vérifier qu'il démarre sans erreurs
- Tester manuellement dans le navigateur:
  - Ouvrir `/dashboard/competitors` et vérifier que les competitors s'affichent
  - Créer un nouveau competitor via le bouton "Add Competitor"
  - Modifier un competitor existant
  - Supprimer un competitor
  - Ouvrir une page de détail d'un competitor `/dashboard/competitors/[id]`
  - Scraper des Google Ads et vérifier qu'elles apparaissent dans l'interface
  - Vérifier que le toggle monitoring fonctionne

## Notes

### Choix techniques
- **LibSQL**: Utilisé car il est déjà présent dans `package.json` via `@mastra/libsql` et `@libsql/client`
- **Drizzle ORM**: Choisi pour sa simplicité, sa type-safety avec TypeScript, et sa compatibilité avec LibSQL
- **Développement local**: Utilisation de SQLite (`file:./dev.db`) pour simplifier le développement sans dépendances cloud
- **Production**: Support de Turso (LibSQL cloud) via les variables d'environnement

### Migration des données
- Les données mock existantes dans `data.ts` serviront de base pour le script de seed
- Le script de seed sera optionnel et utilisable pour réinitialiser la base de données en développement
- Les données de reports (`mockReports`) restent en mock car elles ne font pas partie du scope de cette tâche

### Gestion des vidéos
- Les vidéos téléchargées continuent d'être stockées dans `public/videos/`
- Le champ `imageUrl` des ads stocke le chemin vers la vidéo locale
- La base de données stocke uniquement les métadonnées (chemin du fichier, URL source)

### Performance
- Créer des indexes sur les foreign keys (competitorId) pour optimiser les requêtes
- Implémenter un système de cache côté client si nécessaire (React Query ou SWR) dans une future itération

### Erreurs et logging
- Utiliser le système de logging existant (`src/lib/logger.ts`)
- Utiliser le système de gestion d'erreurs API existant (`src/lib/api-error-handler.ts`)
- Tous les repositories doivent logger leurs opérations
- Toutes les routes API doivent gérer les erreurs de façon cohérente

### Tests
- Cette tâche se concentre sur l'implémentation
- Les tests automatisés seront ajoutés dans une future itération
- La validation se fera manuellement via l'interface utilisateur

### Sécurité
- Valider toutes les entrées utilisateur avec Zod
- Éviter les injections SQL en utilisant Drizzle ORM avec des requêtes préparées
- Ne jamais exposer les tokens de base de données dans les réponses API
