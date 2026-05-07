"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { 
  signInWithRedirect,
  signInWithPopup,
  getRedirectResult,
  GoogleAuthProvider,
  signOut
} from "firebase/auth";
import { auth } from "@/src/lib/firebase";

const ALLOWED_EMAILS = ["trongnguyen.cit@gmail.com", "khanhvy.91dn@gmail.com"];
const provider = new GoogleAuthProvider();

function isMobile() {
  if (typeof window === "undefined") return false;
  return /Mobi|Android|iPhone|iPad|iPod/i.test(window.navigator.userAgent);
}

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true); // true on mount to handle redirect result
  const [error, setError] = useState<string | null>(null);

  // Handle redirect result when coming back from Google auth
  useEffect(() => {
    getRedirectResult(auth)
      .then(async (result) => {
        if (result) {
          const userEmail = result.user.email;
          if (!userEmail || !ALLOWED_EMAILS.includes(userEmail.toLowerCase().trim())) {
            await signOut(auth);
            setError("Tài khoản Google này không có quyền truy cập vào hệ thống quản trị.");
          } else {
            router.push("/vendor");
            return;
          }
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Redirect result error:", err);
        setError("Đăng nhập thất bại. Vui lòng thử lại.");
        setIsLoading(false);
      });
  }, [router]);

  const handleGoogleAuth = async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (isMobile()) {
        // Mobile: dùng redirect (không popup)
        await signInWithRedirect(auth, provider);
        // Page will redirect — no code runs after this
      } else {
        // Desktop: dùng popup cho tiện
        const result = await signInWithPopup(auth, provider);
        const userEmail = result.user.email;

        if (!userEmail || !ALLOWED_EMAILS.includes(userEmail.toLowerCase().trim())) {
          await signOut(auth);
          setError("Tài khoản Google này không có quyền truy cập vào hệ thống quản trị.");
          setIsLoading(false);
          return;
        }
        router.push("/vendor");
      }
    } catch (err: any) {
      console.error("Google Auth error:", err);
      if (err.code !== "auth/popup-closed-by-user") {
        setError("Lỗi đăng nhập bằng Google. Vui lòng thử lại.");
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Abstract Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-purple-600/30 rounded-full blur-[100px] sm:blur-[120px] mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-blue-600/30 rounded-full blur-[100px] sm:blur-[120px] mix-blend-screen pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/10 p-6 sm:p-8 rounded-3xl shadow-2xl">
          <div className="mb-8 text-center">
            <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center font-bold text-2xl text-white mx-auto mb-4 shadow-lg shadow-purple-500/30">
              L
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
              Cổng Quản Trị
            </h1>
            <p className="text-neutral-400 text-sm sm:text-base">
              Đăng nhập để quản lý Lam Vy Decor
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center leading-relaxed">
              {error}
            </div>
          )}

          <button
            onClick={handleGoogleAuth}
            disabled={isLoading}
            className="w-full flex items-center justify-center space-x-3 bg-white hover:bg-neutral-100 text-neutral-900 py-4 px-4 rounded-xl font-medium text-base transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] shadow-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-neutral-600" />
                <span className="text-neutral-600">Đang xử lý...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                <span>Đăng nhập bằng Google</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-6 text-center text-xs sm:text-sm text-neutral-500">
          Hệ thống quản trị bảo mật của Lam Vy Decor
        </p>
      </div>
    </div>
  );
}
