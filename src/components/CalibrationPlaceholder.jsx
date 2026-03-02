import React from 'react';
import { ClipboardCheck } from 'lucide-react';

const CalibrationPlaceholder = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">标注校准</h1>
        <p className="text-slate-600 mt-1">MVP 仅保留入口和数据结构预留，暂不开放人工复核闭环。</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
            <ClipboardCheck className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-lg font-semibold text-slate-900">预留字段</div>
        </div>

        <ul className="list-disc pl-6 space-y-2 text-slate-700">
          <li>calibration_records: 样本级人工评分与修订理由</li>
          <li>calibration_sessions: 批次级校准任务与审核人信息</li>
          <li>model_drift_snapshots: 校准前后质量偏差对比</li>
        </ul>
      </div>
    </div>
  );
};

export default CalibrationPlaceholder;
