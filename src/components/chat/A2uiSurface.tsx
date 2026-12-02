import { Box, Button, Card, CardContent, Checkbox, FormControlLabel, MenuItem, Radio, Stack, TextField, Typography, useTheme } from "@mui/material";
import { useState, type ReactNode } from "react";

import {
  getPath,
  missingRequired,
  resolveContext,
  resolveValue,
  setPath,
  toggleOption,
  type A2uiComponent,
  type A2uiDataModel,
  type A2uiSurface as Surface,
} from "@/chat/a2ui";
import { SPACE } from "@/lib/layout";

import { useChatActions } from "./chatActions";

/** The narrowest an A2UI card gets, in px, so fields and option lists stay readable. */
const A2UI_CARD_MIN_WIDTH = 360;

/**
 * Renders an A2UI surface from the Atlas catalog subset in `@/chat/a2ui`
 * (Column, Row, Card, Text, TextField, Button, RadioGroup, CheckBoxGroup, Dropdown, StatusIndicator) with Atlas components. Fields
 * write to the surface's data model; a Button fires its action with the
 * resolved context. Once submitted, the surface shows read-only.
 */
export function A2uiSurface({ surface, messageId }: { surface: Surface; messageId: string }) {
  const { tokens, presets } = useTheme();
  const StatusIndicator = presets.StatusIndicatorPresets.components.StatusIndicator;
  const actions = useChatActions();
  const [data, setData] = useState<A2uiDataModel>(surface.dataModel);
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const byId = new Map(surface.components.map((c) => [c.id, c]));
  const missing = missingRequired(surface, data);
  const readOnly = Boolean(surface.submitted);

  // A plain function, not a nested component, so fields keep focus as you type.
  const render = (id: string): ReactNode => {
    const component = byId.get(id);
    return component ? renderComponent(component) : null;
  };

  function renderComponent(component: A2uiComponent): ReactNode {
    const key = component.id;
    switch (component.component) {
      case "Column":
        return (
          <Stack key={key} gap={SPACE[component.gap ?? "group"]}>
            {component.children.map(render)}
          </Stack>
        );
      case "Row":
        // Fields share the row's width; buttons keep their own size, left-aligned.
        return (
          <Stack key={key} direction="row" alignItems="center" gap={SPACE[component.gap ?? "item"]} sx={{ "& > :not(.MuiButton-root)": { flex: 1, minWidth: 0 } }}>
            {component.children.map(render)}
          </Stack>
        );
      case "Card":
        return (
          <Card
            key={key}
            variant="outlined"
            // About 70% of the message column, at least 360px for readable fields, but never wider than a narrow column.
            sx={{ p: 0, width: "70%", minWidth: `min(${A2UI_CARD_MIN_WIDTH}px, 100%)` }}
          >
            <CardContent sx={{ p: SPACE.group, "&:last-child": { pb: SPACE.group } }}>{render(component.child)}</CardContent>
          </Card>
        );
      case "Text":
        return (
          <Typography
            key={key}
            variant={component.variant ?? "body1"}
            sx={{
              color: component.color === "muted" ? tokens.semantic.color.type.muted.value : undefined,
              fontWeight: component.variant === "h5" || component.variant === "h6" || component.weight === "emphasis" ? tokens.semantic.fontWeight.emphasis.value : undefined,
            }}
          >
            {String(resolveValue(component.text, data) ?? "")}
          </Typography>
        );
      case "TextField": {
        const value = String(getPath(data, component.value.path) ?? "");
        const showError = touched.has(component.id) && missing.includes(component.id) && value.trim() !== "";
        return (
          <TextField
            key={key}
            size="small"
            fullWidth
            label={component.label}
            required={component.required}
            placeholder={component.placeholder}
            value={value}
            disabled={readOnly}
            error={showError}
            helperText={showError ? (component.validationMessage ?? "Enter a valid email address.") : undefined}
            onChange={(e) => setData((d) => setPath(d, component.value.path, e.target.value))}
            onBlur={() => setTouched((t) => new Set(t).add(component.id))}
            inputProps={{ "aria-label": component.label }}
          />
        );
      }
      case "RadioGroup":
      case "CheckBoxGroup": {
        // A list of options, one per row; the picked rows are tinted, like the Atlas selection lists.
        const multiple = component.component === "CheckBoxGroup";
        const raw = getPath(data, component.value.path);
        const selected = multiple ? (Array.isArray(raw) ? (raw as string[]) : []) : typeof raw === "string" && raw ? [raw] : [];
        const pick = (value: string) =>
          setData((d) => setPath(d, component.value.path, multiple ? toggleOption(selected, value) : value));
        return (
          <Stack key={key} role={multiple ? "group" : "radiogroup"} aria-label={component.label}>
            {component.label && <Typography variant="body1">{component.label}</Typography>}
            {component.options.map(({ label, value }) => {
              const on = selected.includes(value);
              const Control = multiple ? Checkbox : Radio;
              return (
                <FormControlLabel
                  key={value}
                  label={<Typography variant="body1">{label}</Typography>}
                  disabled={readOnly}
                  control={<Control size="small" checked={on} onChange={() => pick(value)} />}
                  sx={{
                    // "&&" outranks Atlas's checkbox label, which zeroes the gap.
                    "&&": {
                      m: 0,
                      py: SPACE.pair,
                      px: SPACE.pair,
                      gap: SPACE.item,
                      borderRadius: 1,
                      bgcolor: on ? tokens.semantic.color.action.form.hoverHighlight.value : undefined,
                    },
                  }}
                />
              );
            })}
          </Stack>
        );
      }
      case "Dropdown": {
        const placeholder = component.placeholder ?? "Choose an option";
        return (
          <TextField
            key={key}
            select
            size="small"
            fullWidth
            label={component.label}
            required={component.required}
            value={String(getPath(data, component.value.path) ?? "")}
            disabled={readOnly}
            onChange={(e) => setData((d) => setPath(d, component.value.path, e.target.value))}
            slotProps={{
              htmlInput: { "aria-label": component.label ?? placeholder },
              select: {
                displayEmpty: true,
                // The Atlas dropdown's placeholder, in the input's placeholder color.
                renderValue: (selected) =>
                  selected ? (
                    (component.options.find((o) => o.value === selected)?.label ?? String(selected))
                  ) : (
                    <Box component="span" sx={{ color: tokens.component.input.outlined.default.placeholder.color.value }}>
                      {placeholder}
                    </Box>
                  ),
              },
            }}
          >
            {component.options.map(({ label, value }) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        );
      }
      case "StatusIndicator":
        return (
          <Stack key={key} direction="row" sx={{ alignSelf: "flex-start" }}>
            <StatusIndicator color={component.color} label={component.label} />
          </Stack>
        );
      case "Button":
        if (readOnly) return null;
        return (
          <Button
            key={key}
            variant={component.variant ?? "contained"}
            size="small"
            sx={{ alignSelf: "flex-start", flex: "none" }}
            disabled={!actions || (component.requireFields && missing.length > 0)}
            onClick={() => {
              if (!component.action || !actions) return;
              const { name, context } = component.action.event;
              actions.submitSurface(messageId, data, {
                surfaceId: surface.surfaceId,
                name,
                context: resolveContext(context, data),
              });
            }}
          >
            {component.label}
          </Button>
        );
    }
  }

  return <>{render(surface.root)}</>;
}
