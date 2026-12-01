import BellIcon from "@diligentcorp/atlas-react-bundle/icons/Bell";
import MoreIcon from "@diligentcorp/atlas-react-bundle/icons/More";
import {
  Alert,
  Box,
  Button,
  Card,
  Container,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import { visuallyHidden } from "@mui/utils";
import { useState } from "react";
import { useNavigate } from "react-router";

import { SignalDialog } from "@/components/home/SignalDialog";
import { SignalTypeIcon } from "@/components/signals/SignalTypeIcon";
import { ATTENTION_ITEMS } from "@/home/attentionItems";
import { useAttentionStore } from "@/home/attentionStore";
import { SPACE } from "@/lib/layout";
import { signalTableRows, type SignalTableRow } from "@/signals/signalTable";
import { SIGNALS } from "@/signals/signals";
import { useWorkstreamStore } from "@/workstreams/workstreamStore";

const ISSUED = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Type, Status, Issued and Action fit their content, so the signal gets the room. */
const NARROW = { width: "1%", whiteSpace: "nowrap" } as const;

/**
 * Every signal Cowork has surfaced, newest first: new ones, ones with a
 * workstream, closed ones, and ones the GC dismissed or snoozed on Home, which
 * the row menu brings back.
 */
export default function SignalsPage() {
  const { tokens } = useTheme();
  const navigate = useNavigate();
  const store = useAttentionStore();
  const workstreams = useWorkstreamStore((s) => s.workstreams);
  const [openSignalId, setOpenSignalId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const muted = tokens.semantic.color.type.muted.value;

  const rows = signalTableRows(SIGNALS, ATTENTION_ITEMS, workstreams, store, new Date());

  const act = (row: SignalTableRow) => {
    store.markSeen(row.id);
    if (row.action.kind === "link") navigate(row.action.href);
    else setOpenSignalId(row.id);
  };
  const restore = (row: SignalTableRow) => {
    if (row.restore === "dismissed") store.restore(row.id);
    else store.unsnooze(row.id);
    setToast("It's back on Home.");
  };

  return (
    <Container maxWidth={false} sx={{ maxWidth: 1120, py: SPACE.section, px: { xs: 2, md: 4 }, mx: "auto" }}>
      <Stack gap={SPACE.block}>
        <Stack gap={SPACE.pair}>
          <Typography
            variant="h4"
            component="h1"
            sx={{ color: tokens.semantic.color.type.default.value, fontWeight: tokens.semantic.fontWeight.emphasis.value }}
          >
            Signals
          </Typography>
          <Typography variant="body1" sx={{ color: muted }}>
            Every signal Cowork has surfaced for you, including ones you dismissed or snoozed.
          </Typography>
        </Stack>

        <Card sx={{ p: 0, overflow: "hidden" }}>
          <TableContainer>
            <Table
              aria-label="All signals"
              sx={(theme) => ({
                "& .MuiTableCell-body": { ...theme.typography.body1, verticalAlign: "middle", whiteSpace: "normal" },
                "& .MuiTableBody-root .MuiTableRow-root:last-of-type .MuiTableCell-root": { borderBottom: "none" },
              })}
            >
              <TableHead>
                <TableRow>
                  <TableCell>Signal</TableCell>
                  <TableCell sx={NARROW}>Type</TableCell>
                  <TableCell sx={{ width: "18%" }}>Source</TableCell>
                  <TableCell sx={NARROW}>Issued</TableCell>
                  <TableCell sx={NARROW}>Status</TableCell>
                  <TableCell sx={NARROW}>Action</TableCell>
                  <TableCell sx={NARROW}>
                    <Box component="span" sx={visuallyHidden}>
                      More actions
                    </Box>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <SignalRow key={row.id} row={row} onAct={() => act(row)} onRestore={() => restore(row)} />
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Stack>

      <SignalDialog signal={SIGNALS.find((s) => s.id === openSignalId) ?? null} onClose={() => setOpenSignalId(null)} />

      <Snackbar open={toast !== null} autoHideDuration={6000} onClose={() => setToast(null)}>
        <Alert severity="success" aria-live="polite" onClose={() => setToast(null)}>
          {toast}
        </Alert>
      </Snackbar>
    </Container>
  );
}

function SignalRow({ row, onAct, onRestore }: { row: SignalTableRow; onAct: () => void; onRestore: () => void }) {
  const { tokens, presets } = useTheme();
  const StatusIndicator = presets.StatusIndicatorPresets.components.StatusIndicator;
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const muted = tokens.semantic.color.type.muted.value;
  const titleId = `signal-${row.id}-title`;

  return (
    <TableRow>
      <TableCell>
        <Stack gap={SPACE.pair}>
          <Typography id={titleId} variant="body1" component="h2" sx={{ fontWeight: tokens.semantic.fontWeight.emphasis.value }}>
            {row.title}
          </Typography>
          <Typography variant="body1" sx={{ color: muted }}>
            {row.summary}
          </Typography>
        </Stack>
      </TableCell>
      <TableCell sx={NARROW}>
        <Stack direction="row" alignItems="center" gap={SPACE.item}>
          <SignalTypeIcon type={row.type} size={20} />
          <Typography variant="body1" sx={{ whiteSpace: "nowrap" }}>
            {row.type}
          </Typography>
        </Stack>
      </TableCell>
      <TableCell>{row.source}</TableCell>
      <TableCell sx={NARROW}>
        <Box component="span" sx={{ whiteSpace: "nowrap" }}>
          {ISSUED.format(new Date(row.issuedDate))}
        </Box>
      </TableCell>
      <TableCell sx={NARROW}>
        <StatusIndicator color={row.status.color} label={row.status.label} />
      </TableCell>
      <TableCell sx={NARROW}>
        <Button variant="outlined" size="small" onClick={onAct} aria-describedby={titleId} sx={{ whiteSpace: "nowrap" }}>
          {row.action.label}
        </Button>
      </TableCell>
      <TableCell sx={{ ...NARROW, textAlign: "right" }}>
        {row.restore ? (
          <>
            <IconButton
              size="small"
              aria-label={`More actions for ${row.title}`}
              aria-haspopup="menu"
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              <MoreIcon />
            </IconButton>
            <Menu
              anchorEl={menuAnchor}
              open={menuAnchor !== null}
              onClose={() => setMenuAnchor(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  onRestore();
                }}
              >
                <ListItemIcon>
                  <BellIcon />
                </ListItemIcon>
                <ListItemText
                  primary={row.restore === "dismissed" ? "Restore" : "Unsnooze"}
                  secondary="Back on Home now"
                />
              </MenuItem>
            </Menu>
          </>
        ) : null}
      </TableCell>
    </TableRow>
  );
}
