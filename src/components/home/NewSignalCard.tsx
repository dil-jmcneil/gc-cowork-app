import InfoIcon from "@diligentcorp/atlas-react-bundle/icons/Info";
import MoreIcon from "@diligentcorp/atlas-react-bundle/icons/More";
import ProductUpdatesIcon from "@diligentcorp/atlas-react-bundle/icons/ProductUpdates";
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
import { useState, type MouseEvent } from "react";

import type { NewSignal } from "@/home/attentionRows";
import { SPACE } from "@/lib/layout";

/** The header names the type in Title Case: "Court ruling" reads "Court Ruling". */
const titleCase = (text: string) => text.replace(/\b\w/g, (c) => c.toUpperCase());

/** Stops a click on an inner control from also opening the card. */
const inner = (handler?: () => void) => (e: MouseEvent) => {
  e.stopPropagation();
  handler?.();
};

/**
 * One new signal, kept compact: a header row ("New Signal · Court Ruling ·
 * Delaware Court of Chancery", with the act-by badge at the right), then its title over one sentence
 * (what it is, why it matters to the company, the key date). The whole card opens it,
 * and so does View, the keyboard path; the menu snoozes it until next Monday
 * or dismisses it.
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
    <Card
      onClick={onOpen}
      sx={{
        p: 0,
        cursor: "pointer",
        transition: "background-color 150ms ease",
        "&:hover": { bgcolor: tokens.semantic.color.surface.variant.value },
      }}
    >
      {/* The Your Focus table's cell padding and a 14px title keep it compact. */}
      <CardContent sx={{ px: SPACE.group, py: SPACE.item, "&:last-child": { pb: SPACE.item } }}>
        <Stack gap={SPACE.pair}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={SPACE.group}>
            <Stack direction="row" alignItems="center" gap={SPACE.item} flexWrap="wrap" sx={{ color: muted }}>
              {/* Atlas notification blue marks it as new without reading as an error. */}
              <Stack
                direction="row"
                alignItems="center"
                gap={SPACE.pair}
                sx={{ color: tokens.semantic.color.status.notification.text.value }}
              >
                <ProductUpdatesIcon aria-hidden style={{ width: 16, height: 16, flexShrink: 0 }} />
                <Typography variant="body1" sx={{ color: "inherit", fontWeight: tokens.semantic.fontWeight.bold.value }}>
                  New Signal
                </Typography>
              </Stack>
              {[titleCase(signal.source.kind), signal.source.name].map((part) => (
                <Stack key={part} direction="row" alignItems="center" gap={SPACE.item}>
                  <Typography variant="body1" aria-hidden sx={{ color: "inherit" }}>
                    ·
                  </Typography>
                  <Typography variant="body1" sx={{ color: "inherit" }}>
                    {part}
                  </Typography>
                </Stack>
              ))}
            </Stack>
            <StatusIndicator color={signal.priority.color} label={signal.priority.label} />
          </Stack>

          <Stack direction="row" alignItems="center" gap={SPACE.block}>
            <Stack gap={SPACE.pair} sx={{ flex: 1, minWidth: 0 }}>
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
                  <IconButton
                    size="small"
                    aria-label="Why this was surfaced"
                    onClick={inner()}
                    sx={{ color: muted, p: 0, width: 20, height: 20, "& svg": { width: 16, height: 16 } }}
                  >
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
              onClick={inner(onOpen)}
              aria-describedby={titleId}
              sx={{ flexShrink: 0, whiteSpace: "nowrap" }}
            >
              {signal.action.label}
            </Button>
            <IconButton
              size="small"
              aria-label={`More actions for ${signal.title}`}
              aria-haspopup="menu"
              onClick={(e) => {
                e.stopPropagation();
                setMenuAnchor(e.currentTarget);
              }}
            >
              <MoreIcon />
            </IconButton>
          </Stack>
        </Stack>
      </CardContent>

      <Menu
        anchorEl={menuAnchor}
        open={menuAnchor !== null}
        onClose={() => setMenuAnchor(null)}
        // The menu renders in a portal, but its clicks still bubble to the card.
        onClick={(e) => e.stopPropagation()}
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
