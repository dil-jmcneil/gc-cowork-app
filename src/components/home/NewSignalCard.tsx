import InfoIcon from "@diligentcorp/atlas-react-bundle/icons/Info";
import MoreIcon from "@diligentcorp/atlas-react-bundle/icons/More";
import ScaleIcon from "@diligentcorp/atlas-react-bundle/icons/Scale";
import SnoozeIcon from "@diligentcorp/atlas-react-bundle/icons/Snooze";
import TrashIcon from "@diligentcorp/atlas-react-bundle/icons/Trash";
import {
  Button,
  Card,
  CardContent,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { useState } from "react";

import type { NewSignal } from "@/home/attentionRows";
import { SPACE } from "@/lib/layout";

/**
 * One new signal: its type, who issued it and when, then the title and what
 * it means for Acme. The button opens it to start a workstream; the menu
 * snoozes it until next Monday or dismisses it.
 */
export function NewSignalCard({
  signal,
  onOpen,
  onSnooze,
  onDismiss,
}: {
  signal: NewSignal;
  onOpen: () => void;
  onSnooze: () => void;
  onDismiss: () => void;
}) {
  const { tokens, presets } = useTheme();
  const StatusIndicator = presets.StatusIndicatorPresets.components.StatusIndicator;
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const muted = tokens.semantic.color.type.muted.value;
  const titleId = `new-signal-${signal.id}-title`;
  const menu = [
    {
      label: "Snooze",
      detail: "Resurfaces next Monday",
      icon: <SnoozeIcon />,
      onClick: onSnooze,
    },
    {
      label: "Dismiss",
      detail: "Delete permanently",
      icon: <TrashIcon />,
      onClick: onDismiss,
    },
  ];

  return (
    <Card sx={{ p: 0 }}>
      <CardContent
        sx={{
          px: SPACE.section,
          py: SPACE.block,
          "&:last-child": { pb: SPACE.block },
        }}
      >
        <Stack gap={SPACE.item}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={SPACE.item}>
            <Stack direction="row" alignItems="center" gap={SPACE.group} flexWrap="wrap">
              <Stack direction="row" alignItems="center" gap={SPACE.item} sx={{ color: muted }} flexWrap="wrap">
                <Stack direction="row" alignItems="center" gap={SPACE.pair}>
                  <ScaleIcon aria-hidden style={{ width: 20, height: 20 }} />
                  <Typography
                    variant="body1"
                    sx={{
                      color: "inherit",
                      fontWeight: tokens.semantic.fontWeight.bold.value,
                    }}
                  >
                    {signal.source.kind}
                  </Typography>
                </Stack>
                <Typography variant="body1" aria-hidden sx={{ color: "inherit" }}>
                  ·
                </Typography>
                <Typography variant="body1" sx={{ color: "inherit" }}>
                  {signal.source.name}
                </Typography>
                <Typography variant="body1" aria-hidden sx={{ color: "inherit" }}>
                  ·
                </Typography>
                <Typography variant="body1" sx={{ color: "inherit" }}>
                  {signal.receivedAt}
                </Typography>
              </Stack>
              <StatusIndicator color="information" label="New" />
            </Stack>
            <IconButton
              size="small"
              aria-label={`More actions for ${signal.title}`}
              aria-haspopup="menu"
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              <MoreIcon />
            </IconButton>
          </Stack>

          <Stack direction="row" alignItems="center" gap={SPACE.section}>
            <Stack gap={SPACE.pair} sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" alignItems="center" gap={SPACE.pair}>
                <Typography
                  id={titleId}
                  variant="h5"
                  component="h3"
                  sx={{
                    fontWeight: tokens.semantic.fontWeight.emphasis.value,
                    color: tokens.semantic.color.type.default.value,
                  }}
                >
                  {signal.title}
                </Typography>
                <Tooltip title={signal.whySurfaced} placement="top" arrow>
                  <IconButton size="small" aria-label="Why this was surfaced" sx={{ color: muted }}>
                    <InfoIcon />
                  </IconButton>
                </Tooltip>
              </Stack>
              <Typography variant="body1" sx={{ color: muted }}>
                {signal.summary}
              </Typography>
            </Stack>
            <Button
              variant="outlined"
              size="small"
              onClick={onOpen}
              aria-describedby={titleId}
              sx={{ flexShrink: 0, whiteSpace: "nowrap" }}
            >
              {signal.action.label}
            </Button>
          </Stack>
        </Stack>
      </CardContent>

      <Menu
        anchorEl={menuAnchor}
        open={menuAnchor !== null}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {menu.map((action, index) => (
          <MenuItem
            key={action.label}
            divider={index < menu.length - 1}
            onClick={() => {
              setMenuAnchor(null);
              action.onClick();
            }}
          >
            <ListItemIcon>{action.icon}</ListItemIcon>
            <ListItemText primary={action.label} secondary={action.detail} />
          </MenuItem>
        ))}
      </Menu>
    </Card>
  );
}
