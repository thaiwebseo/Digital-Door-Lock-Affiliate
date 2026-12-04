'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'เข้าสู่ระบบไม่สำเร็จ');
        setLoading(false);
        return;
      }

      router.refresh();
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-hairline rounded-lg p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <span className="font-mono text-sm font-bold text-shopee uppercase tracking-widest block mb-1">
            BACK-OFFICE PORTAL
          </span>
          <h1 className="text-2xl font-bold text-ink">เข้าสู่ระบบจัดการสินค้า</h1>
          <p className="text-[15px] text-slate-muted mt-1">
            กรอกรหัสผ่านผู้ดูแลระบบ (`ADMIN_SECRET_PASSWORD`) เพื่อเพิ่มและแก้ไขสเปกสินค้าบน Supabase
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="block text-[15px] font-semibold text-ink mb-1.5"
            >
              รหัสผ่านผู้ดูแลระบบ
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="กรอกรหัสผ่านหลังบ้าน..."
              className="w-full px-3.5 py-2.5 text-base border border-hairline rounded bg-alabaster text-ink focus:outline-none focus:border-ink"
            />
          </div>

          {error && (
            <div className="p-3 rounded bg-rose-50 border border-rose-200 text-[15px] text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-ink hover:bg-shopee text-white font-semibold text-base py-2.5 px-4 rounded transition-colors disabled:opacity-50"
          >
            {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบหลังบ้าน'}
          </button>
        </form>
      </div>
    </div>
  );
}
