import BookIcon from "@diligentcorp/atlas-react-bundle/icons/Book";
import BuildingIcon from "@diligentcorp/atlas-react-bundle/icons/Building";
import FlagIcon from "@diligentcorp/atlas-react-bundle/icons/Flag";
import RuleIcon from "@diligentcorp/atlas-react-bundle/icons/Rule";
import type { SignalType } from "@/signals/signal";

/** One Atlas icon per signal type. The Signals nav item uses ProductUpdates for all of them. */
const ICONS: Record<SignalType, typeof BookIcon> = {
  "Court ruling": BookIcon,
  "Regulatory change": RuleIcon,
  "Enforcement action": FlagIcon,
  "Peer filing": BuildingIcon,
};

/** The icon for a signal's type, decorative: the type's name always shows beside it. */
export function SignalTypeIcon({ type, size = 16 }: { type: SignalType; size?: number }) {
  const Icon = ICONS[type];
  return <Icon aria-hidden style={{ width: size, height: size, flexShrink: 0 }} />;
}
