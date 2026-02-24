import {
  type SxProps,
  type Theme,
  Checkbox,
  Collapse,
  Typography,
} from "@mui/material";
import ListContainer, {
  StyledList,
  StyledListItemButton,
  StyledListItemIcon,
  StyledListItemText,
} from "./ListContainer";
import { memo, useCallback, useState } from "react";

export interface Channel {
  id: string;
  name: string;
}

export type ChannelMap = Record<string, Channel[]>;

interface ChannelRowProps {
  channel: Channel;
  selected: boolean;
  onToggle: (id: string) => void;
}

const ChannelRow = memo(function ChannelRow({
  channel,
  selected,
  onToggle,
}: ChannelRowProps) {
  return (
    <StyledListItemButton
      sx={[{ py: 0, pl: 6 }, selected && { color: "primary.main" }]}
      onClick={() => onToggle(channel.id)}
    >
      <StyledListItemIcon>
        <span
          className="material-symbols-outlined"
          style={{ fontSize: "1.25rem" }}
        >
          tag
        </span>
      </StyledListItemIcon>
      <StyledListItemText primary={channel.name} />
      <Checkbox
        size="small"
        sx={{ p: 1 }}
        checked={selected}
        onClick={(e) => e.stopPropagation()}
        onChange={() => onToggle(channel.id)}
      />
    </StyledListItemButton>
  );
});

interface CategoryGroupProps {
  categoryName: string;
  channels: Channel[];
  allSelected: boolean;
  someSelected: boolean;
  collapsed: boolean;
  selectedChannels: Set<string>;
  onToggleChannel: (id: string) => void;
  onToggleCategory: (channels: Channel[]) => void;
  onToggleCollapse: (name: string) => void;
}

const CategoryGroup = memo(function CategoryGroup({
  categoryName,
  channels,
  allSelected,
  someSelected,
  collapsed,
  selectedChannels,
  onToggleChannel,
  onToggleCategory,
  onToggleCollapse,
}: CategoryGroupProps) {
  return (
    <div>
      <StyledListItemButton
        sx={[{ py: 0 }, allSelected && { color: "primary.main" }]}
        onClick={() => onToggleCollapse(categoryName)}
      >
        <StyledListItemIcon>
          <span
            className="material-symbols-outlined"
            style={{ fontSize: "1.25rem" }}
          >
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
          onChange={() => onToggleCategory(channels)}
        />
      </StyledListItemButton>
      <Collapse in={!collapsed}>
        {channels.map((channel) => (
          <ChannelRow
            key={channel.id}
            channel={channel}
            selected={selectedChannels.has(channel.id)}
            onToggle={onToggleChannel}
          />
        ))}
      </Collapse>
    </div>
  );
});

interface Props {
  title: string;
  items: ChannelMap | null;
  loading?: boolean;
  error?: string | null;
  sx?: SxProps<Theme>;
  onRefresh?: () => void;
  onSelectionChange?: (selected: Set<string>) => void;
}

export default function MultipleChoiceListContainer({
  title,
  items,
  loading,
  error,
  sx,
  onRefresh,
  onSelectionChange,
}: Props) {
  const [selectedChannels, setSelectedChannels] = useState<Set<string>>(
    new Set(),
  );
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    new Set(),
  );

  const toggleChannel = useCallback(
    (id: string) => {
      setSelectedChannels((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        onSelectionChange?.(next);
        return next;
      });
    },
    [onSelectionChange],
  );

  const toggleCategory = useCallback(
    (channels: Channel[]) => {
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
        onSelectionChange?.(next);
        return next;
      });
    },
    [onSelectionChange],
  );

  const toggleCollapse = useCallback((categoryName: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryName)) {
        next.delete(categoryName);
      } else {
        next.add(categoryName);
      }
      return next;
    });
  }, []);

  const action = onRefresh
    ? { icon: "refresh", onClick: onRefresh }
    : undefined;
  const entries = items ? Object.entries(items) : null;
  const isEmpty = entries !== null && entries.length === 0;

  if (!items || (isEmpty && !loading)) {
    return (
      <ListContainer title={title} loading={loading} action={action} sx={sx}>
        {error ? (
          <Typography
            variant="body2"
            color="error"
            sx={{ py: 2, textAlign: "center" }}
          >
            {error}
          </Typography>
        ) : isEmpty ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ py: 2, textAlign: "center" }}
          >
            No channels found
          </Typography>
        ) : null}
      </ListContainer>
    );
  }

  return (
    <ListContainer title={title} loading={loading} action={action} sx={sx}>
      <StyledList>
        {entries!.map(([categoryName, channels]) => {
          const selectedCount = channels.filter((ch) =>
            selectedChannels.has(ch.id),
          ).length;
          const allSelected = selectedCount === channels.length;
          const someSelected = selectedCount > 0 && !allSelected;
          const collapsed = collapsedCategories.has(categoryName);

          return (
            <CategoryGroup
              key={categoryName}
              categoryName={categoryName}
              channels={channels}
              allSelected={allSelected}
              someSelected={someSelected}
              collapsed={collapsed}
              selectedChannels={selectedChannels}
              onToggleChannel={toggleChannel}
              onToggleCategory={toggleCategory}
              onToggleCollapse={toggleCollapse}
            />
          );
        })}
      </StyledList>
    </ListContainer>
  );
}
