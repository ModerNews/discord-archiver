import { type ReactNode } from "react";
import {
  type SxProps,
  type Theme,
  CircularProgress,
  Collapse,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
  styled,
} from "@mui/material";

export const StyledList = styled(List)(({ theme }) => ({
  paddingTop: 0,
  paddingRight: theme.spacing(2),
  paddingLeft: theme.spacing(2),
  paddingBottom: theme.spacing(2),
}));

export const StyledListItemButton = styled(ListItemButton)(({ theme }) => ({
  borderRadius: theme.spacing(3),
  padding: theme.spacing(1, 2),
}));

export const StyledListItemAvatar = styled(ListItemAvatar)(({ theme }) => ({
  minWidth: 0,
  paddingLeft: theme.spacing(1),
  paddingRight: theme.spacing(3),
}));

export const StyledListItemIcon = styled(ListItemIcon)(() => ({
  minWidth: 0,
  color: "inherit",
}));

export const StyledListItemText = styled(ListItemText)({
  minWidth: 0,
});

interface Props {
  title: string;
  loading?: boolean;
  action?: { icon: string; onClick: () => void };
  sx?: SxProps<Theme>;
  children?: ReactNode;
}

export default function ListContainer({
  title,
  loading,
  action,
  sx,
  children,
}: Props) {
  return (
    <Paper
      sx={[
        {
          px: 3,
          py: 2,
          borderRadius: 3,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="subtitle1">{title}</Typography>
        {action && (
          <IconButton
            size="small"
            onClick={action.onClick}
            sx={{ color: "text.secondary" }}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: "1.25rem" }}
            >
              {action.icon}
            </span>
          </IconButton>
        )}
      </Stack>
      <Collapse
        in={!!(children || loading)}
        timeout={loading && !children ? 0 : undefined}
        sx={{
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          "& .MuiCollapse-wrapper, & .MuiCollapse-wrapperInner": {
            minHeight: 0,
            flex: 1,
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <Divider sx={{ borderColor: "divider", my: 2 }} />
        {loading ? (
          <Stack sx={{ alignItems: "center", justifyContent: "center", py: 4 }}>
            <CircularProgress size={32} />
          </Stack>
        ) : (
          <Stack sx={{ overflowY: "auto", minHeight: 0 }}>{children}</Stack>
        )}
      </Collapse>
    </Paper>
  );
}
