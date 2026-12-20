import { useEffect, useState } from 'react';
import { Sun, Moon, Menu, X } from 'lucide-react';
import { SCENARIOS, REQUIRED_CODES_COUNT } from './data/scenarios';
import {
  loadOrCreateUserCodes,
  generateUniqueUserCodes,
  saveUserCodes,
} from './lib/passwordGenerator';
import { GuideView } from './components/GuideView';
import { ScenariosView } from './components/ScenariosView';
import { PlaygroundView } from './components/PlaygroundView';
import { VaultView } from './components/VaultView';

type ActiveTab = 'guide' | 'scenarios' | 'exercises' | 'editor' | 'vault';

const COMPLETED_KEY = 'pywhile_completed_v1';
const MANUAL_UNLOCKED_KEY = 'pywhile_manual_codes_v1';
const THEME_KEY = 'pywhile_theme_v1';

export default function App() {
  const [tab, setTab] = useState<ActiveTab>('guide');
  const [selectedScenarioId, setSelectedScenarioId] = useState<number>(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [completedIds, setCompletedIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(COMPLETED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((n) => typeof n === 'number');
      }
    } catch {
      // Ignore storage failures
    }
    return [];
  });

  const [manualUnlockedIds, setManualUnlockedIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(MANUAL_UNLOCKED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((n) => typeof n === 'number');
      }
    } catch {
      // Ignore storage failures
    }
    return [];
  });

  const [userCodes, setUserCodes] = useState<Record<number, string>>(() =>
    loadOrCreateUserCodes(SCENARIOS.map((s) => s.id))
  );

  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPLETED_KEY, JSON.stringify(completedIds));
    } catch {
      // Ignore storage failures
    }
  }, [completedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(MANUAL_UNLOCKED_KEY, JSON.stringify(manualUnlockedIds));
    } catch {
      // Ignore storage failures
    }
  }, [manualUnlockedIds]);

  const navigate = (next: ActiveTab) => {
    setTab(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openScenario = (id: number, mode: 'scenario' | 'exercise') => {
    setSelectedScenarioId(id);
    navigate(mode === 'scenario' ? 'scenarios' : 'exercises');
  };

  const markComplete = (id: number) => {
    setCompletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const unlockByCode = (id: number) => {
    setManualUnlockedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const totalKeys = new Set([...completedIds, ...manualUnlockedIds]).size;

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'guide', label: 'Rehber' },
    { id: 'scenarios', label: 'Senaryolar' },
    { id: 'exercises', label: 'Alıştırmalar' },
    { id: 'editor', label: 'Editör' },
    { id: 'vault', label: 'Şifreler' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Strict 3-zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1120]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('guide')}
            className="whitespace-nowrap shrink-0 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            PyWhile
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Ana menü"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative whitespace-nowrap shrink-0 py-1 transition-colors ${
                    active
                      ? 'text-sky-700 dark:text-sky-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-sky-600 dark:bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (plus mobile menu trigger below md) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('editor')}
              className="whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Kod Yaz
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menüyü aç veya kapat"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobil menü"
            className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-[#0B1120]"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8">
        {tab === 'guide' && (
          <GuideView
            completedIds={completedIds}
            onOpenScenario={openScenario}
            onOpenPlayground={() => navigate('editor')}
            onGoToScenarios={() => navigate('scenarios')}
          />
        )}

        {(tab === 'scenarios' || tab === 'exercises') && (
          <ScenariosView
            mode={tab === 'scenarios' ? 'scenario' : 'exercise'}
            selectedId={selectedScenarioId}
            completedIds={completedIds}
            userCodes={userCodes}
            onSelect={setSelectedScenarioId}
            onModeChange={(nextMode) =>
              setTab(nextMode === 'scenario' ? 'scenarios' : 'exercises')
            }
            onMarkComplete={markComplete}
            onOpenVault={() => navigate('vault')}
          />
        )}

        {tab === 'editor' && <PlaygroundView />}

        {tab === 'vault' && (
          <VaultView
            completedIds={completedIds}
            unlockedIds={manualUnlockedIds}
            userCodes={userCodes}
            onUnlockByCode={unlockByCode}
            onResetManual={() => setManualUnlockedIds([])}
            onGoToExercises={(id) => {
              if (id) setSelectedScenarioId(id);
              navigate('exercises');
            }}
          />
        )}
      </main>

      {/* Quiet Footer with Theme Switch & Progress */}
      <footer className="mt-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-slate-700 dark:text-slate-200">PyWhile</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {completedIds.length} / {SCENARIOS.length} alıştırma tamamlandı
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('vault')}
              className="tabular-nums underline-offset-2 hover:text-slate-800 hover:underline dark:hover:text-slate-200"
            >
              Şifre Kasası: {totalKeys} / {REQUIRED_CODES_COUNT}
            </button>
            {(completedIds.length > 0 || manualUnlockedIds.length > 0) && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setCompletedIds([]);
                    setManualUnlockedIds([]);
                    const fresh = generateUniqueUserCodes(SCENARIOS.map((s) => s.id));
                    saveUserCodes(fresh);
                    setUserCodes(fresh);
                  }}
                  className="underline-offset-2 hover:text-slate-800 hover:underline dark:hover:text-slate-200"
                >
                  İlerlemeyi sıfırla
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {dark ? 'Açık Tema' : 'Koyu Tema'}
          </button>
        </div>
      </footer>
    </div>
  );
}
