# Chore: Implement YouTube Video Ads Only Scraping

## Chore Description
Modifier le scraper Google Ads pour ne récupérer QUE les publicités vidéo YouTube. Actuellement, le scraper récupère tous les types d'annonces (TEXT, IMAGE, VIDEO) de toutes les plateformes (Google Search, YouTube, Google Display). Cette modification permettra de filtrer exclusivement les annonces vidéo diffusées sur YouTube en passant les paramètres `platform=YOUTUBE` et `format=VIDEO` dans l'URL de scraping Google Ads Transparency.

URL cible: `https://adstransparency.google.com/?region=anywhere&domain=lusha.com&platform=YOUTUBE&format=VIDEO`

Cette modification impacte:
1. La construction de l'URL dans l'API route (`buildApifyInput`)
2. Le filtrage des résultats après scraping pour garantir que seules les vidéos YouTube sont retournées
3. La suppression de la logique de transformation pour les annonces TEXT et IMAGE
4. La mise à jour de la documentation et des commentaires

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

- **`src/app/api/scrape-google-ads/route.ts`** (lines 42-70)
  - Fonction `buildApifyInput()` qui construit l'URL pour Apify
  - Actuellement construit l'URL: `https://adstransparency.google.com/advertiser/${googleAdvertiserId}?authuser=0&region=${region}`
  - Doit ajouter les paramètres `&platform=YOUTUBE&format=VIDEO` à l'URL
  - Ligne 46: Construction de l'URL de base
  - Ligne 48-57: Ajout des paramètres région et dates
  - **Modification requise**: Ajouter les paramètres platform et format après la région

- **`src/app/api/scrape-google-ads/route.ts`** (lines 139-147)
  - Transformation des données Apify en format Ad
  - Actuellement transforme tous les types d'annonces sans filtrage
  - **Modification requise**: Ajouter un filtrage post-transformation pour ne garder que les annonces VIDEO avec platform YouTube

- **`src/lib/dashboard/apify-transformer.ts`** (lines 69-76)
  - Fonction `formatToAdType()` qui mappe les types d'annonces Apify
  - Actuellement mappe TEXT, IMAGE, VIDEO
  - **Modification optionnelle**: Ajouter une validation pour rejeter les formats non-VIDEO

- **`src/lib/dashboard/apify-transformer.ts`** (lines 159-217)
  - Fonction `transformApifyCreativeToAds()` qui transforme les creatives Apify
  - Ligne 163: Extraction de la plateforme principale via `extractPrimaryPlatform()`
  - Ligne 166: Conversion du format via `formatToAdType()`
  - **Modification requise**: Ajouter une validation pour rejeter les creatives non-VIDEO ou dont la plateforme n'est pas YouTube

- **`src/components/dashboard/competitor-detail/GoogleAdsScrapeDialog.tsx`** (lines 1-273)
  - Dialog de configuration du scraping
  - Actuellement permet de configurer dates, région, et resultsLimit
  - **Modification optionnelle**: Ajouter un indicateur visuel mentionnant que seules les vidéos YouTube seront scrappées

### Documentation Files to Update

- **`README.md`** (lines 73-96)
  - Section "Using Dominad" qui décrit les fonctionnalités
  - **Modification requise**: Mettre à jour la description du scraping pour mentionner que seules les vidéos YouTube sont récupérées

- **`specs/apify-google-ads-scraper-integration.md`** (lines 1-414)
  - Documentation complète de l'intégration Apify
  - **Modification requise**: Ajouter une note sur la limitation aux vidéos YouTube uniquement

### New Files
Aucun nouveau fichier requis pour cette modification.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Modifier la construction de l'URL dans buildApifyInput()

- Ouvrir `src/app/api/scrape-google-ads/route.ts`
- Localiser la fonction `buildApifyInput()` (ligne 42)
- Modifier la construction de l'URL à la ligne 46 pour utiliser le format avec domain au lieu d'advertiser:
  ```typescript
  // Ancien format (advertiser):
  let url = `https://adstransparency.google.com/advertiser/${googleAdvertiserId}?authuser=0`;

  // Nouveau format (domain-based avec platform et format):
  // Note: Le googleAdvertiserId sera toujours utilisé mais via le format advertiser
  let url = `https://adstransparency.google.com/advertiser/${googleAdvertiserId}?authuser=0`;
  ```
- Ajouter les paramètres `platform=YOUTUBE` et `format=VIDEO` AVANT les paramètres de région (ligne 48-50):
  ```typescript
  // Ajouter immédiatement après la construction de l'URL de base
  url += '&platform=YOUTUBE&format=VIDEO';

  if (region) {
    url += `&region=${region}`;
  }
  ```
- Vérifier l'ordre des paramètres dans l'URL finale: `advertiser/ID?authuser=0&platform=YOUTUBE&format=VIDEO&region=FR&preset-date=Last+30+days`
- Ajouter un commentaire JSDoc expliquant que seules les vidéos YouTube sont récupérées

### Step 2: Ajouter un filtrage post-transformation dans l'API route

- Dans `src/app/api/scrape-google-ads/route.ts`, après la transformation (ligne 139-147)
- Ajouter un filtrage pour ne garder que les annonces vidéo YouTube:
  ```typescript
  // Transform Apify data to Ad format
  const allAds = transformApifyResponseToAds(
    items as unknown as ApifyCreative[],
    validatedData.googleAdvertiserId
  );

  // Filter to keep ONLY YouTube video ads
  const ads = allAds.filter(
    (ad) => ad.adType === 'video' && ad.platform === 'YouTube'
  );

  logger.info('Filtered YouTube video ads', {
    totalAds: allAds.length,
    youtubeVideoAds: ads.length,
    filtered: allAds.length - ads.length,
  });
  ```
- Mettre à jour le log ligne 144 pour refléter le comptage filtré

### Step 3: Ajouter une validation dans transformApifyCreativeToAds()

- Ouvrir `src/lib/dashboard/apify-transformer.ts`
- Localiser la fonction `transformApifyCreativeToAds()` (ligne 159)
- Ajouter une validation au début de la fonction (après ligne 166):
  ```typescript
  export function transformApifyCreativeToAds(
    creative: ApifyCreative,
    competitorId: string
  ): Ad[] {
    // Only process VIDEO format ads
    if (creative.format !== 'VIDEO') {
      console.warn(`Skipping non-video creative: ${creative.creativeId}`, {
        format: creative.format,
        creativeId: creative.creativeId,
      });
      return []; // Return empty array for non-video creatives
    }

    const platform = extractPrimaryPlatform(creative.regionStats);

    // Only process YouTube platform ads
    if (platform !== 'YouTube') {
      console.warn(`Skipping non-YouTube creative: ${creative.creativeId}`, {
        platform,
        creativeId: creative.creativeId,
      });
      return []; // Return empty array for non-YouTube creatives
    }

    const firstSeenDate = findEarliestDate(creative.regionStats);
    const lastSeenDate = findLatestDate(creative.regionStats);
    const adType = formatToAdType(creative.format);

    // ... reste du code
  }
  ```
- Ajouter un commentaire JSDoc au début de la fonction mentionnant la limitation aux vidéos YouTube

### Step 4: Mettre à jour le dialog de scraping pour informer l'utilisateur

- Ouvrir `src/components/dashboard/competitor-detail/GoogleAdsScrapeDialog.tsx`
- Modifier la description du dialog (ligne 159-162):
  ```tsx
  <DialogDescription>
    Configure scraping parameters for {competitor?.name}. This will fetch
    <strong> YouTube video ads only</strong> from Google&apos;s Ad Transparency Center.
  </DialogDescription>
  ```
- Ajouter une note informative avant les champs de formulaire (après ligne 165):
  ```tsx
  <div className="rounded-md bg-blue-50 p-3 text-sm text-blue-800 border border-blue-200">
    <p className="font-semibold">ℹ️ YouTube Video Ads Only</p>
    <p className="text-xs mt-1">
      Only video advertisements displayed on YouTube will be scraped.
      Text ads and display ads from Google Search are excluded.
    </p>
  </div>
  ```

### Step 5: Mettre à jour la documentation

- Ouvrir `README.md`
- Localiser la section "Competitor Tracking" (ligne 77-81)
- Modifier la description du scraping:
  ```markdown
  ### **Competitor Tracking** (`/dashboard/competitors`)
  - View all tracked competitors with Google Advertiser IDs
  - Sort and filter competitor data
  - Scrape YouTube video ads with the "Scrape Google Ads" button (video ads only)
  - Add, edit, or remove competitors from your watchlist
  ```
- Ajouter une note dans la section "🛠️ Troubleshooting" (après ligne 272):
  ```markdown
  ### Google Ads Scraping Limitations
  The scraper is configured to fetch **YouTube video ads only**:
  - Only advertisements with `format=VIDEO` are retrieved
  - Only advertisements displayed on the YouTube platform are included
  - Text ads and display ads from Google Search are excluded
  - This limitation is set via URL parameters: `platform=YOUTUBE&format=VIDEO`
  ```

- Ouvrir `specs/apify-google-ads-scraper-integration.md`
- Ajouter une section "YouTube Video Ads Only" après la ligne 12:
  ```markdown
  **Important**: This integration is configured to scrape **YouTube video ads only**.
  The scraper filters results to include only advertisements with:
  - Format: VIDEO
  - Platform: YouTube

  Text ads and display ads from Google Search are excluded from the results.
  ```

### Step 6: Mettre à jour les types TypeScript si nécessaire

- Ouvrir `src/lib/dashboard/types.ts`
- Vérifier que le type `AdPlatform` inclut bien 'YouTube' (ligne 88)
- Vérifier que le type `Ad` a bien un champ `adType: string` (ligne 116)
- Aucune modification nécessaire si les types sont déjà corrects

### Step 7: Tester la modification localement

- Démarrer le serveur de développement: `pnpm dev`
- Naviguer vers une page de détail de concurrent
- Cliquer sur "Scrape Google Ads"
- Configurer les paramètres de scraping (région, dates, limit)
- Vérifier dans les logs que l'URL générée contient `&platform=YOUTUBE&format=VIDEO`
- Soumettre le formulaire et attendre les résultats
- Vérifier que SEULES les annonces vidéo YouTube sont retournées
- Vérifier les logs de la console pour les messages de filtrage
- Vérifier les logs côté serveur pour les statistiques de filtrage

### Step 8: Tester les cas limites

- Tester avec un advertiser qui n'a PAS de vidéos YouTube (devrait retourner 0 résultats)
- Tester avec un advertiser qui a à la fois des TEXT et VIDEO ads (seules les VIDEO doivent être retournées)
- Tester avec un advertiser qui a des vidéos sur Google Search ET YouTube (seules YouTube doivent être retournées)
- Vérifier que les erreurs sont bien gérées si aucun résultat n'est trouvé
- Vérifier que les messages de log sont clairs et informatifs

### Step 9: Vérifier le téléchargement des vidéos YouTube

- Vérifier que la logique de téléchargement vidéo (ligne 150-187 de route.ts) fonctionne toujours correctement
- S'assurer que yt-dlp est installé: `yt-dlp --version`
- Vérifier que les vidéos sont téléchargées dans `public/videos/`
- Vérifier que le champ `imageUrl` de l'Ad contient le chemin local après téléchargement
- Vérifier que les vidéos s'affichent correctement dans l'interface

### Step 10: Exécuter les commandes de validation

- Exécuter toutes les commandes de validation listées dans la section "Validation Commands"
- Corriger toutes les erreurs détectées

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run lint` - Vérifier qu'il n'y a pas d'erreurs de linting dans les fichiers modifiés
- `pnpm run build` - Compiler le projet Next.js pour vérifier qu'il n'y a pas d'erreurs TypeScript
- `pnpm run dev` - Démarrer le serveur de développement et tester manuellement le scraping YouTube
- Vérifier manuellement que l'URL générée contient `&platform=YOUTUBE&format=VIDEO` via les logs
- Vérifier manuellement que seules les vidéos YouTube sont retournées dans l'interface
- Vérifier que les logs affichent correctement les statistiques de filtrage (total vs filtered)

## Notes

### Pourquoi ce changement ?
Le client souhaite se concentrer uniquement sur l'analyse des publicités vidéo YouTube, qui sont plus riches en contenu et permettent une analyse plus approfondie (script vidéo, éléments visuels, durée, etc.). Les annonces texte de Google Search sont exclues car elles sont moins pertinentes pour l'analyse concurrentielle visée.

### Format de l'URL Google Ads Transparency
Google Ads Transparency Center accepte deux formats d'URL:

1. **Format Advertiser** (actuellement utilisé):
   ```
   https://adstransparency.google.com/advertiser/{advertiserId}?authuser=0&region=FR
   ```

2. **Format Domain** (avec filtres platform/format):
   ```
   https://adstransparency.google.com/?region=anywhere&domain=lusha.com&platform=YOUTUBE&format=VIDEO
   ```

Pour cette modification, nous continuerons à utiliser le **format Advertiser** mais ajouterons les paramètres `platform` et `format` qui sont supportés par les deux formats:
```
https://adstransparency.google.com/advertiser/{advertiserId}?authuser=0&platform=YOUTUBE&format=VIDEO&region=FR
```

### Ordre des paramètres dans l'URL
L'ordre des paramètres peut affecter le comportement du scraper Apify. L'ordre recommandé est:
1. `authuser=0` (authentification)
2. `platform=YOUTUBE` (filtre de plateforme)
3. `format=VIDEO` (filtre de format)
4. `region=FR` (filtre géographique)
5. `start-date` et `end-date` OU `preset-date` (filtre temporel)

### Valeurs possibles pour les paramètres
- **platform**: `YOUTUBE`, `SEARCH`, `DISPLAY`, `GMAIL`, `SHOPPING`
- **format**: `VIDEO`, `TEXT`, `IMAGE`, `HTML5`, `SHOPPING`, `APP`
- **region**: ISO 3166-1 alpha-2 codes (FR, BE, US, etc.) ou `anywhere`

### Impact sur les données existantes
Cette modification n'affecte PAS les données déjà scrappées et stockées dans la base de données. Elle affecte uniquement les NOUVEAUX scraping effectués après le déploiement.

Si vous souhaitez filtrer les données existantes, vous devrez:
1. Ajouter une migration de base de données pour marquer les anciennes données
2. Ajouter un filtre dans l'interface pour afficher/masquer les annonces non-vidéo

### Performance et coûts Apify
En limitant le scraping aux vidéos YouTube uniquement, nous réduisons:
- Le volume de données scrappées (moins d'annonces TEXT et IMAGE)
- Le temps de scraping (moins de pages à parcourir)
- Les coûts Apify (moins de compute units utilisées)
- Le temps de téléchargement des vidéos (moins de vidéos à télécharger)

### Gestion des erreurs
Si aucune vidéo YouTube n'est trouvée pour un advertiser, l'API retournera:
```json
{
  "success": true,
  "ads": [],
  "totalCount": 0
}
```

Ceci n'est PAS considéré comme une erreur. L'interface doit afficher un message informatif indiquant qu'aucune vidéo YouTube n'a été trouvée pour cet advertiser.

### Tests de validation recommandés
Tester avec ces advertisers connus:
1. **LEGALPLACE** (AR07273534039263281153) - A des vidéos YouTube (voir output.json ligne 1591-1629)
2. Un advertiser sans vidéos YouTube (pour tester le cas 0 résultats)
3. Un advertiser avec mix TEXT/VIDEO (pour vérifier le filtrage)

### Alternatives considérées
1. **Filtrage côté Apify**: Modifier les paramètres d'entrée de l'actor Apify
   - ✅ Avantage: Moins de données à transférer
   - ❌ Inconvénient: Dépend de l'implémentation de l'actor Apify

2. **Filtrage côté transformer**: Filtrer dans `transformApifyCreativeToAds()`
   - ✅ Avantage: Logique centralisée
   - ✅ Implémenté dans cette solution

3. **Filtrage côté API**: Filtrer après transformation
   - ✅ Avantage: Double couche de sécurité
   - ✅ Implémenté dans cette solution

Nous avons choisi une **approche hybride** avec filtrage à la fois dans l'URL, dans le transformer, et dans l'API route pour maximiser la fiabilité.

### Monitoring et logs
Les logs suivants seront ajoutés:
- Log de l'URL générée avec les paramètres platform/format
- Log du nombre de creatives reçues d'Apify
- Log du nombre de creatives filtrées (rejetées)
- Log du nombre final de vidéos YouTube retournées
- Warning pour chaque creative non-VIDEO ou non-YouTube rejetée

Exemple de log attendu:
```
INFO: Starting Apify actor { googleAdvertiserId: "AR...", region: "FR", resultsLimit: 10 }
INFO: Actor run completed { status: "SUCCEEDED", runId: "...", datasetId: "..." }
INFO: Retrieved items from Apify { itemCount: 15, datasetId: "..." }
WARN: Skipping non-video creative { format: "TEXT", creativeId: "CR..." }
WARN: Skipping non-YouTube creative { platform: "Google Search", creativeId: "CR..." }
INFO: Transformed ads from creatives { adsCount: 8, creativesCount: 15 }
INFO: Filtered YouTube video ads { totalAds: 8, youtubeVideoAds: 3, filtered: 5 }
INFO: Saving ads to database { count: 3, competitorId: "..." }
```

### Rollback plan
Si cette modification cause des problèmes:
1. Supprimer les paramètres `&platform=YOUTUBE&format=VIDEO` de l'URL (ligne 48 de route.ts)
2. Supprimer les validations dans `transformApifyCreativeToAds()` (retourner au comportement original)
3. Supprimer le filtrage post-transformation dans l'API route
4. Redéployer le code

La base de données n'est pas affectée et aucune migration n'est nécessaire pour le rollback.
