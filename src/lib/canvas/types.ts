export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  proposed: boolean;
}

export interface LinkItem {
  title: string;
  url: string;
}

export type CardType = "project" | "entity" | "note" | "chart" | "googlead";

// Import Google Ads API types for googlead card type
import type { ExpandedTextAd, AdType } from './google-ads-types';

export interface ProjectData {
  field1: string; // text
  field2: string; // select
  field3: string; // date
  field4: ChecklistItem[]; // checklist
  field4_id: number; // id counter
}

export interface EntityData {
  field1: string; // text
  field2: string; // select
  field3: string[]; // tags
  field3_options: string[]; // options
}

export interface NoteData {
  field1?: string; // textarea
}

export interface ChartMetric {
  id: string;
  label: string;
  value: number | ""; // 0..100
}

export interface ChartData {
  field1: ChartMetric[]; // metrics
  field1_id: number; // id counter
}

/**
 * Google Ad data structure following google-ads-api v17 format
 *
 * This interface represents an Expanded Text Ad with strict character limits:
 * - headline_part1: 30 chars max
 * - headline_part2: 30 chars max
 * - description: 90 chars max
 * - path1: 15 chars max (optional)
 * - path2: 15 chars max (optional)
 */
export interface GoogleAdData {
  /** Expanded text ad content and formatting */
  expanded_text_ad: ExpandedTextAd;

  /** Array of final destination URLs (landing pages) */
  final_urls: string[];

  /** Ad type identifier (currently EXPANDED_TEXT_AD) */
  type: AdType;
}

export type ItemData = ProjectData | EntityData | NoteData | ChartData | GoogleAdData;

export interface Item {
  id: string;
  type: CardType;
  name: string; // editable title
  subtitle: string; // subtitle shown under the title
  data: ItemData;
}

export interface PlanStep {
  title: string;
  status: "pending" | "in_progress" | "completed" | "blocked" | "failed";
  note?: string;
}

export interface AgentState {
  items: Item[];
  globalTitle: string;
  globalDescription: string;
  lastAction?: string;
  itemsCreated: number;
  planSteps: PlanStep[];
  currentStepIndex: number;
  planStatus: string;
}


