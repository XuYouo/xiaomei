import { z } from 'zod';
import { DEFAULT_WEIGHTS } from './constants.js';

export const weightsSchema = z.object({
  intentAccuracy: z.number().min(0).max(1),
  taskCompletion: z.number().min(0).max(1),
  responseRelevance: z.number().min(0).max(1),
  interactionFluency: z.number().min(0).max(1),
  infoAccuracy: z.number().min(0).max(1),
});

export const projectCreateSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional().default(''),
  weights: weightsSchema.optional().default(DEFAULT_WEIGHTS),
});

export const createJobSchema = z.object({
  mode: z.enum(['full', 'retry_failed']).optional().default('full'),
});

export const providerConfigSchema = z.object({
  provider: z.string().min(2).max(20),
  baseUrl: z.string().url(),
  model: z.string().min(1),
  concurrency: z.number().int().min(1).max(10),
  promptTemplate: z.string().min(10),
  apiKey: z.string().optional(),
  redactionEnabled: z.boolean().optional().default(true),
  retentionDays: z.number().int().min(1).max(365).optional().default(30),
});

export const providerTestSchema = z.object({
  provider: z.string().min(2).max(20),
  baseUrl: z.string().url(),
  model: z.string().min(1),
  apiKey: z.string().min(8).optional(),
});

export const modelOutputSchema = z.object({
  scores: z.object({
    intentAccuracy: z.number().min(1).max(10),
    taskCompletion: z.number().min(1).max(10),
    responseRelevance: z.number().min(1).max(10),
    interactionFluency: z.number().min(1).max(10),
    infoAccuracy: z.number().min(1).max(10),
  }),
  issueCategory: z.string(),
  issueReason: z.string().min(1),
  improvementAdvice: z.string().min(1),
  confidence: z.number().min(0).max(1),
});
