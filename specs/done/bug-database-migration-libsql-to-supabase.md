# Bug: Database Migration from LibSQL to Supabase Fails During Data Transfer

## Bug Description
Lors de la migration de LibSQL vers Supabase, le script `db-seed.ts` échoue lors de l'insertion des données `ad_insights` dans PostgreSQL. L'erreur se produit dans la méthode `createMany` du repository `ad-insights.ts` à la ligne 71.

**Erreur observée:**
```
Predictive analytics messaging,50,30,up,Q4-2024,messaging
    at PostgresJsPreparedQuery.queryWithCache (/Users/samy/Documents/GitHub/dominad/node_modules/.pnpm/drizzle-orm@0.44.6_@opentelemetry+api@1.9.0_@types+pg@8.15.5_@upstash+redis@1.35.5_pg@8.16.3_postgres@3.4.7/node_modules/src/pg-core/session.ts:73:11)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
    at async <anonymous> (/Users/samy/Documents/GitHub/dominad/node_modules/.pnpm/drizzle-orm@0.44.6_@opentelemetry+api@1.9.0_@types+pg@8.15.5_@upstash+redis@1.35.5_pg@8.16.3_postgres@3.4.7/node_modules/src/postgres-js/session.ts:58:17)
    at async Object.createMany (/Users/samy/Documents/GitHub/dominad/src/lib/db/repositories/ad-insights.ts:71:20)
    at async seed (/Users/samy/Documents/GitHub/dominad/scripts/db-seed.ts:118:5)
```

**Comportement attendu:** Le script devrait transférer toutes les données de `dev.db` (SQLite) vers Supabase (PostgreSQL) sans erreurs.

**Comportement actuel:** Le script échoue lors de l'insertion des données `ad_insights`, probablement dû à une incompatibilité de types entre SQLite et PostgreSQL.

## Problem Statement
Le script `db-seed.ts` actuel utilise les **mock data** pour seeder la base de données, mais le vrai besoin est de **migrer les données existantes** du fichier `dev.db` (SQLite/LibSQL) vers Supabase (PostgreSQL). De plus, il y a probablement un problème de type de données lors de l'insertion dans PostgreSQL.

## Solution Statement
1. Créer un nouveau script de migration `db-migrate-to-supabase.ts` qui:
   - Se connecte à la base de données SQLite locale (`dev.db`)
   - Lit toutes les données existantes de toutes les tables
   - Se connecte à Supabase (PostgreSQL)
   - Insère les données dans Supabase en gérant correctement les types de données
   - Gère les conversions de types entre SQLite et PostgreSQL (notamment pour les champs JSON et les types numériques)

2. Corriger le problème de type dans le schema ou la migration pour s'assurer que les types PostgreSQL correspondent aux données SQLite.

## Steps to Reproduce
1. Avoir des données existantes dans `dev.db` (SQLite)
2. Configurer `DATABASE_URL` pour pointer vers Supabase (PostgreSQL)
3. Exécuter `pnpm db:seed`
4. Observer l'erreur lors de l'insertion des `ad_insights`

## Root Cause Analysis

### Causes possibles:

1. **Mauvais script utilisé**: Le script `db-seed.ts` utilise les mock data au lieu de lire les données de `dev.db`

2. **Incompatibilité de types de données**:
   - Dans le schema PostgreSQL (`schema.ts`), la colonne `value` dans `adInsights` est définie comme `integer("value").notNull()`
   - Les mock data contiennent des valeurs décimales (ex: `value: 4.2`, `value: 0.3`)
   - PostgreSQL `integer` n'accepte pas les décimales, contrairement à SQLite qui est plus permissif avec les types

3. **Connexion à la mauvaise base de données**: Le script pourrait ne pas se connecter correctement à SQLite pour lire les données existantes

### Confirmation du problème:
En regardant `src/lib/dashboard/data.ts`, ligne 976:
```typescript
{
  id: 'insight-1',
  competitorId: '1',
  metricName: 'Ads per week',
  value: 4.2,  // ❌ Décimale incompatible avec INTEGER
  previousValue: 2.8,  // ❌ Décimale incompatible avec INTEGER
  trend: 'up',
  period: 'last-30-days',
  category: 'frequency',
}
```

Le schema PostgreSQL définit:
```typescript
value: integer("value").notNull(),  // ❌ INTEGER n'accepte pas 4.2
previousValue: integer("previous_value").notNull(),  // ❌ INTEGER n'accepte pas 2.8
```

## Relevant Files

### Fichiers à modifier:

- **`src/lib/db/schema.ts`** (ligne 217-218)
  - Définit les colonnes `value` et `previousValue` comme `integer` alors qu'elles devraient supporter les décimales
  - Besoin de changer le type de `integer` à `real` ou `numeric` pour supporter les décimales

- **`scripts/db-seed.ts`** (toutes les lignes)
  - Utilise actuellement les mock data au lieu de lire `dev.db`
  - Besoin de créer un nouveau script de migration ou de modifier celui-ci

### Fichiers à créer:

- **`scripts/db-migrate-to-supabase.ts`** (nouveau fichier)
  - Script dédié pour migrer les données de SQLite vers PostgreSQL
  - Gère la connexion aux deux bases de données
  - Lit les données de `dev.db` et les insère dans Supabase

### Fichiers à consulter:

- **`src/lib/db/client.ts`**
  - Configuration actuelle du client PostgreSQL
  - Pour comprendre comment se connecter à Supabase

- **`src/lib/db/repositories/ad-insights.ts`**
  - Repository où l'erreur se produit (ligne 71)
  - Pour comprendre comment les données sont insérées

- **`drizzle.config.ts`**
  - Configuration Drizzle pour la migration

## Step by Step Tasks

### 1. Corriger le schema PostgreSQL pour supporter les décimales
- Modifier `src/lib/db/schema.ts` ligne 217-218
- Changer `integer("value")` en `real("value")` ou `numeric("value")`
- Changer `integer("previous_value")` en `real("previous_value")` ou `numeric("previous_value")`
- Générer une nouvelle migration avec `pnpm db:generate`
- Appliquer la migration avec `pnpm db:push`

### 2. Créer un script de migration de données
- Créer `scripts/db-migrate-to-supabase.ts`
- Configurer deux connexions: une pour SQLite (`dev.db`) et une pour PostgreSQL (Supabase)
- Implémenter la logique de lecture des données de SQLite
- Implémenter la logique d'insertion dans PostgreSQL avec gestion des erreurs
- Ajouter des logs détaillés pour suivre la progression
- Gérer les conversions de types si nécessaire

### 3. Créer un script npm pour la migration
- Ajouter une entrée dans `package.json` pour `db:migrate-to-supabase`
- Documenter la commande dans le README

### 4. Tester la migration
- Vérifier que `dev.db` contient des données
- Exécuter le script de migration
- Vérifier que toutes les données sont présentes dans Supabase
- Vérifier l'intégrité des données (counts, foreign keys, etc.)

### 5. Validation finale
- Exécuter tous les tests si disponibles
- Vérifier que l'application fonctionne avec Supabase
- Documenter la procédure de migration dans le README

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm db:generate` - Générer la nouvelle migration avec les types corrigés
- `pnpm db:push` - Appliquer la migration au schema Supabase
- `pnpm db:migrate-to-supabase` - Exécuter la migration des données de dev.db vers Supabase
- `pnpm tsc --noEmit` - Vérifier qu'il n'y a pas d'erreurs TypeScript
- `pnpm dev` - Démarrer l'application et vérifier qu'elle fonctionne avec Supabase

## Notes

### Types de données SQLite vs PostgreSQL

**SQLite** est très permissif avec les types:
- INTEGER peut stocker des décimales
- Les types sont plus des suggestions qu'des contraintes strictes

**PostgreSQL** est strict avec les types:
- INTEGER n'accepte que des entiers (-2147483648 à 2147483647)
- REAL accepte des décimales (précision simple)
- NUMERIC/DECIMAL accepte des décimales (précision configurable)

### Recommandation pour `value` et `previousValue`:
- Utiliser `real` si la précision simple est suffisante (6 décimales)
- Utiliser `numeric(10, 2)` si on veut une précision fixe (ex: 10 chiffres, 2 décimales)
- Utiliser `doublePrecision` si on a besoin de haute précision

Pour les métriques d'ads (ex: 4.2, 0.3, 52000), `real` devrait suffire.

### Structure du script de migration:
```typescript
// Pseudo-code
1. Se connecter à SQLite (dev.db)
2. Se connecter à PostgreSQL (Supabase)
3. Pour chaque table:
   - Lire toutes les données de SQLite
   - Transformer les données si nécessaire
   - Insérer dans PostgreSQL en batch
   - Logger la progression
4. Vérifier l'intégrité des données
5. Afficher un résumé
```

### Ordre d'insertion important:
Respecter l'ordre des foreign keys:
1. `competitors` (pas de dépendances)
2. `ads` / `ad_creatives` (dépend de `competitors`)
3. `ad_variations` (dépend de `ad_creatives`)
4. `ad_region_stats` (dépend de `ad_creatives`)
5. `analysis_tasks` (dépend de `competitors`)
6. `ad_insights` (dépend de `competitors`)
7. `reports` (dépend de `competitors`)
8. `report_ads` (dépend de `reports` et `ad_creatives`)
