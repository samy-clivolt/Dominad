import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

const adSchema = z.object({
  id: z.string(),
  competitor_name: z.string(),
  platform: z.enum(['facebook', 'google', 'website']),
  title: z.string().optional(),
  text: z.string().optional(),
  cta: z.string().optional(),
  link_url: z.string().optional(),
  image_url: z.string().optional(),
  video_url: z.string().optional(),
  first_seen: z.string(),
  last_seen: z.string(),
  is_active: z.boolean(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  metadata: z.object({
    format: z.string().optional(),
    display_format: z.string().optional(),
    platforms: z.array(z.string()).optional(),
    duration_days: z.number().optional(),
    page_name: z.string().optional(),
    extra_info: z.string().optional(),
  }).optional(),
});

export const adDeduplication = createTool({
  id: 'ad-deduplication',
  description: `OUTIL DE DÉDUPLICATION DES PUBLICITÉS FACEBOOK
  
  IMPORTANT: Cet outil attend un format TRÈS SPÉCIFIQUE pour chaque publicité.
  
  Pour chaque ad dans l'array "ads", utilise EXACTEMENT cette structure:
  {
    "id": "123456789" // L'adArchiveId de Facebook (chiffres uniquement, PAS de texte long)
    "title": "Titre court" // Le HEADLINE seulement (max 100 caractères), PAS le body text complet
    "text": "Description complète..." // Le body text complet peut aller ici
    "cta": "Shop Now" // Texte du bouton CTA uniquement
    "link_url": "https://..." // URL de destination
    "image_url": "https://..." // URL de l'image principale
  }
  
  ERREURS COMMUNES À ÉVITER:
  - NE PAS mettre le body text dans "title" 
  - NE PAS mettre de texte multi-ligne dans "title"
  - "id" doit être l'adArchiveId numérique, pas autre chose
  - "title" = headline court, "text" = description longue`,
  inputSchema: z.object({
    competitor_name: z.string().describe('Nom exact du concurrent (ex: "LegalPlace")'),
    platform: z.enum(['facebook', 'google', 'website']).describe('TOUJOURS utiliser "facebook" pour les ads Meta/Facebook/Instagram'),
    ads: z.array(z.object({
      id: z.string().describe('adArchiveId de Facebook - UNIQUEMENT les chiffres (ex: "9585061474883176")'),
      title: z.string().optional().describe('HEADLINE COURT uniquement - MAX 100 caractères - PAS le body text'),
      text: z.string().optional().describe('Body text complet de l\'annonce - peut être multi-ligne'),
      cta: z.string().optional().describe('Texte du bouton CTA uniquement (ex: "Shop Now", "Learn More")'),
      link_url: z.string().optional().describe('URL complète de destination'),
      image_url: z.string().optional().describe('URL complète de l\'image principale'),
      video_url: z.string().optional().describe('URL complète de la vidéo si applicable'),
      is_active: z.boolean().optional().describe('true si l\'ad est active, false sinon'),
      start_date: z.string().optional().describe('Date ISO de début (ex: "2024-01-15T00:00:00Z")'),
      end_date: z.string().optional().describe('Date ISO de fin si inactive'),
      metadata: z.object({
        format: z.string().optional().describe('Type: "image", "video", ou "carousel"'),
        display_format: z.string().optional().describe('Format d\'affichage Facebook'),
        platforms: z.array(z.string()).optional().describe('Ex: ["Facebook", "Instagram"]'),
        page_name: z.string().optional().describe('Nom de la page Facebook'),
        extra_info: z.string().optional().describe('Autres infos pertinentes'),
      }).optional(),
    })).describe('Array des ads - ATTENTION au format, voir description détaillée ci-dessus'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    new_ads: z.array(adSchema).describe('Nouvelles ads jamais vues auparavant'),
    existing_ads: z.array(z.string()).describe('IDs des ads déjà analysées'),
    updated_ads: z.array(z.string()).describe('IDs des ads mises à jour (toujours actives)'),
    total_new: z.number().describe('Nombre total de nouvelles ads'),
    total_existing: z.number().describe('Nombre total d\'ads déjà connues'),
    total_active: z.number().describe('Nombre total d\'ads actives'),
    insights: z.object({
      avg_campaign_duration: z.number().optional().describe('Durée moyenne des campagnes en jours'),
      most_used_format: z.string().optional().describe('Format le plus utilisé'),
      new_ads_percentage: z.number().optional().describe('Pourcentage de nouvelles ads'),
    }).optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { competitor_name, platform, ads } = context;
    
    try {
      // Create PostgreSQL client connection
      const { Client } = await import('pg');
      const pgClient = new Client({
        connectionString: process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL,
      });
      
      await pgClient.connect();

      try {
        // Return early if no ads to process
        if (!ads || ads.length === 0) {
          return {
            success: true,
            new_ads: [],
            existing_ads: [],
            updated_ads: [],
            total_new: 0,
            total_existing: 0,
            total_active: 0,
          };
        }

        const now = new Date().toISOString();
        const adIds = ads.map(ad => `${competitor_name}_${platform}_${ad.id}`);
        
        // Batch check for existing ads
        const placeholders = adIds.map((_, idx) => `$${idx + 1}`).join(',');
        const existingQuery = await pgClient.query(
          `SELECT id, first_seen FROM seen_ads WHERE id IN (${placeholders})`, 
          adIds
        );
        
        const existingMap = new Map(existingQuery.rows.map((row: any) => [row.id, row.first_seen]));
      const newAds: typeof adSchema._type[] = [];
      const existingAdIds: string[] = [];
      const updatedAdIds: string[] = [];
      const toInsert: any[] = [];
      const toUpdate: string[] = [];
      
      // Calculate insights
      let totalDuration = 0;
      let activeCount = 0;
      const formats = new Map<string, number>();

      // Categorize ads
      for (const ad of ads) {
        const adId = `${competitor_name}_${platform}_${ad.id}`;
        const isActive = ad.is_active !== false;
        
        if (isActive) activeCount++;
        
        // Track formats
        const format = ad.metadata?.format || 'unknown';
        formats.set(format, (formats.get(format) || 0) + 1);
        
        // Calculate duration if dates available
        if (ad.start_date) {
          const startDate = new Date(ad.start_date);
          const endDate = ad.end_date ? new Date(ad.end_date) : new Date();
          const durationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          totalDuration += durationDays;
        }
        
        if (existingMap.has(adId)) {
          existingAdIds.push(ad.id);
          if (isActive) {
            updatedAdIds.push(ad.id);
            toUpdate.push(adId);
          }
        } else {
          const newAd = {
            id: ad.id,
            competitor_name,
            platform,
            title: ad.title,
            text: ad.text,
            cta: ad.cta,
            link_url: ad.link_url,
            image_url: ad.image_url,
            video_url: ad.video_url,
            is_active: isActive,
            start_date: ad.start_date,
            end_date: ad.end_date,
            first_seen: now,
            last_seen: now,
            metadata: {
              ...ad.metadata,
              duration_days: ad.start_date ? 
                Math.ceil((new Date().getTime() - new Date(ad.start_date).getTime()) / (1000 * 60 * 60 * 24)) : 
                undefined,
            },
          };
          
          newAds.push(newAd);
          toInsert.push({
            adId,
            ...newAd,
          });
        }
      }

      // Find most used format
      let mostUsedFormat = 'unknown';
      let maxCount = 0;
      formats.forEach((count, format) => {
        if (count > maxCount) {
          maxCount = count;
          mostUsedFormat = format;
        }
      });

      // Use transaction for batch operations
      await pgClient.query('BEGIN');
      
      try {
        // Update existing ads
        if (toUpdate.length > 0) {
          const updatePlaceholders = toUpdate.map((_, idx) => `$${idx + 2}`).join(',');
          await pgClient.query(
            `UPDATE seen_ads SET last_seen = $1, is_active = true WHERE id IN (${updatePlaceholders})`,
            [now, ...toUpdate]
          );
        }

        // Insert new ads
        if (toInsert.length > 0) {
          const values = toInsert.map(ad => [
            ad.adId,
            ad.competitor_name,
            ad.platform,
            ad.title || null,
            ad.text || null,
            ad.cta || null,
            ad.link_url || null,
            ad.image_url || null,
            ad.video_url || null,
            ad.is_active,
            ad.start_date || null,
            ad.end_date || null,
            ad.first_seen,
            ad.last_seen,
            JSON.stringify(ad.metadata || {})
          ]);
          
          // Build parameterized insert query
          let paramCount = 1;
          const insertRows = values.map(row => {
            const placeholders = row.map(() => `$${paramCount++}`).join(',');
            return `(${placeholders})`;
          }).join(',');
          
          await pgClient.query(
            `INSERT INTO seen_ads (
              id, competitor_name, platform, title, text, cta, 
              link_url, image_url, video_url, is_active, start_date, end_date,
              first_seen, last_seen, metadata
            ) VALUES ${insertRows}`,
            values.flat()
          );
        }
        
        await pgClient.query('COMMIT');
      } catch (error) {
        await pgClient.query('ROLLBACK');
        throw error;
      }

        return {
          success: true,
          new_ads: newAds,
          existing_ads: existingAdIds,
          updated_ads: updatedAdIds,
          total_new: newAds.length,
          total_existing: existingAdIds.length,
          total_active: activeCount,
          insights: {
            avg_campaign_duration: ads.length > 0 ? Math.round(totalDuration / ads.length) : 0,
            most_used_format: mostUsedFormat,
            new_ads_percentage: ads.length > 0 ? Math.round((newAds.length / ads.length) * 100) : 0,
          },
        };
      } finally {
        // Always close the connection
        await pgClient.end();
      }
    } catch (error) {
      console.error('Ad deduplication error:', error);
      return {
        success: false,
        new_ads: [],
        existing_ads: [],
        updated_ads: [],
        total_new: 0,
        total_existing: 0,
        total_active: 0,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});