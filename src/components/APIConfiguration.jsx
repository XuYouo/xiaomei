import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, Eye, EyeOff, Loader2, RefreshCw, Save, TestTube, XCircle } from 'lucide-react';
import { getProviderConfig, saveProviderConfig, testProviderConfig } from '@/api/configs';

const providers = [
  { id: 'openai', name: 'OpenAI Compatible', models: ['gpt-4o', 'gpt-4.1', 'gpt-4-turbo'] },
  { id: 'claude', name: 'Claude Compatible', models: ['claude-3-5-sonnet-20241022'] },
  { id: 'gemini', name: 'Gemini Compatible', models: ['gemini-1.5-pro', 'gemini-2.0-flash'] },
];

const defaultPrompt = `请分析以下 AI 对话截图,从以下维度进行评分:

1. 意图理解准确性 (1-10分)
2. 任务完成度 (1-10分)
3. 响应相关性 (1-10分)
4. 交互流畅度 (1-10分)
5. 信息准确性 (1-10分)

截图内容: {{screenshot}}
上下文信息: {{context}}
评估标准: {{evaluation_criteria}}

请返回严格 JSON。`;

const APIConfiguration = () => {
  const [selectedProvider, setSelectedProvider] = useState('openai');
  const [showApiKey, setShowApiKey] = useState(false);
  const [form, setForm] = useState({
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o',
    concurrency: 5,
    promptTemplate: defaultPrompt,
    apiKey: '',
    redactionEnabled: true,
    retentionDays: 30,
  });
  const [message, setMessage] = useState('');
  const textareaRef = useRef(null);

  const currentProvider = useMemo(
    () => providers.find((item) => item.id === selectedProvider) || providers[0],
    [selectedProvider],
  );

  const configQuery = useQuery({
    queryKey: ['provider-config', selectedProvider],
    queryFn: () => getProviderConfig(selectedProvider),
  });

  useEffect(() => {
    if (!configQuery.data) return;

    setForm({
      provider: selectedProvider,
      baseUrl: configQuery.data.baseUrl,
      model: configQuery.data.model,
      concurrency: configQuery.data.concurrency,
      promptTemplate: configQuery.data.promptTemplate || defaultPrompt,
      apiKey: '',
      redactionEnabled: configQuery.data.redactionEnabled,
      retentionDays: configQuery.data.retentionDays,
    });
  }, [configQuery.data, selectedProvider]);

  const saveMutation = useMutation({
    mutationFn: saveProviderConfig,
    onSuccess: () => {
      setMessage('配置保存成功');
      configQuery.refetch();
    },
    onError: (error) => setMessage(error.message),
  });

  const testMutation = useMutation({
    mutationFn: testProviderConfig,
    onSuccess: (data) => {
      setMessage(`连接成功: ${data.message}`);
    },
    onError: (error) => setMessage(`连接失败: ${error.message}`),
  });

  const handleFieldChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const insertPlaceholder = (placeholder) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const cursor = textarea.selectionStart;
    const text = form.promptTemplate || '';
    const newText = text.slice(0, cursor) + placeholder + text.slice(cursor);
    setForm((prev) => ({ ...prev, promptTemplate: newText }));

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(cursor + placeholder.length, cursor + placeholder.length);
    }, 0);
  };

  const handleSave = () => {
    setMessage('');
    saveMutation.mutate({
      ...form,
      provider: selectedProvider,
      model: form.model || currentProvider.models[0],
      promptTemplate: form.promptTemplate || defaultPrompt,
    });
  };

  const handleTest = () => {
    setMessage('');
    if (!form.apiKey && !configQuery.data?.apiKeyMasked) {
      setMessage('请先输入 API Key 或保存已配置的 Key');
      return;
    }

    testMutation.mutate({
      provider: selectedProvider,
      baseUrl: form.baseUrl,
      model: form.model,
      apiKey: form.apiKey,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">API配置中心</h1>
        <p className="text-slate-600 mt-1">配置模型连接、并发、Prompt 模板和数据治理策略</p>
      </div>

      {message ? <div className="text-sm px-3 py-2 bg-slate-100 rounded-lg text-slate-700">{message}</div> : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">提供商</h2>
            <div className="space-y-2">
              {providers.map((provider) => (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => setSelectedProvider(provider.id)}
                  className={`w-full p-3 rounded-lg text-left border ${
                    provider.id === selectedProvider
                      ? 'border-amber-400 bg-amber-50 text-amber-900'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-medium">{provider.name}</div>
                  <div className="text-xs text-slate-500 mt-1">{provider.models.length} 个候选模型</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-slate-900">{currentProvider.name} 配置</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTest}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 inline-flex items-center gap-1"
                  disabled={testMutation.isPending || configQuery.isLoading}
                >
                  {testMutation.isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <TestTube className="w-4 h-4" />}
                  测试连接
                </button>

                {testMutation.isSuccess ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : null}
                {testMutation.isError ? <XCircle className="w-4 h-4 text-red-600" /> : null}
              </div>
            </div>

            {configQuery.isLoading ? (
              <div className="text-slate-500">加载配置中...</div>
            ) : (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">API Key</label>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={form.apiKey}
                      onChange={(e) => handleFieldChange('apiKey', e.target.value)}
                      placeholder={configQuery.data?.apiKeyMasked ? `已保存: ${configQuery.data.apiKeyMasked}` : '请输入 API Key'}
                      className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Base URL</label>
                  <input
                    type="url"
                    value={form.baseUrl}
                    onChange={(e) => handleFieldChange('baseUrl', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">模型</label>
                  <select
                    value={form.model}
                    onChange={(e) => handleFieldChange('model', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  >
                    {currentProvider.models.map((model) => (
                      <option key={model} value={model}>{model}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">并发数: {form.concurrency}</label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={form.concurrency}
                    onChange={(e) => handleFieldChange('concurrency', Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.redactionEnabled}
                      onChange={(e) => handleFieldChange('redactionEnabled', e.target.checked)}
                    />
                    启用脱敏
                  </label>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">留存天数</label>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={form.retentionDays}
                      onChange={(e) => handleFieldChange('retentionDays', Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Prompt 模板</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <button type="button" onClick={() => insertPlaceholder('{{screenshot}}')} className="px-2 py-1 bg-slate-100 rounded text-xs">{'{{screenshot}}'}</button>
                    <button type="button" onClick={() => insertPlaceholder('{{context}}')} className="px-2 py-1 bg-slate-100 rounded text-xs">{'{{context}}'}</button>
                    <button type="button" onClick={() => insertPlaceholder('{{evaluation_criteria}}')} className="px-2 py-1 bg-slate-100 rounded text-xs">{'{{evaluation_criteria}}'}</button>
                  </div>
                  <textarea
                    ref={textareaRef}
                    rows={10}
                    value={form.promptTemplate}
                    onChange={(e) => handleFieldChange('promptTemplate', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="bg-amber-400 hover:bg-amber-500 px-5 py-2 rounded-lg font-semibold text-slate-900 inline-flex items-center gap-2"
                    disabled={saveMutation.isPending}
                  >
                    {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    保存配置
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default APIConfiguration;
