"use client";

import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import {
  signInWithPopup,
  onAuthStateChanged,
  GoogleAuthProvider,
  signOut,
} from "firebase/auth";
import { auth } from "@/src/lib/firebase";

const ALLOWED_EMAILS = ["trongnguyen.cit@gmail.com", "khanhvy.91dn@gmail.com"];
const provider = new GoogleAuthProvider();

export default function LoginPage() {
  const [isChecking, setIsChecking] = useState(true);
  const [isButtonLoading, setIsButtonLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const email = user.email ?? "";
        if (ALLOWED_EMAILS.includes(email.toLowerCase())) {
          window.location.href = "/vendor";
          return;
        } else {
          await signOut(auth);
          setError("Tài khoản này không có quyền truy cập.");
        }
      }
      setIsChecking(false);
    });
    return () => unsub();
  }, []);

  const handleGoogle = async () => {
    setIsButtonLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, provider);
      const email = result.user.email ?? "";
      if (!ALLOWED_EMAILS.includes(email.toLowerCase())) {
        await signOut(auth);
        setError(
          "Tài khoản Google này không có quyền truy cập hệ thống quản trị."
        );
        setIsButtonLoading(false);
        return;
      }
      window.location.href = "/vendor";
    } catch (err: any) {
      if (
        err.code !== "auth/popup-closed-by-user" &&
        err.code !== "auth/cancelled-popup-request"
      ) {
        if (err.code === "auth/popup-blocked") {
          setError(
            "Trình duyệt đã chặn cửa sổ đăng nhập. Vui lòng cho phép popup."
          );
        } else {
          setError("Đăng nhập thất bại. Vui lòng thử lại.");
        }
      }
      setIsButtonLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-secondary p-4">
      <div className="w-full max-w-[360px]">
        <div className="bg-bg-primary border border-border-primary rounded-2xl p-7 shadow-sm">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white text-lg font-bold shadow-md shadow-accent/20">
              L
            </div>
          </div>

          <h1 className="text-center text-lg font-semibold text-text-primary tracking-[-0.01em]">
            Đăng nhập
          </h1>
          <p className="text-center text-[13px] text-text-muted mt-1 mb-6">
            Hệ thống quản trị Lam Vy Decor
          </p>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-danger-light border border-danger/20 text-[13px] text-danger text-center leading-relaxed">
              {error}
            </div>
          )}

          {isChecking ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <Loader2 className="h-5 w-5 animate-spin text-text-muted" />
              <p className="text-[13px] text-text-muted">
                Đang kiểm tra phiên đăng nhập…
              </p>
            </div>
          ) : (
            <button
              onClick={handleGoogle}
              disabled={isButtonLoading}
              className="w-full h-11 flex items-center justify-center gap-2.5 rounded-lg border border-border-primary bg-bg-primary text-sm font-medium text-text-primary hover:bg-bg-secondary active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isButtonLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-text-muted" />
              ) : (
                <>
                  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span>Tiếp tục với Google</span>
                </>
              )}
            </button>
          )}
        </div>

        <p className="text-center text-[12px] text-text-muted mt-5">
          Chỉ dành cho quản trị viên được ủy quyền
        </p>
      </div>
    </div>
  );
}
//force update
