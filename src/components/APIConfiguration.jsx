import React, { useState } from 'react';
import { 
  Settings, 
  Eye, 
  EyeOff, 
  TestTube, 
  CheckCircle, 
  XCircle,
  Save,
  RefreshCw
} from 'lucide-react';

const APIConfiguration = () => {
  const [selectedProvider, setSelectedProvider] = useState('openai');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  
  const [config, setConfig] = useState({
    openai: {
      apiKey: '',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o',
      concurrency: 5,
      promptTemplate: `请分析以下AI对话截图,从以下维度进行评分:

1. 意图理解准确性 (1-10分)
2. 任务完成度 (1-10分) 
3. 响应相关性 (1-10分)
4. 交互流畅度 (1-10分)
5. 信息准确性 (1-10分)

截图内容: {{screenshot}}
上下文信息: {{context}}
评估标准: {{evaluation_criteria}}

请返回JSON格式的分析结果。`
    },
    claude: {
      apiKey: '',
      baseUrl: 'https://api.anthropic.com',
      model: 'claude-3-5-sonnet-20240229',
      concurrency: 3,
      promptTemplate: `分析AI对话质量,重点关注用户体验和服务效果...`
    },
    gemini: {
      apiKey: '',
      baseUrl: 'https://generativelanguage.googleapis.com',
      model: 'gemini-pro-vision',
      concurrency: 5,
      promptTemplate: `请对以下对话截图进行质量评估...`
    }
  });

  const providers = [
    { id: 'openai', name: 'OpenAI GPT-4', models: ['gpt-4o', 'gpt-4-turbo', 'gpt-4'] },
    { id: 'claude', name: 'Claude 3.5', models: ['claude-3-5-sonnet-20240229', 'claude-3-opus-20240229'] },
    { id: 'gemini', name: 'Google Gemini', models: ['gemini-pro-vision', 'gemini-1.5-pro'] }
  ];

  const currentProvider = providers.find(p => p.id === selectedProvider);
  const currentConfig = config[selectedProvider];

  const handleConfigChange = (field, value) => {
    setConfig(prev => ({
      ...prev,
      [selectedProvider]: {
        ...prev[selectedProvider],
        [field]: value
      }
    }));
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    
    // 模拟API测试
    setTimeout(() => {
      const success = Math.random() > 0.3; // 70%成功率
      setTestResult(success ? 'success' : 'error');
      setIsTesting(false);
    }, 2000);
  };

  const handleSave = () => {
    // 保存配置逻辑
    console.log('保存配置:', config[selectedProvider]);
  };

  const insertPlaceholder = (placeholder) => {
    const textarea = document.querySelector('textarea');
    if (!textarea) return;
    
    const cursorPos = textarea.selectionStart;
    const text = currentConfig.promptTemplate;
    const newText = text.slice(0, cursorPos) + placeholder + text.slice(cursorPos);
    handleConfigChange('promptTemplate', newText);
    
    // 设置光标位置到插入内容之后
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(cursorPos + placeholder.length, cursorPos + placeholder.length);
    }, 0);
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">API配置中心</h1>
        <p className="text-slate-600 mt-1">配置多模态AI模型API,支持批量对话质量分析</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧:提供商选择 */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">AI提供商</h2>
            
            <div className="space-y-2">
              {providers.map((provider) => (
                <button
                  key={provider.id}
                  onClick={() => setSelectedProvider(provider.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selectedProvider === provider.id
                      ? 'border-amber-400 bg-amber-50 text-amber-900'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-medium">{provider.name}</div>
                  <div className="text-sm text-slate-500 mt-1">
                    {provider.models.length} 个可用模型
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 右侧:配置表单 */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-slate-900">
                {currentProvider?.name} 配置
              </h2>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleTestConnection}
                  disabled={isTesting || !currentConfig.apiKey}
                  className="flex items-center space-x-2 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isTesting ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <TestTube className="w-4 h-4" />
                  )}
                  <span>{isTesting ? '测试中...' : '测试连接'}</span>
                </button>
                
                {testResult && (
                  <div className={`flex items-center space-x-1 text-sm ${
                    testResult === 'success' ? 'text-emerald-600' : 'text-red-600'
                  }`}>
                    {testResult === 'success' ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span>{testResult === 'success' ? '连接成功' : '连接失败'}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              {/* API Key */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  API Key
                </label>
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={currentConfig.apiKey}
                    onChange={(e) => handleConfigChange('apiKey', e.target.value)}
                    placeholder="请输入API Key"
                    className="w-full px-3 py-2 pr-10 border border-slate-300 rounded-lg focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Base URL */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Base URL
                </label>
                <input
                  type="url"
                  value={currentConfig.baseUrl}
                  onChange={(e) => handleConfigChange('baseUrl', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
                />
              </div>

              {/* 模型选择 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  模型选择
                </label>
                <select
                  value={currentConfig.model}
                  onChange={(e) => handleConfigChange('model', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
                >
                  {currentProvider?.models.map((model) => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>

              {/* 并发数控制 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  并发数: {currentConfig.concurrency}
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={currentConfig.concurrency}
                  onChange={(e) => handleConfigChange('concurrency', parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>1 (保守)</span>
                  <span>5 (推荐)</span>
                  <span>10 (激进)</span>
                </div>
              </div>

              {/* Prompt模板 */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Prompt模板
                </label>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => insertPlaceholder('{{screenshot}}')}
                      className="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      插入 {'{{screenshot}}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertPlaceholder('{{context}}')}
                      className="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      插入 {'{{context}}'}
                    </button>
                    <button
                      type="button"
                      onClick={() => insertPlaceholder('{{evaluation_criteria}}')}
                      className="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      插入 {'{{evaluation_criteria}}'}
                    </button>
                  </div>
                  
                  <textarea
                    value={currentConfig.promptTemplate}
                    onChange={(e) => handleConfigChange('promptTemplate', e.target.value)}
                    rows={8}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none font-mono text-sm"
                    placeholder="请输入Prompt模板..."
                  />
                </div>
              </div>

              {/* 保存按钮 */}
              <div className="flex justify-end">
                <button
                  onClick={handleSave}
                  className="flex items-center space-x-2 bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold px-6 py-2 rounded-lg transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>保存配置</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default APIConfiguration;
