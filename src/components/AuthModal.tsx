import { useState } from 'react';
import { X } from 'lucide-react';
import { api, setStoredToken } from '../lib/api.ts';
import type { UserAccount } from '../types/design.ts';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: UserAccount) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(name, email, password);
      setStoredToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(demoEmail, 'spacegenius2026');
      setStoredToken(res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md rounded-xl bg-[#F7F5F0] border border-[#DED8CE] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DED8CE] bg-white">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1E1F1C]">
              {mode === 'login' ? 'Studio Sign In' : 'Create Studio Account'}
            </h2>
            <p className="text-xs text-[#5B5A55]">
              Save room projects, manage revisions, and share client presentations.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5B5A55] hover:bg-[#EAE5DC] hover:text-[#1E1F1C]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Quick Judge Demo Accounts */}
          <div className="p-3.5 rounded-lg bg-white border border-[#DED8CE] space-y-2.5">
            <div className="text-xs font-semibold text-[#1E1F1C]">
              Hackathon Quick-Access Accounts
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('demo-designer@spacegenius.studio')}
                className="px-2.5 py-2 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] hover:bg-[#E7EFEA] text-left transition-colors"
              >
                <div className="text-xs font-semibold text-[#1E1F1C]">Designer</div>
                <div className="text-[11px] text-[#5B5A55] truncate">Elena Vance</div>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('client@kensington.co')}
                className="px-2.5 py-2 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] hover:bg-[#E7EFEA] text-left transition-colors"
              >
                <div className="text-xs font-semibold text-[#1E1F1C]">Client</div>
                <div className="text-[11px] text-[#5B5A55] truncate">Claire B.</div>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('admin@spacegenius.studio')}
                className="px-2.5 py-2 rounded-lg border border-[#DED8CE] bg-[#F7F5F0] hover:bg-[#E7EFEA] text-left transition-colors"
              >
                <div className="text-xs font-semibold text-[#1E1F1C]">Admin</div>
                <div className="text-[11px] text-[#5B5A55] truncate">Marcus T.</div>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED8CE] text-sm focus:outline-none focus:border-[#4C6654]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="architect@studio.com"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED8CE] text-sm focus:outline-none focus:border-[#4C6654]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1E1F1C] mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#DED8CE] text-sm focus:outline-none focus:border-[#4C6654]"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#4C6654] text-white text-sm font-semibold hover:bg-[#3B5142] disabled:opacity-60 transition-colors"
            >
              {loading
                ? 'Authenticating…'
                : mode === 'login'
                ? 'Sign In to Studio'
                : 'Create Account'}
            </button>
          </form>

          <div className="text-center text-xs text-[#5B5A55]">
            {mode === 'login' ? (
              <>
                New to SPACE-GENIUS?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="text-[#4C6654] font-semibold hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="text-[#4C6654] font-semibold hover:underline"
                >
                  Sign in instead
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
