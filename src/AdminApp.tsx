import { FormEvent, useState } from 'react';
import { Lock, LogOut, RefreshCw } from 'lucide-react';
import titanzMarkUrl from '../resources/icons/titanz-mark.svg';
import { Language } from './core';
import { TRANSLATIONS } from './i18n/translations';
import { useAdminStore } from './state/useAdminStore';
import { OperatorView } from './components/OperatorView';
import { WarehouseView } from './components/WarehouseView';
import { AdminView } from './components/AdminView';

type AdminSection = 'operator' | 'warehouse' | 'analytics';

export default function AdminApp() {
  const store = useAdminStore();
  const [activeSection, setActiveSection] = useState<AdminSection>('operator');
  const [usernameInput, setUsernameInput] = useState('admin');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const t = TRANSLATIONS[store.language];
  const languages: Language[] = [Language.TR, Language.EN, Language.RU];

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (store.authPhase === 'setup') {
      if (passwordInput.length < 8) {
        setAuthError(
          store.language === Language.TR
            ? 'Şifre en az 8 karakter olmalıdır.'
            : store.language === Language.RU
            ? 'Пароль должен содержать не менее 8 символов.'
            : 'Password must be at least 8 characters.'
        );
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError(
          store.language === Language.TR
            ? 'Girilen şifreler eşleşmiyor.'
            : store.language === Language.RU
            ? 'Пароли не совпадают.'
            : 'Passwords do not match.'
        );
        return;
      }
      setAuthSubmitting(true);
      try {
        const res = await store.setupAdmin(usernameInput.trim() || 'admin', passwordInput);
        if (!res.ok) {
          setAuthError(res.error || 'Setup failed.');
        } else {
          setPasswordInput('');
          setConfirmPasswordInput('');
        }
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await store.login(usernameInput.trim() || 'admin', passwordInput);
      if (!res.ok) {
        setAuthError(res.error || 'Invalid credentials.');
      } else {
        setPasswordInput('');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  if (store.authPhase === 'loading') {
    return (
      <div className="min-h-screen bg-white text-neutral-950 flex items-center justify-center">
        <p className="text-sm font-mono text-neutral-500">Titanz Ambalaj · Port 3001</p>
      </div>
    );
  }

  // First-run setup or Local Admin Login Gate
  if (store.authPhase !== 'authenticated') {
    const isSetup = store.authPhase === 'setup';
    return (
      <div className="min-h-screen bg-neutral-50 text-neutral-950 flex flex-col">
        <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src={titanzMarkUrl}
              alt=""
              aria-hidden="true"
              className="w-8 h-8 rounded-sm shrink-0"
            />
            <span className="font-bold tracking-tight text-neutral-950 text-base">
              {t.brand}
            </span>
            <span className="text-neutral-300">/</span>
            <span className="text-xs font-semibold text-orange-600">
              {t.adminPortal.brandSubtitle}
            </span>
          </div>

          <div role="group" aria-label={t.languageLabel} className="inline-flex border border-neutral-300 rounded-md overflow-hidden">
            {languages.map((lang) => {
              const active = store.language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => store.setLanguage(lang)}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold uppercase transition-colors ${
                    active ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-neutral-200 rounded-lg p-7 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-orange-600 uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.adminPortal.localhostBadge}</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-neutral-950">
                {isSetup ? t.adminPortal.setupTitle : t.adminPortal.loginTitle}
              </h1>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {isSetup ? t.adminPortal.setupSubtitle : t.adminPortal.loginSubtitle}
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 bg-red-50 border border-red-200 rounded-md text-xs font-medium text-red-700"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-username" className="block text-xs font-semibold text-neutral-700 mb-1">
                  {t.adminPortal.usernameLabel}
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-neutral-700 mb-1">
                  {t.adminPortal.passwordLabel}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                />
              </div>

              {isSetup && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-semibold text-neutral-700 mb-1"
                  >
                    {t.adminPortal.confirmPasswordLabel}
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 disabled:opacity-50 rounded-md transition-colors"
              >
                {isSetup ? t.adminPortal.setupButton : t.adminPortal.signInButton}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string }> = [
    { id: 'operator', label: t.adminPortal.navOperator },
    { id: 'warehouse', label: t.adminPortal.navWarehouse },
    { id: 'analytics', label: t.adminPortal.navAnalytics },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      {/* 3-Zone Top Header — Standalone Local Operations Console */}
      <header className="sticky top-0 z-30 bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Local Operations Label */}
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src={titanzMarkUrl}
              alt=""
              aria-hidden="true"
              className="w-8 h-8 rounded-sm shrink-0"
            />
            <span className="font-bold tracking-tight text-neutral-950 text-base whitespace-nowrap">
              {t.brand}
            </span>
            <span className="hidden sm:inline text-neutral-300">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-orange-600 whitespace-nowrap">
              {t.adminPortal.brandSubtitle}
            </span>
          </div>

          {/* Center: 3 Operations Tabs */}
          <nav aria-label="Operations navigation" className="flex items-center gap-1 sm:gap-6">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`px-2 py-2 text-sm font-semibold transition-colors whitespace-nowrap border-b-2 ${
                    active
                      ? 'border-orange-500 text-neutral-950'
                      : 'border-transparent text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Sign Out */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={store.logout}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-neutral-900 border border-neutral-300 hover:border-neutral-950 rounded-md transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.adminPortal.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Utility Bar: Localhost Isolation Info, Refresh & Language Switcher */}
      <div className="bg-neutral-50 border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600">
            <span className="font-mono font-semibold text-neutral-900">
              {t.adminPortal.localhostBadge}
            </span>
            <span className="text-neutral-300">·</span>
            <span>{t.adminPortal.syncNotice}</span>
            {store.lastSyncedAt && (
              <>
                <span className="text-neutral-300">·</span>
                <span className="font-mono tabular-nums text-neutral-500">{store.lastSyncedAt}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => store.refreshState()}
              disabled={store.syncing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-neutral-700 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${store.syncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{t.adminPortal.refreshData}</span>
            </button>

            <div
              role="group"
              aria-label={t.languageLabel}
              className="inline-flex border border-neutral-300 rounded-md overflow-hidden"
            >
              {languages.map((lang) => {
                const active = store.language === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => store.setLanguage(lang)}
                    className={`px-2.5 py-1 text-xs font-mono font-semibold uppercase transition-colors ${
                      active
                        ? 'bg-neutral-950 text-white'
                        : 'bg-white text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Active Operations Section */}
      <main className="flex-1">
        {activeSection === 'operator' && (
          <OperatorView
            t={t}
            language={store.language}
            orders={store.orders}
            onConfirmOrder={store.confirmOrder}
            onUpdateStatus={store.updateOrderStatus}
          />
        )}

        {activeSection === 'warehouse' && (
          <WarehouseView
            t={t}
            language={store.language}
            products={store.products}
            lowStockAlerts={store.lowStockAlerts}
            onAdjustStock={store.adjustStock}
            onSaveProduct={store.saveProduct}
            onDeleteProduct={store.deleteProduct}
          />
        )}

        {activeSection === 'analytics' && (
          <AdminView
            t={t}
            language={store.language}
            products={store.products}
            orders={store.orders}
            lowStockAlerts={store.lowStockAlerts}
            logs={store.logs}
            binaryPreview={store.binaryPreview}
            onClearLogs={store.clearLogs}
            onDownloadLogs={store.downloadLogs}
            onExportJson={store.exportJson}
            onExportBinary={store.exportBinary}
            onImportJson={store.importJson}
            onImportBinary={store.importBinary}
          />
        )}
      </main>

      <footer className="border-t border-neutral-200 bg-neutral-50 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500">
          <p className="font-semibold text-neutral-800">
            {t.brand} · {t.adminPortal.brandSubtitle}
          </p>
          <p className="font-mono">{t.adminPortal.localhostBadge}</p>
        </div>
      </footer>
    </div>
  );
}
