export const ISSUE_CATEGORIES = ['理解错误', '知识错误', '逻辑错误', '响应延迟', '其他'];

export const DEFAULT_WEIGHTS = {
  intentAccuracy: 0.2,
  taskCompletion: 0.2,
  responseRelevance: 0.2,
  interactionFluency: 0.2,
  infoAccuracy: 0.2,
};

export const SCORE_KEYS = [
  'intentAccuracy',
  'taskCompletion',
  'responseRelevance',
  'interactionFluency',
  'infoAccuracy',
];

export const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
export const MAX_UPLOAD_IMAGES = 500;
