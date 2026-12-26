import {
  AccountSheet,
  useActiveBusinessAccount,
} from "@/components/AccountSwitcher";
import ProfileScreen from "@/features/profile/ProfileScreen";
import { WorkspaceHub } from "@/features/workspace/WorkspaceScreens";

// Profil shows the account you act as (business review 2026-12-25, B-08), as
// Instagram's tab does: your own profile, or the active business's
// Arbeidsflate. The tab's long hold opens «Bytt konto» either way:
// ProfileScreen holds its own sheet, the hub gets it here.
export default function ProfileTab() {
  const business = useActiveBusinessAccount();
  if (!business) return <ProfileScreen />;
  return (
    <>
      <WorkspaceHub tabRoot />
      <AccountSheet />
    </>
  );
}
