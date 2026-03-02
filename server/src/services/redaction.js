const PHONE_REGEX = /(?<!\d)(1[3-9]\d{9})(?!\d)/g;
const EMAIL_REGEX = /([a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
const ID_CARD_REGEX = /(?<!\d)(\d{6})(\d{8})(\d{3}[\dXx])(?!\d)/g;
const ADDRESS_REGEX = /(路|街|大道|号|室|单元|小区|大厦)[\u4e00-\u9fa5A-Za-z0-9-]{2,}/g;

export function redactText(text) {
  if (!text || typeof text !== 'string') return '';

  return text
    .replace(PHONE_REGEX, (_, phone) => `${phone.slice(0, 3)}****${phone.slice(-4)}`)
    .replace(EMAIL_REGEX, (_, first, domain) => `${first}***@${domain}`)
    .replace(ID_CARD_REGEX, (_, p1, _p2, p3) => `${p1}********${p3}`)
    .replace(ADDRESS_REGEX, '[已脱敏地址]');
}

export function redactPayload(payload) {
  if (!payload || typeof payload !== 'object') return payload;

  const copy = { ...payload };
  if (copy.issueReason) copy.issueReason = redactText(copy.issueReason);
  if (copy.improvementAdvice) copy.improvementAdvice = redactText(copy.improvementAdvice);
  return copy;
}
