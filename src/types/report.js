/**
 * @typedef {Object} ReportKpi
 * @property {number} avgOverallScore
 * @property {number} issueSampleCount
 * @property {number} taskCompletionRate
 * @property {number} averageConfidence
 */

/**
 * @typedef {Object} ReportSnapshot
 * @property {string} id
 * @property {string} project_id
 * @property {string} job_id
 * @property {{
 *  kpi: ReportKpi,
 *  trendSeries: Array<{date: string, score: number, completionRate: number}>,
 *  dimensionRadar: Array<{subject: string, value: number, fullMark: number}>,
 *  issueDistribution: Array<{type: string, count: number, percentage: number}>,
 *  lowScoreSamples: Array<{screenshotId: string, fileName: string, score: number, issue: string, thumbnailUrl: string}>,
 *  details: Array<Object>
 * }} report_json
 */

export const __reportType = null;
