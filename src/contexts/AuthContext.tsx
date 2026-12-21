import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import { useNexoStore } from '../stores/useNexoStore';

export type MemberProvider = 'google' | 'facebook' | 'password';

export const SUPER_ADMIN_EMAILS = ['taminhnghia.com@gmail.com', 'unicoffee.vn@gmail.com'] as const;

export function isVerifiedSuperAdminEmail(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  if (!email || !emailVerified) return false;
  const normalized = email.trim().toLowerCase();
  return SUPER_ADMIN_EMAILS.some((adminEmail) => adminEmail === normalized);
}

export interface MemberProfile {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  photoURL: string;
  provider: MemberProvider;
  role: 'member' | 'admin' | 'super_admin';
  phone: string;
  companyName: string;
  isSuperAdmin: boolean;
}

export interface FacebookStatus {
  configured: boolean;
  connected: boolean;
  status?: 'ready' | 'connected' | 'not_configured';
  profile?: {
    id: string;
    name: string;
    email: string;
    photoURL: string;
  };
}

interface AuthContextValue {
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  authNotice: string | null;
  clearAuthError: () => void;
  clearAuthNotice: () => void;
  firebaseUser: FirebaseUser | null;
  member: MemberProfile | null;
  isSuperAdmin: boolean;
  facebookStatus: FacebookStatus;
  signInWithGoogle: () => Promise<boolean>;
  signInWithFacebook: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<boolean>;
  sendResetPassword: (email: string) => Promise<boolean>;
  resendEmailVerification: () => Promise<boolean>;
  updateMemberDetails: (details: { displayName: string; phone: string; companyName: string }) => Promise<void>;
  signOutAll: () => Promise<void>;
  refreshFacebookStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizePhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  return url.startsWith('https://') ? url.slice(0, 1000) : '';
}

function resolveFirebaseProvider(user: FirebaseUser): MemberProvider {
  const pid = user.providerData[0]?.providerId || '';
  if (pid === 'google.com') return 'google';
  if (pid === 'facebook.com') return 'facebook';
  return 'password';
}

function mapAuthErrorMessage(code: string): string {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Bạn đã đóng cửa sổ đăng nhập.';
    case 'auth/popup-blocked':
      return 'Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép popup cho trang này.';
    case 'auth/unauthorized-domain':
      return 'Tên miền hiện tại chưa được thêm vào Authorized Domains trong Firebase Auth.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng Quên mật khẩu.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu chưa chính xác.';
    case 'auth/weak-password':
      return 'Mật khẩu phải có ít nhất 6 ký tự.';
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/too-many-requests':
      return 'Tài khoản tạm bị giới hạn do quá nhiều lần thử. Vui lòng thử lại sau ít phút.';
    case 'auth/operation-not-allowed':
      return 'Phương thức đăng nhập Email/Mật khẩu chưa được bật trong Firebase Console > Authentication.';
    default:
      return 'Không thể xác thực tài khoản lúc này. Vui lòng thử lại.';
  }
}

function getFacebookStorageKey(id: string): string {
  return `nexo_fb_extra_${id}`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseMember, setFirebaseMember] = useState<MemberProfile | null>(null);
  // Default to false until server confirms Facebook OAuth env vars exist.
  const [facebookStatus, setFacebookStatus] = useState<FacebookStatus>({
    configured: false,
    connected: false,
    status: 'not_configured',
  });
  const [fbExtra, setFbExtra] = useState<{ phone: string; companyName: string }>({ phone: '', companyName: '' });

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const setActiveRole = useNexoStore((s) => s.setActiveRole);
  const activeRole = useNexoStore((s) => s.activeRole);
  const addToast = useNexoStore((s) => s.addToast);

  const loadOrCreateFirebaseProfile = useCallback(async (user: FirebaseUser): Promise<MemberProfile | null> => {
    const path = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);
    const superAdmin = isVerifiedSuperAdminEmail(user.email, user.emailVerified);
    const detectedProvider = resolveFirebaseProvider(user);

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        const resolvedRole: MemberProfile['role'] = superAdmin
          ? 'super_admin'
          : data.role === 'admin'
            ? 'admin'
            : 'member';
        return {
          uid: String(data.uid || user.uid),
          email: String(data.email || user.email || ''),
          emailVerified: Boolean(user.emailVerified),
          displayName: String(data.displayName || user.displayName || 'Thành viên NEXO ONE'),
          photoURL: sanitizePhotoUrl(typeof data.photoURL === 'string' ? data.photoURL : user.photoURL),
          provider: detectedProvider,
          role: resolvedRole,
          phone: typeof data.phone === 'string' ? data.phone : '',
          companyName: typeof data.companyName === 'string' ? data.companyName : '',
          isSuperAdmin: superAdmin,
        };
      }

      if (!user.email) {
        return null;
      }

      const displayName = (user.displayName || user.email.split('@')[0] || 'Thành viên NEXO ONE').slice(0, 120);
      const photoURL = sanitizePhotoUrl(user.photoURL);
      // Note: Existing live firestore.rules allows provider in ['google', 'facebook'].
      // Avoid throwing rules errors for 'password' sign-ups until updated rules are deployed.
      if (detectedProvider === 'google' || detectedProvider === 'facebook') {
        const newDoc = {
          uid: user.uid,
          email: user.email,
          displayName,
          photoURL,
          provider: detectedProvider,
          role: 'member' as const,
          phone: '',
          companyName: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(ref, newDoc);
      }
      return {
        uid: user.uid,
        email: user.email,
        emailVerified: Boolean(user.emailVerified),
        displayName,
        photoURL,
        provider: detectedProvider,
        role: superAdmin ? 'super_admin' : 'member',
        phone: '',
        companyName: '',
        isSuperAdmin: superAdmin,
      };
    } catch (err) {
      if (detectedProvider === 'password') {
        return {
          uid: user.uid,
          email: user.email || '',
          emailVerified: Boolean(user.emailVerified),
          displayName: (user.displayName || user.email?.split('@')[0] || 'Thành viên NEXO ONE').slice(0, 120),
          photoURL: sanitizePhotoUrl(user.photoURL),
          provider: 'password',
          role: superAdmin ? 'super_admin' : 'member',
          phone: '',
          companyName: '',
          isSuperAdmin: superAdmin,
        };
      }
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }, []);

  const refreshFacebookStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/auth/facebook/status', { credentials: 'include' });
      if (!resp.ok) {
        setFacebookStatus({ configured: false, connected: false, status: 'not_configured' });
        return;
      }
      const data = (await resp.json()) as FacebookStatus;
      setFacebookStatus(data);
      if (data.connected && data.profile?.id) {
        try {
          const saved = localStorage.getItem(getFacebookStorageKey(data.profile.id));
          if (saved) {
            const parsed = JSON.parse(saved) as { phone?: string; companyName?: string };
            setFbExtra({
              phone: typeof parsed.phone === 'string' ? parsed.phone : '',
              companyName: typeof parsed.companyName === 'string' ? parsed.companyName : '',
            });
          }
        } catch {
          // ignore localStorage read issues
        }
      }
    } catch {
      setFacebookStatus({ configured: false, connected: false, status: 'not_configured' });
    }
  }, []);

  useEffect(() => {
    testConnection().catch(() => {});
    refreshFacebookStatus().catch(() => {});

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const superAdmin = isVerifiedSuperAdminEmail(user.email, user.emailVerified);
        try {
          const profile = await loadOrCreateFirebaseProfile(user);
          setFirebaseMember(profile);
        } catch {
          setFirebaseMember(
            user.email
              ? {
                  uid: user.uid,
                  email: user.email,
                  emailVerified: Boolean(user.emailVerified),
                  displayName: user.displayName || user.email.split('@')[0] || 'Thành viên NEXO ONE',
                  photoURL: sanitizePhotoUrl(user.photoURL),
                  provider: resolveFirebaseProvider(user),
                  role: superAdmin ? 'super_admin' : 'member',
                  phone: '',
                  companyName: '',
                  isSuperAdmin: superAdmin,
                }
              : null
          );
        }
      } else {
        setFirebaseMember(null);
      }
      setAuthReady(true);
    });

    return () => {
      unsub();
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
      }
    };
  }, [loadOrCreateFirebaseProfile, refreshFacebookStatus]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      const data = event.data as { type?: string; provider?: string; error?: string } | null;
      if (!data || data.provider !== 'facebook') return;

      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      popupRef.current = null;
      setAuthLoading(false);

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        refreshFacebookStatus().then(() => {
          if (activeRole === 'visitor') setActiveRole('personal_customer');
          addToast({
            type: 'success',
            title: 'Đăng nhập Facebook thành công',
            message: 'Tài khoản thành viên đã được kết nối.',
          });
        });
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        setAuthError(data.error || 'Đăng nhập Facebook không thành công.');
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [activeRole, addToast, refreshFacebookStatus, setActiveRole]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await loadOrCreateFirebaseProfile(cred.user);
      setFirebaseMember(profile);
      if (profile?.isSuperAdmin) {
        setActiveRole('super_admin');
        addToast({
          type: 'success',
          title: 'Đăng nhập Super Admin thành công',
          message: `Tài khoản ${profile.email} có quyền quản lý cao nhất (Super Admin).`,
        });
      } else {
        if (activeRole === 'visitor') setActiveRole('personal_customer');
        addToast({
          type: 'success',
          title: 'Đăng nhập Google thành công',
          message: `Chào mừng ${profile?.displayName || cred.user.displayName || 'bạn'} đến với NEXO ONE.`,
        });
      }
      return true;
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: string }).code) : '';
      setAuthError(mapAuthErrorMessage(code));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, [activeRole, addToast, loadOrCreateFirebaseProfile, setActiveRole]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      setAuthNotice(null);
      setAuthLoading(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const profile = await loadOrCreateFirebaseProfile(cred.user);
        setFirebaseMember(profile);
        if (profile?.isSuperAdmin) {
          setActiveRole('super_admin');
        } else if (activeRole === 'visitor') {
          setActiveRole('personal_customer');
        }
        addToast({
          type: 'success',
          title: 'Đăng nhập thành công',
          message: cred.user.emailVerified
            ? `Chào mừng ${profile?.displayName || cred.user.email}.`
            : 'Vui lòng xác thực địa chỉ email để mở đầy đủ quyền tài khoản.',
        });
        return true;
      } catch (err) {
        const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: string }).code) : '';
        setAuthError(mapAuthErrorMessage(code));
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [activeRole, addToast, loadOrCreateFirebaseProfile, setActiveRole]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string): Promise<boolean> => {
      setAuthError(null);
      setAuthNotice(null);
      setAuthLoading(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = displayName.trim().slice(0, 120);
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
        }
        await sendEmailVerification(cred.user).catch(() => {});
        const profile = await loadOrCreateFirebaseProfile(cred.user);
        setFirebaseMember(profile);
        if (activeRole === 'visitor') setActiveRole('personal_customer');
        setAuthNotice('Tài khoản đã được tạo. Chúng tôi đã gửi email xác thực đến hộp thư của bạn.');
        addToast({
          type: 'success',
          title: 'Đăng ký thành công',
          message: 'Vui lòng kiểm tra email để xác thực tài khoản.',
        });
        return true;
      } catch (err) {
        const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: string }).code) : '';
        setAuthError(mapAuthErrorMessage(code));
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [activeRole, addToast, loadOrCreateFirebaseProfile, setActiveRole]
  );

  const sendResetPassword = useCallback(async (email: string): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthNotice('Nếu email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.');
      return true;
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: string }).code) : '';
      if (code === 'auth/user-not-found') {
        setAuthNotice('Nếu email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.');
        return true;
      }
      setAuthError(mapAuthErrorMessage(code));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const resendEmailVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice('Đã gửi lại email xác thực. Vui lòng kiểm tra hộp thư (kể cả thư mục Spam).');
      return true;
    } catch {
      setAuthError('Chưa thể gửi lại email xác thực lúc này. Vui lòng thử lại sau.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signInWithFacebook = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const resp = await fetch('/api/auth/facebook/url', { credentials: 'include' });
      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        setAuthError(data.error || 'Facebook OAuth chưa được cấu hình trên máy chủ.');
        setAuthLoading(false);
        return false;
      }

      const w = 540;
      const h = 680;
      const left = window.screenX + Math.max(0, (window.outerWidth - w) / 2);
      const top = window.screenY + Math.max(0, (window.outerHeight - h) / 2);
      const popup = window.open(
        data.url,
        'nexo_facebook_oauth',
        `width=${w},height=${h},left=${left},top=${top},popup=yes,resizable=yes,scrollbars=yes`
      );
      if (!popup) {
        setAuthError('Trình duyệt đã chặn popup đăng nhập Facebook. Vui lòng cho phép popup.');
        setAuthLoading(false);
        return false;
      }
      popupRef.current = popup;

      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = window.setInterval(() => {
        if (popup.closed) {
          if (pollTimerRef.current) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          popupRef.current = null;
          setAuthLoading(false);
        }
      }, 500);
      return true;
    } catch {
      setAuthError('Không thể kết nối máy chủ xác thực Facebook.');
      setAuthLoading(false);
      return false;
    }
  }, []);

  const member = useMemo<MemberProfile | null>(() => {
    if (firebaseMember) return firebaseMember;
    if (facebookStatus.connected && facebookStatus.profile) {
      return {
        uid: `fb_${facebookStatus.profile.id}`,
        email: facebookStatus.profile.email || '',
        emailVerified: Boolean(facebookStatus.profile.email),
        displayName: facebookStatus.profile.name,
        photoURL: sanitizePhotoUrl(facebookStatus.profile.photoURL),
        provider: 'facebook',
        role: 'member',
        phone: fbExtra.phone,
        companyName: fbExtra.companyName,
        isSuperAdmin: false,
      };
    }
    return null;
  }, [facebookStatus, fbExtra.companyName, fbExtra.phone, firebaseMember]);

  const isSuperAdmin = Boolean(member?.isSuperAdmin);

  const updateMemberDetails = useCallback(
    async (details: { displayName: string; phone: string; companyName: string }) => {
      if (!member) return;
      const cleanName = details.displayName.trim().slice(0, 120) || member.displayName;
      const cleanPhone = details.phone.trim().slice(0, 32);
      const cleanCompany = details.companyName.trim().slice(0, 160);

      if ((member.provider === 'google' || member.provider === 'password') && firebaseUser) {
        if (member.provider === 'password') {
          await updateProfile(firebaseUser, { displayName: cleanName }).catch(() => {});
          setFirebaseMember((prev) =>
            prev ? { ...prev, displayName: cleanName, phone: cleanPhone, companyName: cleanCompany } : prev
          );
          addToast({ type: 'success', title: 'Đã cập nhật hồ sơ thành viên.' });
          return;
        }
        const path = `users/${firebaseUser.uid}`;
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            displayName: cleanName,
            photoURL: member.photoURL,
            phone: cleanPhone,
            companyName: cleanCompany,
            updatedAt: serverTimestamp(),
          });
          setFirebaseMember((prev) =>
            prev ? { ...prev, displayName: cleanName, phone: cleanPhone, companyName: cleanCompany } : prev
          );
          addToast({ type: 'success', title: 'Đã lưu thông tin thành viên vào Firestore.' });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else if (member.provider === 'facebook' && facebookStatus.profile?.id) {
        const nextExtra = { phone: cleanPhone, companyName: cleanCompany };
        setFbExtra(nextExtra);
        try {
          localStorage.setItem(getFacebookStorageKey(facebookStatus.profile.id), JSON.stringify(nextExtra));
        } catch {
          // ignore
        }
        addToast({ type: 'success', title: 'Đã cập nhật thông tin liên hệ thành viên.' });
      }
    },
    [addToast, facebookStatus.profile?.id, firebaseUser, member]
  );

  const signOutAll = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    if (firebaseUser) {
      await firebaseSignOut(auth);
      setFirebaseMember(null);
    }
    if (facebookStatus.connected) {
      try {
        await fetch('/api/auth/facebook/logout', { method: 'POST', credentials: 'include' });
      } catch {
        // ignore network error during logout
      }
      if (facebookStatus.profile?.id) {
        try {
          localStorage.removeItem(getFacebookStorageKey(facebookStatus.profile.id));
        } catch {
          // ignore
        }
      }
      setFbExtra({ phone: '', companyName: '' });
      setFacebookStatus((prev) => ({ ...prev, connected: false, profile: undefined }));
    }
    addToast({ type: 'info', title: 'Đã đăng xuất khỏi tài khoản thành viên.' });
  }, [addToast, facebookStatus.connected, facebookStatus.profile?.id, firebaseUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      authLoading,
      authError,
      authNotice,
      clearAuthError: () => setAuthError(null),
      clearAuthNotice: () => setAuthNotice(null),
      firebaseUser,
      member,
      isSuperAdmin,
      facebookStatus,
      signInWithGoogle,
      signInWithFacebook,
      signInWithEmail,
      signUpWithEmail,
      sendResetPassword,
      resendEmailVerification,
      updateMemberDetails,
      signOutAll,
      refreshFacebookStatus,
    }),
    [
      authReady,
      authLoading,
      authError,
      authNotice,
      firebaseUser,
      member,
      isSuperAdmin,
      facebookStatus,
      signInWithGoogle,
      signInWithFacebook,
      signInWithEmail,
      signUpWithEmail,
      sendResetPassword,
      resendEmailVerification,
      updateMemberDetails,
      signOutAll,
      refreshFacebookStatus,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
