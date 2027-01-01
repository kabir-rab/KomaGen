import LoadingScreen from './components/layout/LoadingScreen.jsx';
import UpdateBanner from './components/layout/UpdateBanner.jsx';
import InstallHint from './components/layout/InstallHint.jsx';
import UploadConsent from './components/modals/UploadConsent.jsx';
import KeyGate from './components/layout/KeyGate.jsx';
import { useEffect } from 'react';
import { boot } from './features/boot.js';
import StorageBanner from './components/layout/StorageBanner.jsx';
import SafetyBanner from './components/layout/SafetyBanner.jsx';
import RateLimitBanner from './components/layout/RateLimitBanner.jsx';
import Header from './components/layout/Header.jsx';
import MainContent from './components/layout/MainContent.jsx';
import MobileNav from './components/layout/MobileNav.jsx';
import LoaderOverlay from './components/modals/LoaderOverlay.jsx';
import LightboxModal from './components/modals/LightboxModal.jsx';
import ConfirmModal from './components/modals/ConfirmModal.jsx';
import InfoModal from './components/modals/InfoModal.jsx';
import ExtractModal from './components/modals/ExtractModal.jsx';
import SettingsModal from './components/modals/SettingsModal.jsx';
import ConsoleDrawer from './components/modals/ConsoleDrawer.jsx';

export default function App() {
  useEffect(() => {
    boot();
  }, []);

  return (
    <>
      <LoadingScreen />
      <UpdateBanner />
      <InstallHint />
      <KeyGate>
      <UploadConsent />
      <StorageBanner />
      <SafetyBanner />
      <RateLimitBanner />
      <Header />
      <MainContent />
      <MobileNav />
      <LoaderOverlay />
      <LightboxModal />
      <ConfirmModal />
      <InfoModal />
      <ExtractModal />
      <SettingsModal />
      <ConsoleDrawer />
      </KeyGate>
    </>
  );
}
