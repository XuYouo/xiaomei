import { supabase } from '../db/supabase.js';
import { decryptString, encryptString, maskSecret } from '../utils/encryption.js';

const DEFAULT_PROMPT = `请分析以下 AI 对话截图，从以下维度进行评分：
1. 意图理解准确性 (1-10)
2. 任务完成度 (1-10)
3. 响应相关性 (1-10)
4. 交互流畅度 (1-10)
5. 信息准确性 (1-10)

截图内容: {{screenshot}}
上下文信息: {{context}}
评估标准: {{evaluation_criteria}}

请返回严格 JSON：
{
  "scores": {
    "intentAccuracy": number,
    "taskCompletion": number,
    "responseRelevance": number,
    "interactionFluency": number,
    "infoAccuracy": number
  },
  "issueCategory": "理解错误|知识错误|逻辑错误|响应延迟|其他",
  "issueReason": "string",
  "improvementAdvice": "string",
  "confidence": number
}`;

function mapConfigRow(row, decryptedKey = '') {
  return {
    provider: row.provider,
    baseUrl: row.base_url,
    model: row.model,
    concurrency: row.concurrency,
    promptTemplate: row.prompt_template,
    redactionEnabled: row.redaction_enabled,
    retentionDays: row.retention_days,
    apiKey: decryptedKey,
    apiKeyMasked: maskSecret(decryptedKey),
    updatedAt: row.updated_at,
  };
}

export async function getProviderConfig(provider) {
  const { data, error } = await supabase
    .from('provider_configs')
    .select('*')
    .eq('provider', provider)
    .maybeSingle();

  if (error) {
    throw new Error(`读取配置失败: ${error.message}`);
  }

  if (!data) {
    return {
      provider,
      baseUrl: process.env.DEFAULT_OPENAI_BASE_URL || 'https://api.openai.com/v1',
      model: process.env.DEFAULT_OPENAI_MODEL || 'gpt-4o',
      concurrency: Number(process.env.DEFAULT_OPENAI_CONCURRENCY || 5),
      promptTemplate: DEFAULT_PROMPT,
      redactionEnabled: true,
      retentionDays: Number(process.env.DEFAULT_RETENTION_DAYS || 30),
      apiKey: '',
      apiKeyMasked: '',
      updatedAt: null,
    };
  }

  const secret = process.env.CONFIG_ENCRYPTION_KEY;
  const decryptedKey = data.api_key_encrypted ? decryptString(data.api_key_encrypted, secret) : '';
  return mapConfigRow(data, decryptedKey);
}

export async function saveProviderConfig(input) {
  const secret = process.env.CONFIG_ENCRYPTION_KEY;
  const current = await getProviderConfig(input.provider);
  const nextApiKey = input.apiKey || current.apiKey;

  const payload = {
    provider: input.provider,
    base_url: input.baseUrl,
    model: input.model,
    concurrency: input.concurrency,
    prompt_template: input.promptTemplate,
    redaction_enabled: input.redactionEnabled,
    retention_days: input.retentionDays,
    api_key_encrypted: nextApiKey ? encryptString(nextApiKey, secret) : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('provider_configs').upsert(payload, {
    onConflict: 'provider',
  });

  if (error) {
    throw new Error(`保存配置失败: ${error.message}`);
  }

  return getProviderConfig(input.provider);
}

export function sanitizeProviderConfig(config) {
  return {
    provider: config.provider,
    baseUrl: config.baseUrl,
    model: config.model,
    concurrency: config.concurrency,
    promptTemplate: config.promptTemplate,
    redactionEnabled: config.redactionEnabled,
    retentionDays: config.retentionDays,
    apiKeyMasked: config.apiKeyMasked,
    updatedAt: config.updatedAt,
  };
}
