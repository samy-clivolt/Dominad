import { createWorkflow, createStep, mapVariable } from '@mastra/core/workflows';
import { z } from 'zod';
import { googleAdsScraper } from '../tools/google-ads-scraper';
import { notionAnalysisCreator } from '../tools/notion-analysis-creator';
import { googleAnalysisAgent } from '../agents/google-analysis-agent';

// Step 1: Extract competitor info from Notion webhook payload
const extractCompetitorInfoStep = createStep({
  id: 'extract-competitor-info',
  description: 'Extract competitor information from Notion webhook payload',
  inputSchema: z.object({
    notionWebhookPayload: z.any().describe('The complete webhook payload from Notion')
  }),
  outputSchema: z.object({
    competitorPageId: z.string(),
    competitorName: z.string(),
    googleAdvertiserId: z.string().optional(),
    analysesDatabaseId: z.string(),
    website: z.string().optional()
  }),
  execute: async ({ inputData }) => {
    const { notionWebhookPayload } = inputData;
    const data = notionWebhookPayload.data;
    
    const competitorPageId = data.id;
    const competitorName = data.properties.Nom?.title?.[0]?.plain_text || 'Unknown';
    const googleAdvertiserId = data.properties['Google Ad ID']?.rich_text?.[0]?.plain_text;
    const analysesDatabaseId = data.properties.analysesDatabaseId?.rich_text?.[0]?.plain_text || '';
    const website = data.properties.Domaine?.url;
    
    console.log('Extracted competitor info:', {
      competitorPageId,
      competitorName,
      googleAdvertiserId,
      analysesDatabaseId,
      website
    });
    
    return {
      competitorPageId,
      competitorName,
      googleAdvertiserId,
      analysesDatabaseId,
      website
    };
  }
});


// Use tools directly as steps
const scrapeGoogleAdsStep = createStep(googleAdsScraper);
const createNotionPageStep = createStep(notionAnalysisCreator);

// Step 4: Run Google analysis agent - it handles everything autonomously
const runGoogleAnalysisStep = createStep({
  id: 'google-analysis-agent-step',
  description: 'Run Google analysis agent with scraped data',
  inputSchema: z.object({
    competitorInfo: z.object({
      competitorPageId: z.string(),
      competitorName: z.string(),
      googleAdvertiserId: z.string().optional(),
      analysesDatabaseId: z.string(),
      website: z.string().optional()
    }),
    scraperResult: z.object({
      success: z.boolean(),
      ads: z.array(z.any()),
      totalCount: z.number(),
      advertiserName: z.string().optional(),
      error: z.string().optional()
    }),
    notionPageId: z.string()
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string()
  }),
  execute: async ({ inputData }) => {
    const { competitorInfo, scraperResult, notionPageId } = inputData;
    const ads = scraperResult.ads || [];
    
    // L'agent s'occupe de tout en autonomie
    const prompt = `
Voici les informations pour l'analyse Google Ads:

**Concurrent:** ${competitorInfo.competitorName}
**Google Advertiser ID:** ${competitorInfo.googleAdvertiserId || 'Non disponible'}
**Site web:** ${competitorInfo.website || 'Non disponible'}
**Page Notion créée:** ${notionPageId}
**Nombre d'annonces scrappées:** ${ads.length}

**Données des annonces:**
${JSON.stringify(ads, null, 2)}

Tu dois maintenant:
1. Analyser ces données en profondeur
2. Effectuer la déduplication des annonces
3. Générer un rapport complet avec insights et recommandations
4. Mettre à jour la page Notion ${notionPageId} avec ton analyse
5. Gérer toute autre action nécessaire de manière autonome

Tu as accès à tous les outils nécessaires. Procède de manière autonome.`;
    
    console.log('Lancement de l\'agent Google Analysis en mode autonome');
    
    const result = await googleAnalysisAgent.generate([
      { role: 'user', content: prompt }
    ], {
      memory: {
        thread: `google-${competitorInfo.competitorName}-${Date.now()}`,
        resource: competitorInfo.competitorName,
      }
    });
    
    console.log('Agent terminé:', result.text?.substring(0, 200));
    
    return {
      success: true,
      message: result.text || 'Analyse terminée'
    };
  }
});

// Main workflow simplifié - 4 étapes seulement
export const googleAnalysisWorkflow = createWorkflow({
  id: 'google-analysis-workflow',
  description: 'Simplified Google Ads analysis workflow',
  inputSchema: z.object({
    notionWebhookPayload: z.any().describe('Notion webhook payload')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    analysisPageId: z.string(),
    message: z.string()
  })
})
  // 1. Extraire les informations
  .then(extractCompetitorInfoStep)
  
  // 2. Créer la page Notion
  .map({
    competitorPageId: mapVariable({
      step: extractCompetitorInfoStep,
      path: 'competitorPageId'
    }),
    analysesDatabaseId: mapVariable({
      step: extractCompetitorInfoStep,
      path: 'analysesDatabaseId'
    }),
    platform: { value: 'Google' as const, schema: z.literal('Google') },
    competitorName: mapVariable({
      step: extractCompetitorInfoStep,
      path: 'competitorName'
    })
  })
  .then(createNotionPageStep)
  
  // 3. Scraper Google Ads
  .map({
    advertiserId: mapVariable({
      step: extractCompetitorInfoStep,
      path: 'googleAdvertiserId'
    }),
    adPlatform: { value: '3' as const, schema: z.literal('3') },
    maxPages: { value: 1, schema: z.number() }
  })
  .then(scrapeGoogleAdsStep)
  
  // 4. Passer les infos à l'agent - il se débrouille en autonomie
  .map({
    competitorInfo: mapVariable({
      step: extractCompetitorInfoStep,
      path: '.'
    }),
    scraperResult: mapVariable({
      step: scrapeGoogleAdsStep,
      path: '.'
    }),
    notionPageId: mapVariable({
      step: createNotionPageStep,
      path: 'analysisPageId'
    })
  })
  .then(runGoogleAnalysisStep)
  
  // Résultat final
  .map({
    success: mapVariable({
      step: runGoogleAnalysisStep,
      path: 'success'
    }),
    analysisPageId: mapVariable({
      step: createNotionPageStep,
      path: 'analysisPageId'
    }),
    message: mapVariable({
      step: runGoogleAnalysisStep,
      path: 'message'
    })
  })
  .commit();