import {
  type SxProps,
  type Theme,
  Avatar,
  Collapse,
  Radio,
} from "@mui/material";
import ListContainer, {
  StyledList,
  StyledListItemButton,
  StyledListItemAvatar,
  StyledListItemText,
} from "./ListContainer";
import { useState } from "react";

export interface ListItem {
  id: string;
  name: string;
  image: string;
}

interface Props {
  title: string;
  items: ListItem[];
  loading?: boolean;
  sx?: SxProps<Theme>;
  onSelect?: (id: string | null) => void;
  onRefresh?: () => void;
}

export default function SelectableListContainer({
  title,
  items,
  loading,
  sx,
  onSelect,
  onRefresh,
}: Props) {
  const [selectedServer, setSelectedServer] = useState<string | null>(null);

  const handleGuildChange = (id: string) => {
    const next = selectedServer === id ? null : id;
    setSelectedServer(next);
    onSelect?.(next);
  };

  return (
    <ListContainer
      title={title}
      loading={loading}
      action={onRefresh ? { icon: "refresh", onClick: onRefresh } : undefined}
      sx={sx}
    >
      <StyledList>
        {items.map((item) => (
          <Collapse
            key={item.id}
            in={!selectedServer || item.id === selectedServer}
          >
            <StyledListItemButton onClick={() => handleGuildChange(item.id)}>
              <StyledListItemAvatar>
                <Avatar
                  sx={{
                    width: "2rem",
                    height: "2rem",
                  }}
                  src={item.image}
                />
              </StyledListItemAvatar>
              <StyledListItemText
                primary={item.name}
                sx={
                  item.id === selectedServer
                    ? { color: "primary.main" }
                    : undefined
                }
              />
              <Radio
                size="small"
                checked={item.id === selectedServer}
                onChange={() => handleGuildChange(item.id)}
              />
            </StyledListItemButton>
          </Collapse>
        ))}
      </StyledList>
    </ListContainer>
  );
}
