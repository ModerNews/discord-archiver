import {
  type SxProps,
  type Theme,
  Checkbox,
  Collapse,
  Typography,
} from "@mui/material";
import ListContainer, { StyledList, StyledListItemButton, StyledListItemIcon, StyledListItemText } from "./ListContainer";
import { useState } from "react";

export interface Channel {
  id: string;
  name: string;
}

export type ChannelMap = Record<string, Channel[]>;

interface Props {
  title: string;
  items: ChannelMap | null;
  loading?: boolean;
  sx?: SxProps<Theme>;
  onRefresh?: () => void;
}

export default function MultipleChoiceListContainer({
  title,
  items,
  loading,
  sx,
  onRefresh,
}: Props) {
  const [selectedChannels, setSelectedChannels] = useState<Set<string>>(new Set())
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set())

  const toggleChannel = (id: string) => {
    setSelectedChannels((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleCategory = (channels: Channel[]) => {
    setSelectedChannels((prev) => {
      const next = new Set(prev);
      const allSelected = channels.every((ch) => prev.has(ch.id));
      for (const ch of channels) {
        if (allSelected) {
          next.delete(ch.id);
        } else {
          next.add(ch.id);
        }
      }
      return next;
    });
  };

  const toggleCollapse = (categoryName: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryName)) {
        next.delete(categoryName);
      } else {
        next.add(categoryName);
      }
      return next;
    });
  };

  const action = onRefresh ? { icon: "refresh", onClick: onRefresh } : undefined;
  const entries = items ? Object.entries(items) : null;
  const isEmpty = entries !== null && entries.length === 0;

  if (!items || (isEmpty && !loading)) {
    return (
      <ListContainer title={title} loading={loading} action={action} sx={sx}>
        {isEmpty && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: "center" }}>
            No channels found
          </Typography>
        )}
      </ListContainer>
    );
  }

  return (
    <ListContainer title={title} loading={loading} action={action} sx={sx}>
      <StyledList>
        {entries!.map(([categoryName, channels]) => {
          const selectedCount = channels.filter((ch) => selectedChannels.has(ch.id)).length;
          const allSelected = selectedCount === channels.length;
          const someSelected = selectedCount > 0 && !allSelected;
          const collapsed = collapsedCategories.has(categoryName);

          return (
            <div key={categoryName}>
              <StyledListItemButton
                sx={[
                  { py: 0 },
                  allSelected && { color: "primary.main" },
                ]}
                onClick={() => toggleCollapse(categoryName)}
              >
                <StyledListItemIcon>
                  <span className="material-symbols-outlined" style={{ fontSize: "1.25rem" }}>
                    {collapsed ? "chevron_right" : "expand_more"}
                  </span>
                </StyledListItemIcon>
                <StyledListItemText primary={categoryName} />
                <Checkbox
                  size="small"
                  sx={{ p: 1 }}
                  checked={allSelected}
                  indeterminate={someSelected}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => toggleCategory(channels)}
                />
              </StyledListItemButton>
              <Collapse in={!collapsed}>
                {channels.map((channel) => (
                  <StyledListItemButton
                    key={channel.id}
                    sx={[
                      { py: 0, pl: 6 },
                      selectedChannels.has(channel.id) && { color: "primary.main" },
                    ]}
                    onClick={() => toggleChannel(channel.id)}
                  >
                    <StyledListItemIcon>
                      <span className="material-symbols-outlined" style={{ fontSize: "1.25rem" }}>
                        tag
                      </span>
                    </StyledListItemIcon>
                    <StyledListItemText primary={channel.name} />
                    <Checkbox
                      size="small"
                      sx={{ p: 1 }}
                      checked={selectedChannels.has(channel.id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleChannel(channel.id)}
                    />
                  </StyledListItemButton>
                ))}
              </Collapse>
            </div>
          );
        })}
      </StyledList>
    </ListContainer>
  );
}
