import React from 'react';
import { ShieldCheck, Star, AlertTriangle, HelpCircle } from 'lucide-react';

/**
 * Huy hiệu điểm uy tín ViệcGần (ReputationBadge)
 * Hiển thị điểm số (0 - 100), mức xếp hạng (Giỏi / Khá / Yếu), nhãn "Mới" cho ứng viên < 3 ca
 */
export default function ReputationBadge({
  score,
  level,
  isNew = false,
  showScore = true,
  size = 'md', // 'sm' | 'md' | 'lg'
  showTooltip = true,
  className = ''
}) {
  // Chuẩn hóa dữ liệu
  const numScore = score !== null && score !== undefined ? Number(score) : null;
  const normalizedLevel = level || (numScore === null ? 'chua_co' : (numScore >= 70 ? 'gioi' : numScore >= 30 ? 'kha' : 'yeu'));

  // Cấu hình style và icon theo mức
  const configMap = {
    gioi: {
      label: 'Giỏi',
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      badgeBg: 'bg-emerald-600 text-white',
      dotBg: 'bg-emerald-500',
      icon: ShieldCheck,
      desc: 'Uy tín cao (≥ 70 điểm). Rất đáng tin cậy, luôn hoàn thành ca đúng hẹn.'
    },
    kha: {
      label: 'Khá',
      bg: 'bg-blue-50 border-blue-200 text-blue-800',
      badgeBg: 'bg-blue-600 text-white',
      dotBg: 'bg-blue-500',
      icon: Star,
      desc: 'Uy tín tiêu chuẩn (30 - 69 điểm). Đang duy trì làm việc tốt.'
    },
    yeu: {
      label: 'Yếu',
      bg: 'bg-amber-50 border-amber-300 text-amber-900',
      badgeBg: 'bg-amber-600 text-white',
      dotBg: 'bg-amber-500',
      icon: AlertTriangle,
      desc: 'Uy tín cần cải thiện (< 30 điểm). Có lịch sử hủy sát giờ hoặc bùng ca.'
    },
    chua_co: {
      label: 'Chưa xác thực',
      bg: 'bg-gray-50 border-gray-200 text-gray-700',
      badgeBg: 'bg-gray-500 text-white',
      dotBg: 'bg-gray-400',
      icon: HelpCircle,
      desc: 'Chưa hoàn tất định danh CCCD để nhận 80 điểm uy tín khởi đầu.'
    }
  };

  const current = configMap[normalizedLevel] || configMap.chua_co;
  const IconComponent = current.icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs md:text-sm px-2.5 py-1 gap-1.5',
    lg: 'text-sm md:text-base px-3.5 py-1.5 gap-2 font-medium'
  };

  const iconSizes = {
    sm: 13,
    md: 15,
    lg: 18
  };

  return (
    <div className={`inline-flex items-center gap-1.5 flex-wrap ${className}`}>
      {/* Badge chính */}
      <span
        title={showTooltip ? `${current.label}: ${current.desc}` : undefined}
        className={`inline-flex items-center rounded-full border shadow-xs transition-colors cursor-help ${current.bg} ${sizeClasses[size] || sizeClasses.md}`}
      >
        <IconComponent size={iconSizes[size] || 15} className="shrink-0" />
        <span className="font-semibold">{current.label}</span>
        {showScore && numScore !== null && (
          <span className="font-bold border-l pl-1.5 border-current/30">
            {numScore.toFixed(1)}
          </span>
        )}
      </span>

      {/* Nhãn "Mới" cho người dùng dưới 3 ca */}
      {isNew && normalizedLevel !== 'chua_co' && (
        <span
          title="Thành viên mới (dưới 3 ca hoàn thành)"
          className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 border border-violet-200"
        >
          Mới
        </span>
      )}
    </div>
  );
}
