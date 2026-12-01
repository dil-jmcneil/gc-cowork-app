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
 * One new signal, kept compact: a meta row ("New court ruling", who issued
 * it, when it arrived, and a badge for how soon to act), then its title over
 * one sentence (what it is, why it matters to Acme, the key date). The button opens it to start a workstream; the menu snoozes it
 * until next Monday or dismisses it.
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
      {/* The Your Focus table's cell padding and a 14px title keep it compact. */}
      <CardContent sx={{ px: SPACE.group, py: SPACE.item, "&:last-child": { pb: SPACE.item } }}>
        <Stack direction="row" alignItems="center" gap={SPACE.block}>
          <Stack gap={SPACE.pair} sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" alignItems="center" gap={SPACE.group} flexWrap="wrap">
              <Stack direction="row" alignItems="center" gap={SPACE.item} flexWrap="wrap" sx={{ color: muted }}>
                <Stack direction="row" alignItems="center" gap={SPACE.pair}>
                  <ScaleIcon aria-hidden style={{ width: 16, height: 16 }} />
                  <Typography variant="body1" sx={{ color: "inherit", fontWeight: tokens.semantic.fontWeight.bold.value }}>
                    New {signal.source.kind.toLowerCase()}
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
              <StatusIndicator color={signal.priority.color} label={signal.priority.label} />
            </Stack>
            <Stack direction="row" alignItems="center" gap={SPACE.pair}>
              <Typography
                id={titleId}
                variant="body1"
                component="h3"
                sx={{
                  fontWeight: tokens.semantic.fontWeight.emphasis.value,
                  color: tokens.semantic.color.type.default.value,
                }}
              >
                {signal.title}
              </Typography>
              <Tooltip title={signal.whySurfaced} placement="top" arrow>
                <IconButton size="small" aria-label="Why this was surfaced" sx={{ color: muted, p: 0, width: 20, height: 20, "& svg": { width: 16, height: 16 } }}>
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
          <IconButton
            size="small"
            aria-label={`More actions for ${signal.title}`}
            aria-haspopup="menu"
            onClick={(e) => setMenuAnchor(e.currentTarget)}
          >
            <MoreIcon />
          </IconButton>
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
