import { Suspense, lazy, useEffect, useState } from 'react';
import type { Session } from './engine/session';
import { getGame } from './games';
import { LANGS, t, useLang, useT } from './i18n';
import { getSettings, updateSettings } from './theme/settings';
import { Home } from './ui/Home';
import { Join } from './ui/Join';
import { TriviaImport } from './games/trivia';
import { RejoinBanner } from './ui/RoomExtras';
import { PublicLounge } from './engine/lounge';
import { SessionScreen } from './ui/SessionScreen';
import { FriendsPage } from './ui/FriendsPage';
import { accountsEnabled } from './account/account';
import { useSocial } from './account/social';
import { Avatar, Toasts } from './ui/Avatar';
import { useProfiles } from './profile/profile';
import { Setup } from './ui/Setup';

// Pages most visits never open load on demand, so the home page comes up sooner
const SantaPage = lazy(() => import('./santa/SantaPage').then((m) => ({ default: m.SantaPage })));
const SantaReveal = lazy(() => import('./santa/SantaPage').then((m) => ({ default: m.SantaReveal })));
const SettingsPage = lazy(() => import('./ui/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const ProfilePage = lazy(() => import('./ui/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const PrivacyPage = lazy(() => import('./ui/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const DicePage = lazy(() => import('./ui/DicePage').then((m) => ({ default: m.DicePage })));
const CipherPage = lazy(() => import('./ui/CipherPage').then((m) => ({ default: m.CipherPage })));
const PollPage = lazy(() => import('./ui/PollPage').then((m) => ({ default: m.PollPage })));

type Route =
  | { page: 'home' }
  | { page: 'game'; id: string }
  | { page: 'join'; code: string }
  | { page: 'settings' }
  | { page: 'profile' }
  | { page: 'privacy' }
  | { page: 'friends' }
  | { page: 'dice' }
  | { page: 'cipher' }
  | { page: 'poll' }
  | { page: 'santa' }
  | { page: 'santa-reveal'; token: string }
  | { page: 'trivia'; token: string };

function parseHash(): Route {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/');
  if (parts[0] === 'game' && parts[1] && getGame(parts[1])) return { page: 'game', id: parts[1] };
  if (parts[0] === 'join') return { page: 'join', code: parts[1] ?? '' };
  if (parts[0] === 'settings') return { page: 'settings' };
  if (parts[0] === 'profile') return { page: 'profile' };
  if (parts[0] === 'privacy') return { page: 'privacy' };
  if (parts[0] === 'friends') return { page: 'friends' };
  if (parts[0] === 'dice') return { page: 'dice' };
  if (parts[0] === 'cipher') return { page: 'cipher' };
  if (parts[0] === 'poll') return { page: 'poll' };
  if (parts[0] === 'trivia' && parts[1]) return { page: 'trivia', token: parts[1] };
  if (parts[0] === 'santa') return parts[1] === 'r' && parts[2] ? { page: 'santa-reveal', token: parts[2] } : { page: 'santa' };
  return { page: 'home' };
}

export function navigate(path: string) {
  window.location.hash = path;
}

function LangSwitch() {
  const lang = useLang();
  const tr = useT();
  return (
    <select className="lang-select" value={lang} onChange={(e) => updateSettings({ lang: e.target.value as typeof lang })} aria-label={tr('Language')}>
      {LANGS.map((l) => (
        <option key={l.id} value={l.id}>
          {l.flag} {l.name}
        </option>
      ))}
    </select>
  );
}

function FriendsLink() {
  const tr = useT();
  const { unread } = useSocial();
  // Always there, so people find it; signed out, the page explains how to start
  if (!accountsEnabled()) return null;
  return (
    <a href="#/friends" className="friends-link">
      {tr('Friends')}
      {unread > 0 && <span className="chat-badge static">{unread > 9 ? '9+' : unread}</span>}
    </a>
  );
}

function ProfileLink() {
  const tr = useT();
  const { profiles, current } = useProfiles();
  const me = profiles.find((p) => p.id === current);
  return (
    <a href="#/profile" className="profile-link" aria-label={tr('Profile')}>
      <Avatar name={me?.name ?? '?'} avatar={me?.avatar ?? 'ghost'} picture={me?.picture} size={26} />
      <span className="profile-link-name">{me ? me.name : tr('Guest')}</span>
    </a>
  );
}

export function App() {
  const tr = useT();
  const [route, setRoute] = useState(parseHash);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Other pages open at the top (after the home page has saved its place and gone);
  // the home page puts you back where you were
  const routeKey = JSON.stringify(route);
  useEffect(() => {
    if (route.page !== 'home') window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  // Warn before closing the tab mid-session
  useEffect(() => {
    if (!session) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [session]);

  const leave = () => {
    session?.leave();
    setSession(null);
    navigate('/');
  };

  let content;
  if (session) content = <SessionScreen session={session} onLeave={leave} />;
  else if (route.page === 'game') content = <Setup key={route.id} gameId={route.id} onStart={setSession} />;
  else if (route.page === 'join') content = <Join key={route.code} initialCode={route.code} onJoin={setSession} />;
  else if (route.page === 'settings') content = <SettingsPage />;
  else if (route.page === 'profile') content = <ProfilePage />;
  else if (route.page === 'privacy') content = <PrivacyPage />;
  else if (route.page === 'friends') content = <FriendsPage />;
  else if (route.page === 'dice') content = <DicePage />;
  else if (route.page === 'cipher') content = <CipherPage />;
  else if (route.page === 'poll') content = <PollPage onStart={setSession} />;
  else if (route.page === 'santa') content = <SantaPage />;
  else if (route.page === 'santa-reveal') content = <SantaReveal token={route.token} />;
  else if (route.page === 'trivia') content = <TriviaImport token={route.token} />;
  else content = <Home onEnterPublic={(code) => setSession(new PublicLounge(code, getSettings().name))} />;

  return (
    <div className="app">
      <header className="topbar">
        <a
          className="brand"
          href="#/"
          onClick={(e) => {
            if (session) {
              e.preventDefault();
              if (confirm(t('Leave this game?'))) leave();
            }
          }}
        >
          <span className="brand-mark">◆</span> {tr('Game Table')}
        </a>
        <nav className="topnav">
          {!session && <a href="#/join">{tr('Join a room')}</a>}
          {!session && <a href="#/settings">{tr('Customize')}</a>}
          {!session && <FriendsLink />}
          {!session && <ProfileLink />}
          <LangSwitch />
        </nav>
      </header>
      <main className="page">
        {!session && route.page !== 'santa-reveal' && <RejoinBanner onStart={setSession} />}
        <Suspense fallback={<p className="center muted">{tr('Loading…')}</p>}>{content}</Suspense>
      </main>
      <Toasts />
      <footer className="site-footer">
        <p>{tr('Made for fun, not for profit. Free for everyone to play, share and use.')}</p>
        <p>
          {tr('Vibe-coded with an AI assistant (Claude).')}{' '}
          <a href="https://github.com/gucere/game-table" target="_blank" rel="noreferrer">
            {tr('Source code on GitHub')}
          </a>
          {' · '}
          <a href="#/privacy">{tr('Privacy')}</a>
        </p>
      </footer>
    </div>
  );
}
