from __future__ import annotations

import logging
import os
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

import aiohttp
import asyncio
import discord
from discord import Client

from models import Author, Attachment, Reaction, Message, ChannelArchive

discord.utils.setup_logging(level=logging.INFO)
log = logging.getLogger(__name__)

RUNTIME_DIR = os.environ.get("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}")
SOCKET_PATH = os.path.join(RUNTIME_DIR, "discord-archiver.sock")

DATA_HOME = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share"))
ARCHIVE_ROOT = DATA_HOME / "discord-archiver"

DOWNLOAD_SEMAPHORE = asyncio.Semaphore(10)

intents = discord.Intents.default()
intents.message_content = True

client = Client(intents=intents)


@dataclass
class ArchiveStats:
    messages: int = 0
    attachments_total: int = 0
    attachments_downloaded: int = 0
    attachments_failed: int = 0
    bytes_downloaded: int = 0
    start_time: float = field(default_factory=time.monotonic)

    @property
    def elapsed(self) -> float:
        return time.monotonic() - self.start_time

    def log_summary(self):
        log.info(
            "Archive complete: %d messages, %d/%d attachments downloaded (%d failed), "
            "%.1f MB, %.1fs elapsed",
            self.messages,
            self.attachments_downloaded,
            self.attachments_total,
            self.attachments_failed,
            self.bytes_downloaded / 1_000_000,
            self.elapsed,
        )


def serialize_message(msg: discord.Message) -> Message:
    return Message(
        id=msg.id,
        author=Author(
            id=msg.author.id,
            name=msg.author.name,
            discriminator=msg.author.discriminator,
        ),
        content=msg.content,
        timestamp=msg.created_at,
        edited_timestamp=msg.edited_at,
        attachments=[
            Attachment(
                id=att.id,
                filename=att.filename,
                url=att.url,
                local_path=f"attachments/{msg.id}/{att.filename}",
                size=att.size,
                content_type=att.content_type,
            )
            for att in msg.attachments
        ],
        embeds=[dict(embed.to_dict()) for embed in msg.embeds],
        reactions=[
            Reaction(emoji=str(r.emoji), count=r.count)
            for r in msg.reactions
        ],
    )


async def download_attachment(
    session: aiohttp.ClientSession, url: str, dest: Path, stats: ArchiveStats,
):
    max_retries = 5
    async with DOWNLOAD_SEMAPHORE:
        for attempt in range(max_retries):
            try:
                async with session.get(url) as resp:
                    if resp.status == 429:
                        retry_after = float(resp.headers.get("Retry-After", 5))
                        log.warning("Rate limited on %s, retrying after %.1fs", dest.name, retry_after)
                        await asyncio.sleep(retry_after)
                        continue
                    if resp.status in (500, 502, 503, 504):
                        delay = 2 ** attempt
                        log.warning("%s on %s, retrying in %ds", resp.status, dest.name, delay)
                        await asyncio.sleep(delay)
                        continue
                    resp.raise_for_status()
                    data = await resp.read()
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(data)
                    stats.attachments_downloaded += 1
                    stats.bytes_downloaded += len(data)
                    log.info(
                        "Downloaded %s (%d/%d)",
                        dest.name, stats.attachments_downloaded, stats.attachments_total,
                    )
                    return
            except Exception:
                log.exception("Failed to download %s", url)
                stats.attachments_failed += 1
                return
        log.error("Giving up on %s after %d attempts", dest.name, max_retries)
        stats.attachments_failed += 1


async def archive_channel(channel_id: int, limit: int | None = None):
    channel = await client.fetch_channel(channel_id)
    if not isinstance(channel, discord.TextChannel):
        log.error("Channel %s is not a text channel (got %s)", channel_id, type(channel).__name__)
        return

    log.info("Archiving channel #%s (%s), limit=%s", channel.name, channel_id, limit)

    stats = ArchiveStats()
    messages: list[Message] = []
    download_pairs: list[tuple[str, Path]] = []
    channel_dir = ARCHIVE_ROOT / str(channel_id)

    async for msg in channel.history(limit=limit, oldest_first=True):
        serialized = serialize_message(msg)
        messages.append(serialized)
        for att in serialized.attachments:
            download_pairs.append((att.url, channel_dir / att.local_path))

    stats.messages = len(messages)
    stats.attachments_total = len(download_pairs)
    log.info("Fetched %d messages, %d attachments to download", stats.messages, stats.attachments_total)

    # Download attachments in parallel
    if download_pairs:
        async with aiohttp.ClientSession() as session:
            tasks = [
                download_attachment(session, url, path, stats)
                for url, path in download_pairs
            ]
            await asyncio.gather(*tasks)

    archive = ChannelArchive(
        channel_id=channel_id,
        channel_name=channel.name,
        archived_at=datetime.now(timezone.utc),
        messages=messages,
    )

    channel_dir.mkdir(parents=True, exist_ok=True)
    json_path = channel_dir / "messages.json"
    json_path.write_text(archive.model_dump_json(indent=2))
    stats.log_summary()


async def handle_socket(reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
    while True:
        data = await reader.read(4096)
        if not data:
            break
        message = data.decode().strip()
        if not message:
            continue

        log.info("Received %r", message)

        parts = message.split()
        command = parts[0]

        if command == "archive_channel":
            channel_id = int(parts[1])
            limit = int(parts[2]) if len(parts) > 2 else None
            asyncio.create_task(archive_channel(channel_id, limit))
        else:
            log.warning("Unknown command: %s", command)

    writer.close()
    await writer.wait_closed()


async def main():
    server = await asyncio.start_unix_server(handle_socket, SOCKET_PATH)

    async with server, client:
        await client.login("")
        log.info("Logged in as %s", client.user)

        await server.serve_forever()


if __name__ == "__main__":
    asyncio.run(main())
