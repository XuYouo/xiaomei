import axios from 'axios';
import { modelOutputSchema } from '../utils/schemas.js';
import { ISSUE_CATEGORIES, SCORE_KEYS } from '../utils/constants.js';

function buildEndpoint(baseUrl) {
  const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return `${normalized}/chat/completions`;
}

function replacePromptPlaceholders(template, values) {
  return template
    .replaceAll('{{screenshot}}', values.screenshot || '[截图作为视觉输入附件]')
    .replaceAll('{{context}}', values.context || '无')
    .replaceAll('{{evaluation_criteria}}', values.evaluationCriteria || '默认五维质量评估标准');
}

function extractTextContent(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((item) => (typeof item === 'string' ? item : item?.text || ''))
      .join('\n');
  }
  return '';
}

function extractJsonString(rawText) {
  if (!rawText) return '';

  const trimmed = rawText.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }

  const fencedMatch = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/```\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }

  return '';
}

async function callOpenAICompatible({ baseUrl, apiKey, body }) {
  const endpoint = buildEndpoint(baseUrl);
  const response = await axios.post(endpoint, body, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    timeout: 60_000,
  });
  return response.data;
}

function normalizeOutput(parsed) {
  const issueCategory = ISSUE_CATEGORIES.includes(parsed.issueCategory)
    ? parsed.issueCategory
    : '其他';

  const normalizedScores = {};
  for (const key of SCORE_KEYS) {
    const value = Number(parsed.scores?.[key] ?? 1);
    normalizedScores[key] = Math.max(1, Math.min(10, value));
  }

  return {
    scores: normalizedScores,
    issueCategory,
    issueReason: parsed.issueReason,
    improvementAdvice: parsed.improvementAdvice,
    confidence: Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.5))),
  };
}

function safeParseModelOutput(rawText) {
  const jsonText = extractJsonString(rawText);
  if (!jsonText) {
    throw new Error('模型响应缺少 JSON 内容');
  }

  const parsed = JSON.parse(jsonText);
  const validated = modelOutputSchema.parse(parsed);
  return normalizeOutput(validated);
}

async function repairJsonOnce({ baseUrl, apiKey, model, rawText }) {
  const repairPrompt = [
    '请将下面内容修复为严格 JSON。',
    '要求：',
    '1) 仅返回 JSON，不要输出其他文本。',
    '2) 字段必须包含：scores(intentAccuracy,taskCompletion,responseRelevance,interactionFluency,infoAccuracy), issueCategory, issueReason, improvementAdvice, confidence。',
    '3) 分数 1-10，confidence 0-1。',
    '',
    rawText,
  ].join('\n');

  const repaired = await callOpenAICompatible({
    baseUrl,
    apiKey,
    body: {
      model,
      temperature: 0,
      messages: [{ role: 'user', content: repairPrompt }],
    },
  });

  const repairedText = extractTextContent(repaired?.choices?.[0]?.message?.content || '');
  return safeParseModelOutput(repairedText);
}

export async function analyzeScreenshotWithVision({
  providerConfig,
  imageBuffer,
  mimeType,
  context = '无',
  evaluationCriteria = '默认五维质量评估标准',
}) {
  const imageBase64 = imageBuffer.toString('base64');
  const promptText = replacePromptPlaceholders(providerConfig.promptTemplate, {
    screenshot: '[截图作为视觉输入附件]',
    context,
    evaluationCriteria,
  });

  const body = {
    model: providerConfig.model,
    temperature: 0,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: promptText },
          {
            type: 'image_url',
            image_url: {
              url: `data:${mimeType};base64,${imageBase64}`,
            },
          },
        ],
      },
    ],
  };

  const data = await callOpenAICompatible({
    baseUrl: providerConfig.baseUrl,
    apiKey: providerConfig.apiKey,
    body,
  });

  const rawText = extractTextContent(data?.choices?.[0]?.message?.content || '');

  try {
    const normalized = safeParseModelOutput(rawText);
    return {
      output: normalized,
      rawModelJson: data,
    };
  } catch (error) {
    const repaired = await repairJsonOnce({
      baseUrl: providerConfig.baseUrl,
      apiKey: providerConfig.apiKey,
      model: providerConfig.model,
      rawText,
    });

    return {
      output: repaired,
      rawModelJson: data,
    };
  }
}

export async function testProviderConnection({ baseUrl, apiKey, model }) {
  const payload = {
    model,
    temperature: 0,
    max_tokens: 20,
    messages: [
      {
        role: 'user',
        content: '请回复 ok',
      },
    ],
  };

  const data = await callOpenAICompatible({ baseUrl, apiKey, body: payload });
  const content = extractTextContent(data?.choices?.[0]?.message?.content || '');
  return {
    ok: true,
    message: content || 'ok',
  };
}
