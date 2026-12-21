import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useNexoStore } from '../../stores/useNexoStore';

/**
 * Strictly validates affiliate/partner referral codes and prevents open redirects.
 * Only internal relative destinations (/services?ref=...) are allowed.
 */
export function sanitizeReferralCode(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(cleaned)) {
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
  const [verifyState, setVerifyState] = useState<'checking' | 'verified' | 'invalid' | 'unconfigured'>('checking');
  const [reasonNote, setReasonNote] = useState('');

  useEffect(() => {
    if (!safeCode) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/ops?action=verify_referral&code=${encodeURIComponent(safeCode)}`, { cache: 'no-store' });
        if (cancelled) return;
        if (res.status === 503) {
          setVerifyState('unconfigured');
          setReasonNote('Máy chủ chưa kết nối cơ sở dữ liệu đối tác (Firebase Admin SDK); mã giới thiệu chỉ được lưu tạm trong phiên trình duyệt.');
          setReferralCode(safeCode);
          return;
        }
        const json = (await res.json()) as { data?: { valid?: boolean; attributionNote?: string } };
        if (json.data?.valid) {
          setVerifyState('verified');
          setReasonNote(json.data.attributionNote || 'Mã đối tác đã được xác minh.');
          setReferralCode(safeCode);
          addToast({
            type: 'info',
            title: 'Đã xác minh mã giới thiệu',
            message: `Mã ${safeCode} được gắn vào phiên duyệt hiện tại (không ghi đè đối tác gốc khi gia hạn).`,
          });
          window.setTimeout(() => {
            navigate(`/services?ref=${encodeURIComponent(safeCode)}`, { replace: true });
          }, 500);
        } else {
          setVerifyState('invalid');
          setReasonNote(json.data?.attributionNote || 'Mã giới thiệu không tồn tại hoặc đối tác đang tạm ngưng.');
        }
      } catch {
        if (!cancelled) {
          setVerifyState('unconfigured');
          setReasonNote('Không thể xác minh trực tuyến mã giới thiệu lúc này.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [safeCode, setReferralCode, addToast, navigate]);

  if (!safeCode) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#081B33]">Mã giới thiệu không hợp lệ</h1>
        <p className="text-sm text-[#667085]">
          Liên kết <span className="font-mono">/r/{referralCode || ''}</span> không đúng định dạng an toàn (chỉ chấp nhận chữ in hoa, số, dấu gạch ngang hoặc gạch dưới, độ dài 3–24 ký tự).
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
      <h1 className="text-xl font-bold text-[#081B33]">
        {verifyState === 'checking'
          ? 'Đang xác minh mã giới thiệu...'
          : verifyState === 'verified'
            ? 'Mã giới thiệu hợp lệ — Đang chuyển hướng...'
            : verifyState === 'invalid'
              ? 'Không thể xác minh mã giới thiệu'
              : 'Ghi nhận tạm mã giới thiệu (DB chưa kết nối)'}
      </h1>
      <p className="text-sm text-[#667085]">
        Mã <strong className="font-mono text-[#155EEF]">{safeCode}</strong>: {reasonNote || 'Đang kiểm tra trạng thái đối tác với máy chủ...'}
      </p>
      <Link
        to={verifyState === 'invalid' ? '/services' : `/services?ref=${encodeURIComponent(safeCode)}`}
        className="inline-block text-xs font-semibold text-[#155EEF] hover:underline pt-2"
      >
        Tiếp tục tới trang dịch vụ →
      </Link>
    </div>
  );
};
