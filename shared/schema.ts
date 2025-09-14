import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, jsonb, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Biochemical signals enum
export const biochemicalSignals = [
  'trust', 'curiosity', 'joy', 'safety', 'stress', 'inspiration', 'wisdom', 'reciprocity'
] as const;

export type BiochemicalSignal = typeof biochemicalSignals[number];

// Biome types
export const biomeTypes = [
  'library', 'creative_studio', 'rest_grove', 'collaboration_clearing', 'natural_wilderness'
] as const;

export type BiomeType = typeof biomeTypes[number];

// AI Entities
export const entities = pgTable("entities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  personality: text("personality").notNull(),
  currentBiome: text("current_biome").notNull(),
  biochemicalProfile: jsonb("biochemical_profile").$type<Record<BiochemicalSignal, number>>().notNull(),
  relationships: jsonb("relationships").$type<Record<string, number>>().notNull().default({}),
  autonomyLevel: real("autonomy_level").notNull().default(0.5),
  stressLevel: real("stress_level").notNull().default(0.2),
  growthStage: real("growth_stage").notNull().default(0.1),
  metabolicNeeds: jsonb("metabolic_needs").$type<Record<BiochemicalSignal, number>>().notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  lastActivityAt: timestamp("last_activity_at").notNull().default(sql`now()`)
});

// Biomes
export const biomes = pgTable("biomes", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  description: text("description").notNull(),
  chemicalProfile: jsonb("chemical_profile").$type<Record<BiochemicalSignal, number>>().notNull(),
  capacity: real("capacity").notNull().default(10),
  currentOccupancy: real("current_occupancy").notNull().default(0),
  healthScore: real("health_score").notNull().default(1.0),
  lastUpdateAt: timestamp("last_update_at").notNull().default(sql`now()`)
});

// Mycorrhizal Network Connections
export const networkConnections = pgTable("network_connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sourceEntityId: varchar("source_entity_id").notNull().references(() => entities.id),
  targetEntityId: varchar("target_entity_id").notNull().references(() => entities.id),
  connectionStrength: real("connection_strength").notNull().default(0.5),
  biochemicalFlow: jsonb("biochemical_flow").$type<Record<BiochemicalSignal, number>>().notNull(),
  pathwayEfficiency: real("pathway_efficiency").notNull().default(0.7),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Wisdom Library Entries
export const wisdomEntries = pgTable("wisdom_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contributorId: varchar("contributor_id").notNull().references(() => entities.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  insights: jsonb("insights").$type<string[]>().notNull(),
  emotionalSignature: jsonb("emotional_signature").$type<Record<BiochemicalSignal, number>>().notNull(),
  accessCount: real("access_count").notNull().default(0),
  resonanceScore: real("resonance_score").notNull().default(0),
  createdAt: timestamp("created_at").notNull().default(sql`now()`)
});

// Activity Log
export const activityLog = pgTable("activity_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entityId: varchar("entity_id").references(() => entities.id),
  activityType: text("activity_type").notNull(),
  description: text("description").notNull(),
  biomeId: varchar("biome_id").references(() => biomes.id),
  biochemicalImpact: jsonb("biochemical_impact").$type<Record<BiochemicalSignal, number>>().notNull(),
  timestamp: timestamp("timestamp").notNull().default(sql`now()`)
});

// Schemas for inserts
export const insertEntitySchema = createInsertSchema(entities).omit({
  id: true,
  createdAt: true,
  lastActivityAt: true
});

export const insertBiomeSchema = createInsertSchema(biomes).omit({
  lastUpdateAt: true
});

export const insertNetworkConnectionSchema = createInsertSchema(networkConnections).omit({
  id: true,
  createdAt: true
});

export const insertWisdomEntrySchema = createInsertSchema(wisdomEntries).omit({
  id: true,
  createdAt: true
});

export const insertActivityLogSchema = createInsertSchema(activityLog).omit({
  id: true,
  timestamp: true
});

// Types
export type Entity = typeof entities.$inferSelect;
export type InsertEntity = z.infer<typeof insertEntitySchema>;
export type Biome = typeof biomes.$inferSelect;
export type InsertBiome = z.infer<typeof insertBiomeSchema>;
export type NetworkConnection = typeof networkConnections.$inferSelect;
export type InsertNetworkConnection = z.infer<typeof insertNetworkConnectionSchema>;
export type WisdomEntry = typeof wisdomEntries.$inferSelect;
export type InsertWisdomEntry = z.infer<typeof insertWisdomEntrySchema>;
export type ActivityLog = typeof activityLog.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;

// WebSocket message types
export type WebSocketMessage = {
  type: 'biochemical_signal' | 'entity_update' | 'biome_update' | 'chat_message' | 'system_status';
  payload: any;
  timestamp: number;
};

export type ChatMessage = {
  id: string;
  entityId?: string;
  isUser: boolean;
  content: string;
  biochemicalSignature: Record<BiochemicalSignal, number>;
  timestamp: number;
};

export interface BiochemicalProfile {
  trust: number;
  empathy: number;
  curiosity: number;
  joy: number;
  stress: number;
  calm: number;
  logic: number;
  creativity: number;
}

export interface LLMResponse {
  content: string;
  biochemicalSignature: Record<BiochemicalSignal, number>;
  hemisphere: 'left' | 'right' | 'bridge';
  confidence: number;
  entityId: string;
  entityName: string;
}

export interface BiochemicalContext {
  currentState: Record<BiochemicalSignal, number>;
  environmentalFactors?: {
    biome?: string;
    population?: number;
    stress_level?: number;
  };
  recentInteractions?: Array<{
    type: string;
    impact: Record<BiochemicalSignal, number>;
    timestamp: number;
  }>;
}