import { useState, type ReactNode } from 'react';
import { MessageCircle, X } from 'lucide-react';
import type { ModuleId } from '../../core/types/domain';
import type { SettingsTab } from '../../modules/settings/SettingsView';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { GuidedTour } from '../shared/GuidedTour';
import { SupportChatView } from '../../modules/support/SupportChatView';

interface AppShellProps {
  activeModule: ModuleId;
  onSelectModule: (moduleId: ModuleId, settingsTab?: SettingsTab) => void;
  children: ReactNode;
}

export function AppShell({
  activeModule,
  onSelectModule,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={onSelectModule}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeModule={activeModule}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onSelectModule={onSelectModule}
        />

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
        <GuidedTour onSelectModule={onSelectModule} />

        {activeModule !== 'support' && (
          <>
            {supportOpen && (
              <div
                role="dialog"
                aria-label="Veltro customer support"
                aria-modal="false"
                className="fixed bottom-20 left-3 right-3 z-50 flex h-[min(620px,calc(100dvh-7rem))] w-auto flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/25 sm:left-4 sm:right-auto sm:w-[min(440px,calc(100vw-2rem))]"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-[#10223c] px-4 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4" />
                    <div>
                      <p className="text-sm font-semibold">Veltro Support</p>
                      <p className="text-[11px] text-slate-300">We’re here to help</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSupportOpen(false)}
                    className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    aria-label="Close support chat"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-hidden">
                  <SupportChatView compact />
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSupportOpen((open) => !open)}
              className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#10223c] px-4 py-3 text-xs font-semibold text-white shadow-xl shadow-slate-950/20 hover:bg-[#1b3557] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label={supportOpen ? 'Close Veltro support' : 'Contact Veltro support'}
              aria-expanded={supportOpen}
            >
              {supportOpen ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
              {supportOpen ? 'Close support' : 'Contact support'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
