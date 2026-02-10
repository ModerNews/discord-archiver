from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel


class Author(BaseModel):
    id: int
    name: str
    discriminator: str


class Attachment(BaseModel):
    id: int
    filename: str
    url: str
    local_path: str
    size: int
    content_type: str | None


class Reaction(BaseModel):
    emoji: str
    count: int


class Message(BaseModel):
    id: int
    author: Author
    content: str
    timestamp: datetime
    edited_timestamp: datetime | None
    attachments: list[Attachment]
    embeds: list[dict[str, Any]]
    reactions: list[Reaction]


class ChannelArchive(BaseModel):
    channel_id: int
    channel_name: str
    archived_at: datetime
    messages: list[Message]
