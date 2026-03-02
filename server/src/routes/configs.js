import express from 'express';
import { providerConfigSchema, providerTestSchema } from '../utils/schemas.js';
import { asyncHandler, badRequest } from '../utils/http.js';
import { getProviderConfig, sanitizeProviderConfig, saveProviderConfig } from '../services/providerConfig.js';
import { testProviderConnection } from '../services/visionProvider.js';

const router = express.Router();

router.get('/provider', asyncHandler(async (req, res) => {
  const provider = req.query.provider || 'openai';
  const config = await getProviderConfig(provider);
  res.json(sanitizeProviderConfig(config));
}));

router.put('/provider', asyncHandler(async (req, res) => {
  const parsed = providerConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    return badRequest(res, '配置参数不合法', parsed.error.flatten());
  }

  const saved = await saveProviderConfig(parsed.data);
  res.json(sanitizeProviderConfig(saved));
}));

router.post('/provider/test', asyncHandler(async (req, res) => {
  const parsed = providerTestSchema.safeParse(req.body);
  if (!parsed.success) {
    return badRequest(res, '测试参数不合法', parsed.error.flatten());
  }

  let apiKey = parsed.data.apiKey;
  if (!apiKey) {
    const saved = await getProviderConfig(parsed.data.provider);
    apiKey = saved.apiKey;
  }

  if (!apiKey) {
    return badRequest(res, '请先输入或保存 API Key');
  }

  const result = await testProviderConnection({
    ...parsed.data,
    apiKey,
  });
  res.json(result);
}));

export default router;
