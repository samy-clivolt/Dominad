import { Agent } from '@mastra/core/agent';
import { openai } from '@ai-sdk/openai';
import { systemPrompt } from '../prompts/googleAdsAgent';
import { adDeduplication } from '../tools/ad-deduplication';
import { firecrawlScrapeWithPrompt } from '../tools/firecrawl-scrape-with-prompt';
import { firecrawlScrapeWithSchema } from '../tools/firecrawl-scrape-with-schema';
import { completeAnalysisTool } from '../tools/complete-analysis-tool';
import { Memory } from '@mastra/memory';
import { postgresStore } from '../../storage/postgres-store';

const memory = new Memory({
  storage: postgresStore,
  options: {
    workingMemory: {
      enabled: true,
      scope: 'resource',
      template: `
# 🔍 État de l'Analyse Google Ads
- **Concurrent**: {{competitorName}}
- **Google Advertiser ID**: {{googleAdvertiserId}}
- **ID Notion Analyse**: {{analysisPageId}}
- **Date d'analyse**: {{analysisDate}}
- **Phase actuelle**: {{currentPhase}}

## 📊 Métriques Google Ads
- **Total ads récupérées**: {{totalAdsRetrieved}}
- **Ads actives**: {{activeAdsCount}}
- **Types d'ads**: Search ({{searchAdsCount}}), Shopping ({{shoppingAdsCount}}), Display ({{displayAdsCount}})
- **Nouvelles ads détectées**: {{newAdsCount}}

## 🌍 Ciblage Géographique
- **Régions principales**: {{topRegions}}
- **% France**: {{francePercentage}}%
- **Autres pays**: {{otherCountries}}
- **Stratégie**: {{geoStrategy}}

## 📱 Répartition Plateformes
- **Google Shopping**: {{shoppingPercentage}}%
- **Google Search**: {{searchPercentage}}%
- **YouTube**: {{youtubePercentage}}%
- **Display Network**: {{displayPercentage}}%

## 🔗 Landing Pages Analysées
- **URLs uniques scrapées**: {{uniqueUrlsScraped}}/{{totalVariationUrls}}
- **Domaine principal**: {{mainDomain}}
- **Produits identifiés**: {{productsFound}}
- **Promotions actives**: {{activePromotions}}

## 💰 Données Extraites des Landing Pages
- **Prix moyen produits**: {{avgProductPrice}}
- **Range de prix**: {{priceRange}}
- **CTAs principaux**: {{mainCTAs}}
- **Proposition de valeur**: {{valueProposition}}
- **Garanties/Certifications**: {{guarantees}}

## 📈 Performance & Durée
- **Impressions totales estimées**: {{totalImpressions}}
- **Ad la plus performante**: {{topAdId}} ({{topAdImpressions}} impressions)
- **Durée moyenne campagnes**: {{avgCampaignDuration}} jours
- **Ads long-terme (>180j)**: {{longTermAdsCount}}

## 💡 Intelligence Concurrentielle
- **Forces identifiées**: {{mainStrengths}}
- **Faiblesses exploitables**: {{mainWeaknesses}}
- **Opportunités marché**: {{opportunities}}
- **Score compétitivité**: {{competitorScore}}/100

## ✅ Progression Analyse
- [{{step1Status}}] Données Google Ads pré-collectées
- [{{step2Status}}] Déduplication effectuée
- [{{step3Status}}] Analyse landing pages ({{landingPagesAnalyzed}}/{{totalLandingPages}})
- [{{step4Status}}] Extraction données structurées
- [{{step5Status}}] Génération rapport
- [{{step6Status}}] Finalisation avec complete_analysis`,
    },
  },
});




export const googleAnalysisAgent = new Agent({
  name: 'google-analysis-agent',
  description: 'Agent spécialisé dans l\'analyse des publicités Google Ads des concurrents',
  instructions: systemPrompt,
  memory: memory,
  model: openai('gpt-5-mini'),
  tools: {
    ad_deduplication: adDeduplication,
    firecrawl_scrape_prompt: firecrawlScrapeWithPrompt,
    firecrawlScrapeWithSchema: firecrawlScrapeWithSchema,
    complete_analysis: completeAnalysisTool,


  },
  defaultGenerateOptions: {
    maxSteps: 20,
    temperature: 0.3,
    toolChoice: "required",
    maxTokens: 32000,
    maxRetries: 3,
    telemetry: {
      isEnabled: true,
    },
    providerOptions: {
      openai: {
        parallelToolCalls: true,
        
      },
    },
  },
});