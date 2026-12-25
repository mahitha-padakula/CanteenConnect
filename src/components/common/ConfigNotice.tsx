import { Database, ExternalLink, Terminal, AlertCircle } from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { supabaseConfigError } from '@/src/lib/supabase';

export function ConfigNotice() {
  return (
    <div className="min-h-screen bg-[#FAF8FD] px-4 py-12 text-[#1F1635] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8">
          <BrandMark />
        </div>

        <div className="rounded-2xl border border-[#E8E1F2] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3E8FF] text-[#6D28D9]">
            <Database className="h-6 w-6" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1F1635]">
            Connect your Supabase project
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5B4E73]">
            Smart Campus Canteen uses live authentication, menu inventory, pickup slots, RPC order
            functions, and Realtime updates from your existing Supabase project. Add your browser-safe
            connection variables to get started—no mock data is used.
          </p>

          {supabaseConfigError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <span>{supabaseConfigError}</span>
            </div>
          )}

          <div className="mt-6 rounded-xl border border-[#E8E1F2] bg-[#FAF8FD] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#4C1D95]">
              <Terminal className="h-4 w-4" />
              <span>Required environment variables (.env)</span>
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-6 text-[#1F1635]">
{`VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key`}
            </pre>
          </div>

          <div className="mt-6 space-y-4 text-sm text-[#5B4E73]">
            <div>
              <h2 className="font-semibold text-[#1F1635]">Local setup</h2>
              <ol className="mt-1.5 list-decimal space-y-1 pl-5">
                <li>Copy <code className="rounded bg-[#F3E8FF] px-1.5 py-0.5 font-mono text-xs text-[#4C1D95]">.env.example</code> to <code className="rounded bg-[#F3E8FF] px-1.5 py-0.5 font-mono text-xs text-[#4C1D95]">.env</code>.</li>
                <li>Open your Supabase Dashboard under Settings &rarr; API.</li>
                <li>Paste your Project URL and Publishable/Anon key (never a service-role key).</li>
                <li>Restart the dev server so Vite loads the new variables.</li>
              </ol>
            </div>

            <div>
              <h2 className="font-semibold text-[#1F1635]">Vercel deployment</h2>
              <p className="mt-1">
                In Vercel, open your project &rarr; Settings &rarr; Environment Variables, add both{' '}
                <code className="rounded bg-[#F3E8FF] px-1.5 py-0.5 font-mono text-xs text-[#4C1D95]">VITE_SUPABASE_URL</code>{' '}
                and{' '}
                <code className="rounded bg-[#F3E8FF] px-1.5 py-0.5 font-mono text-xs text-[#4C1D95]">VITE_SUPABASE_ANON_KEY</code>,
                then trigger a redeploy.
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#E8E1F2] pt-5">
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95]"
            >
              Open Supabase Dashboard
              <ExternalLink className="h-4 w-4" />
            </a>
            <span className="text-xs text-[#5B4E73]">
              Keep your existing database tables, RLS policies, and RPC functions untouched.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
