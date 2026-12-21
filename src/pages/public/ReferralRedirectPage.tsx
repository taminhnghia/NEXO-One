import React, { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useNexoStore } from '../../stores/useNexoStore';

/**
 * Strictly validates affiliate/partner referral codes and prevents open redirects.
 * Only internal relative destinations (/services?ref=...) are allowed.
 */
export function sanitizeReferralCode(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export const ReferralRedirectPage: React.FC = () => {
  const { referralCode } = useParams();
  const navigate = useNavigate();
  const setReferralCode = useNexoStore((s) => s.setReferralCode);
  const addToast = useNexoStore((s) => s.addToast);

  const safeCode = sanitizeReferralCode(referralCode);

  useEffect(() => {
    if (!safeCode) return;
    setReferralCode(safeCode);
    addToast({
      type: 'info',
      title: 'Đã ghi nhận mã giới thiệu',
      message: `Mã ${safeCode} được gắn vào phiên duyệt hiện tại (chỉ lưu nội bộ, không ghi đè hoa hồng gia hạn).`,
    });
    const timer = window.setTimeout(() => {
      navigate(`/services?ref=${encodeURIComponent(safeCode)}`, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [safeCode, setReferralCode, addToast, navigate]);

  if (!safeCode) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#081B33]">Mã giới thiệu không hợp lệ</h1>
        <p className="text-sm text-[#667085]">
          Liên kết <span className="font-mono">/r/{referralCode || ''}</span> không đúng định dạng an toàn (chỉ chấp nhận chữ in hoa, số, dấu gạch ngang hoặc gạch dưới, độ dài 3–32 ký tự).
        </p>
        <Link
          to="/services"
          className="inline-block px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md"
        >
          Khám phá dịch vụ NEXO ONE
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16 text-center space-y-3">
      <h1 className="text-xl font-bold text-[#081B33]">Đang chuyển hướng an toàn...</h1>
      <p className="text-sm text-[#667085]">
        Mã giới thiệu <strong className="font-mono text-[#155EEF]">{safeCode}</strong> đã được xác thực và đang chuyển hướng nội bộ về trang dịch vụ.
      </p>
      <Link
        to={`/services?ref=${encodeURIComponent(safeCode)}`}
        className="inline-block text-xs font-semibold text-[#155EEF] hover:underline"
      >
        Nhấn vào đây nếu trình duyệt không tự chuyển hướng →
      </Link>
    </div>
  );
};
