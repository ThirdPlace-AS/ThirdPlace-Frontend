import { GuestPage } from "@/components/GuestPage";
import PrivacyScreen from "@/features/settings/PrivacyScreen";

// Account-only like the other privacy pages (founder 2026-12-25: a guest
// has no account to set): the lock and Logg inn, which returns here.
export default function Route() {
  return (
    <GuestPage
      title="Personvern"
      message="Logg inn for å styre hvem som ser deg og hva du deler."
      action="styre personvernet ditt"
    >
      <PrivacyScreen />
    </GuestPage>
  );
}
