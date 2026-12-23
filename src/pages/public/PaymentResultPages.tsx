import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface VerifiedPaymentStatus {
  paymentIntentId: string;
  merchantReference: string;
  orderId: string;
  providerId: string;
  environment: string;
  amount: number;
  amountPaid: number;
  amountRemaining: number;
  currency: string;
  paymentStatus: string;
  reconciled: boolean;
  verificationLevel?: string;
  expiresAt?: string;
  updatedAt?: string;
}

type ExpectedScreenMode = 'pending' | 'success' | 'failed' | 'cancelled' | 'expired';

const SCREEN_COPY: Record<
  ExpectedScreenMode,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  pending: {
    title: 'Đang chờ xác nhận thanh toán',
    subtitle: 'Hệ thống đang chờ webhook đã ký hoặc đối soát sao kê từ ngân hàng để xác nhận giao dịch.',
    icon: Clock,
    tone: 'text-[#155EEF]',
  },
  success: {
    title: 'Trạng thái thanh toán (Xác minh máy chủ)',
    subtitle: 'Trang này KHÔNG tự tin tham số URL. Chỉ khi máy chủ xác nhận PAID mới hiển thị đã thanh toán.',
    icon: CheckCircle2,
    tone: 'text-[#16A34A]',
  },
  failed: {
    title: 'Thanh toán không thành công',
    subtitle: 'Giao dịch chưa được hoàn tất hoặc đã bị nhà cung cấp từ chối. Không có khoản tiền nào được ghi nhận.',
    icon: XCircle,
    tone: 'text-[#DC2626]',
  },
  cancelled: {
    title: 'Đã hủy yêu cầu thanh toán',
    subtitle: 'Liên kết thanh toán đã được hủy theo yêu cầu hoặc hết hiệu lực thao tác.',
    icon: AlertTriangle,
    tone: 'text-[#D97706]',
  },
  expired: {
    title: 'Yêu cầu thanh toán đã hết hạn',
    subtitle: 'Vui lòng tạo yêu cầu thanh toán mới. Nếu bạn đã chuyển khoản trễ, hệ thống sẽ rà soát đối soát thủ công.',
    icon: Clock,
    tone: 'text-[#D97706]',
  },
};

const PaymentResultShell: React.FC<{ mode: ExpectedScreenMode }> = ({ mode }) => {
  const [searchParams] = useSearchParams();
  const { firebaseUser } = useAuth();
  const intentId = searchParams.get('intent') || searchParams.get('paymentIntentId') || '';
  const accessToken = searchParams.get('token') || '';
  const [loading, setLoading] = useState(Boolean(intentId));
  const [statusData, setStatusData] = useState<VerifiedPaymentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  const fetchVerifiedStatus = useCallback(async () => {
    if (!intentId) {
      setLoading(false);
      setError('Thiếu mã giao dịch (intent) để xác minh trạng thái từ máy chủ.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (firebaseUser) {
        const idToken = await firebaseUser.getIdToken();
        headers.Authorization = `Bearer ${idToken}`;
      }
      if (accessToken) {
        headers['x-payment-access-token'] = accessToken;
      }
      const res = await fetch(
        `/api/ops?action=payment_intent_status&intentId=${encodeURIComponent(intentId)}`,
        { headers, cache: 'no-store' }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusData(null);
        setError(json?.message || json?.error || `Không xác minh được giao dịch (${res.status}).`);
        return;
      }
      const payload = json?.data || json;
      setStatusData(payload.intent || null);
      setLastChecked(payload.checkedAt || new Date().toISOString());
    } catch {
      setError('Không thể kết nối máy chủ để xác minh trạng thái thanh toán.');
    } finally {
      setLoading(false);
    }
  }, [intentId, accessToken, firebaseUser]);

  useEffect(() => {
    fetchVerifiedStatus().catch(() => {});
  }, [fetchVerifiedStatus]);

  const meta = SCREEN_COPY[mode];
  const isActuallyPaid = statusData?.paymentStatus === 'PAID';
  const mismatchSuccessClaim = mode === 'success' && statusData && !isActuallyPaid;
  const Icon = mismatchSuccessClaim ? AlertTriangle : meta.icon;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Icon className={`w-7 h-7 shrink-0 ${mismatchSuccessClaim ? 'text-[#D97706]' : meta.tone}`} />
          <div>
            <h1 className="text-xl font-bold text-[#081B33] dark:text-white">
              {mismatchSuccessClaim ? 'Chưa xác nhận thanh toán từ máy chủ' : meta.title}
            </h1>
            <p className="text-xs text-[#667085] mt-1">
              {mismatchSuccessClaim
                ? 'Đường dẫn trả về không được xem là bằng chứng đã thu tiền. Trạng thái thực tế trên máy chủ hiện là: ' +
                  statusData.paymentStatus
                : meta.subtitle}
            </p>
          </div>
        </div>

        {loading && (
          <div className="p-4 bg-[#F7F9FC] dark:bg-slate-800 rounded-lg text-xs text-[#475467] flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> Đang xác minh trạng thái giao dịch với máy chủ...
          </div>
        )}

        {error && !loading && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-[#DC2626] space-y-1">
            <p className="font-semibold">Không thể xác minh trạng thái thanh toán</p>
            <p>{error}</p>
          </div>
        )}

        {statusData && !loading && (
          <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Mã tham chiếu</span>
              <span className="font-mono font-bold text-[#081B33] dark:text-white">{statusData.merchantReference}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Trạng thái xác minh (Server)</span>
              <span className={`font-mono font-bold ${isActuallyPaid ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                {statusData.paymentStatus}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Đối soát ngân hàng</span>
              <span className="font-mono">{statusData.reconciled ? 'RECONCILED' : 'PENDING_RECONCILIATION'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Số tiền / Đã xác nhận</span>
              <span className="font-mono font-semibold">
                {statusData.amount.toLocaleString('vi-VN')} / {statusData.amountPaid.toLocaleString('vi-VN')} {statusData.currency}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Môi trường / Kênh</span>
              <span className="font-mono">
                {statusData.providerId} · {statusData.environment.toUpperCase()}
                {statusData.verificationLevel === 'MOCK_VERIFIED' ? ' (MOCK)' : ''}
              </span>
            </div>
            {lastChecked && (
              <p className="text-[10px] text-[#98A2B3] pt-1 border-t border-[#E4E7EC] dark:border-slate-800">
                Kiểm tra lúc: {new Date(lastChecked).toLocaleString('vi-VN')}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
          <button
            type="button"
            onClick={fetchVerifiedStatus}
            disabled={loading || !intentId}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md hover:bg-[#2970FF] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Kiểm tra lại trạng thái
          </button>
          <Link
            to="/account/billing"
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#D0D5DD] dark:border-slate-700 font-semibold rounded-md hover:bg-[#F7F9FC]"
          >
            Trung tâm Thanh toán & Hóa đơn
          </Link>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#D0D5DD] dark:border-slate-700 font-semibold rounded-md hover:bg-[#F7F9FC]"
          >
            Xem Đơn hàng
          </Link>
        </div>

        <p className="text-[10px] text-[#667085] border-t border-[#E4E7EC] dark:border-slate-800 pt-3">
          Lưu ý an toàn: Biên nhận nội bộ trên NEXO ONE không thay thế hóa đơn điện tử GTGT. Không kích hoạt dịch vụ chỉ dựa vào đường dẫn trình duyệt.
        </p>
      </div>
    </div>
  );
};

export const PaymentPendingPage: React.FC = () => <PaymentResultShell mode="pending" />;
export const PaymentSuccessPage: React.FC = () => <PaymentResultShell mode="success" />;
export const PaymentFailedPage: React.FC = () => <PaymentResultShell mode="failed" />;
export const PaymentCancelledPage: React.FC = () => <PaymentResultShell mode="cancelled" />;
export const PaymentExpiredPage: React.FC = () => <PaymentResultShell mode="expired" />;
