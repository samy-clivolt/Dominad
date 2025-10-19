import { Agent } from '@mastra/core/agent';
import { openai } from '@ai-sdk/openai';
import { facebookAdsScraper } from '../tools/facebook-ads-scraper';
import { imageAnalysis } from '../tools/image-analysis';
import { videoAnalysisAdvanced } from '../tools/video-analysis-advanced';
import { firecrawlScrapeWithPrompt } from '../tools/firecrawl-scrape-with-prompt';
import { notionAnalysisCreator } from '../tools/notion-analysis-creator';
import { completeAnalysisTool } from '../tools/complete-analysis-tool';
import { adDeduplication } from '../tools/ad-deduplication';
import { systemPrompt } from '../prompts/facebookAdsAgent';
import { Memory } from '@mastra/memory';
import { postgresStore } from '../../storage/postgres-store';

const memory = new Memory({
  storage: postgresStore,
  options: {
    workingMemory: {
      enabled: true,
      scope: 'resource',
      template: `
# 🔍 État de l'Analyse Facebook
- **Concurrent**: {{competitorName}}
- **Page Facebook**: {{facebookPageUrl}}
- **ID Notion Analyse**: {{analysisPageId}}
- **Date d'analyse**: {{analysisDate}}
- **Phase actuelle**: {{currentPhase}}

## 📊 Métriques de Collecte
- **Total ads récupérées**: {{totalAdsRetrieved}}
- **Ads actives**: {{activeAdsCount}}
- **Nouvelles ads (non vues)**: {{newAdsCount}}
- **Ads déjà analysées**: {{existingAdsCount}}
- **Formats**: Image: {{imageAdsCount}} | Vidéo: {{videoAdsCount}} | Carrousel: {{carouselAdsCount}}

## 🎨 Analyse Créative
- **Images analysées**: {{imagesAnalyzed}}/5 minimum
- **Vidéos analysées**: {{videosAnalyzed}}/3 minimum
- **Landing pages analysées**: {{landingPagesAnalyzed}}/3 minimum
- **Style dominant identifié**: {{dominantStyle}}
- **Palette couleurs**: {{colorPalette}}

## 📝 Copywriting Insights
- **Headlines uniques**: {{uniqueHeadlines}}
- **Mots-clés récurrents**: {{topKeywords}}
- **CTAs principaux**: {{mainCTAs}}
- **Ton dominant**: {{dominantTone}}
- **Longueur moyenne copy**: {{avgCopyLength}} mots

## 💰 Offres & Promotions
- **Type d'offre principale**: {{mainOfferType}}
- **Range de prix**: {{priceRange}}
- **Urgency/Scarcity utilisé**: {{urgencyTactics}}
- **Garanties**: {{guarantees}}

## 🎯 Performance Estimée
- **Top performing ad**: {{topAdId}} ({{topAdDuration}} jours actif)
- **Durée moyenne campagnes**: {{avgCampaignDuration}} jours
- **Fréquence lancement**: {{launchFrequency}}

## 💡 Intelligence Concurrentielle
- **Forces principales**: {{mainStrengths}}
- **Faiblesses détectées**: {{mainWeaknesses}}
- **Opportunités identifiées**: {{opportunities}}
- **Score global**: {{competitorScore}}/100

## ✅ Progression Analyse
- [{{step1Status}}] Création analyse Notion
- [{{step2Status}}] Récupération publicités
- [{{step3Status}}] Déduplication ads
- [{{step4Status}}] Analyse créative (images/vidéos)
- [{{step5Status}}] Analyse landing pages
- [{{step6Status}}] Génération rapport
- [{{step7Status}}] Finalisation et notifications`,
    },
  },
});

export const facebookAnalysisAgent = new Agent({
  name: 'facebook-analysis-agent',
  description: 'Agent expert en analyse complète des publicités Facebook des concurrents',
  instructions: systemPrompt,
  model: openai('gpt-5-mini'),
  tools: {
    facebook_ads_scraper: facebookAdsScraper,
    ad_deduplication: adDeduplication,
    image_analysis: imageAnalysis,
    video_analysis_advanced: videoAnalysisAdvanced,
    firecrawl_scrape_prompt: firecrawlScrapeWithPrompt,
    notion_analysis_creator: notionAnalysisCreator,
    complete_analysis: completeAnalysisTool,
  },
  memory: memory,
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