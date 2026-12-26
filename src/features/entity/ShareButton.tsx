// Del in a page header: the phone's share sheet with the page's link
// (the same call as PageTopBar's Del).
import { Share } from "react-native";

import { IconButton } from "@/components/ui";

export function ShareButton({ message }: { message: string }) {
  return (
    <IconButton
      icon="share-outline"
      label="Del"
      onPress={() => void Share.share({ message }).catch(() => {})}
    />
  );
}
