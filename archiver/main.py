from __future__ import annotations

import json
import logging
import os
import time
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

import json

import aiohttp
import asyncio
import discord
from aiohttp import web
from discord import Client

from models import Author, Attachment, Reaction, Message, ChannelArchive, TaskDefinition

discord.utils.setup_logging(level=logging.INFO)
log = logging.getLogger(__name__)

DATA_HOME = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share"))
ARCHIVE_ROOT = DATA_HOME / "discord-archiver"

DOWNLOAD_SEMAPHORE = asyncio.Semaphore(10)

USE_GATEWAY = os.environ.get("DISCORD_GATEWAY", "1") == "1"

intents = discord.Intents.none()
intents.guilds = True
intents.message_content = True

client = Client(intents=intents)


@dataclass
class ArchiveStats:
    _stream: web.StreamResponse | None = field(default=None, repr=False)
    messages: int = 0
    attachments_total: int = 0
    attachments_downloaded: int = 0
    attachments_failed: int = 0
    bytes_downloaded: int = 0
    start_time: float = field(default_factory=time.monotonic)

    @property
    def elapsed(self) -> float:
        return time.monotonic() - self.start_time

    def to_dict(self) -> dict:
        return {
            "messages": self.messages,
            "attachments_total": self.attachments_total,
            "attachments_downloaded": self.attachments_downloaded,
            "attachments_failed": self.attachments_failed,
            "bytes_downloaded": self.bytes_downloaded,
            "elapsed": round(self.elapsed, 2),
        }

    async def notify(self):
        if self._stream is not None:
            await self._stream.write(json.dumps(self.to_dict()).encode() + b"\n")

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
                    await stats.notify()
                    return
            except Exception:
                log.exception("Failed to download %s", url)
                stats.attachments_failed += 1
                await stats.notify()
                return
        log.error("Giving up on %s after %d attempts", dest.name, max_retries)
        stats.attachments_failed += 1
        await stats.notify()


async def archive_channel(channel_id: int, stats: ArchiveStats):
    channel = await client.fetch_channel(channel_id)
    if not isinstance(channel, discord.TextChannel):
        log.error("Channel %s is not a text channel (got %s)", channel_id, type(channel).__name__)
        return

    log.info("Archiving channel #%s (%s)", channel.name, channel_id)

    messages: list[Message] = []
    download_pairs: list[tuple[str, Path]] = []
    channel_dir = ARCHIVE_ROOT / str(channel_id)

    async for msg in channel.history(limit=None, oldest_first=True):
        serialized = serialize_message(msg)
        messages.append(serialized)
        for att in serialized.attachments:
            download_pairs.append((att.url, channel_dir / att.local_path))

    stats.messages += len(messages)
    stats.attachments_total += len(download_pairs)
    log.info("Fetched %d messages, %d attachments to download", len(messages), len(download_pairs))
    await stats.notify()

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


async def run_archive_task(task: TaskDefinition, stats: ArchiveStats):
    log.info("Processing archive task: %d channels", len(task.channels))
    for channel_id in task.channels:
        await archive_channel(int(channel_id), stats)
    stats.log_summary()


@web.middleware
async def cors_middleware(request: web.Request, handler):
    if request.method == "OPTIONS":
        resp = web.Response()
    else:
        resp = await handler(request)
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return resp


async def get_servers(request: web.Request) -> web.Response:
    if USE_GATEWAY:
        guilds = client.guilds
    else:
        guilds = [guild async for guild in client.fetch_guilds()]

    servers = [
        {
            "id": str(guild.id),
            "name": guild.name,
            "image": guild.icon.url if guild.icon else "",
        }
        for guild in guilds
    ]
    return web.json_response(servers)


async def get_channels(request: web.Request) -> web.Response:
    guild_id = int(request.match_info["id"])

    if USE_GATEWAY:
        guild = client.get_guild(guild_id)
    else:
        guild = await client.fetch_guild(guild_id)

    if guild is None:
        return web.json_response({"error": "Guild not found"}, status=404)

    if USE_GATEWAY:
        grouped: dict[str, list[dict]] = {}
        for category, channels in guild.by_category():
            name = category.name if category else "Uncategorized"
            tmp = [{"id": str(ch.id), "name": ch.name} for ch in channels if isinstance(ch, discord.TextChannel)]
            if tmp != []:
                grouped[name] = tmp
    else:
        fetched = await guild.fetch_channels()
        categories = {
            ch.id: ch.name for ch in fetched if isinstance(ch, discord.CategoryChannel)
        }
        grouped: dict[str, list[dict]] = defaultdict(list)
        for channel in fetched:
            if isinstance(channel, discord.CategoryChannel):
                continue
            category = categories.get(channel.category_id, "Uncategorized")
            grouped[category].append({"id": str(channel.id), "name": channel.name})

    return web.json_response(dict(grouped))


_archive_tasks: dict[str, asyncio.Task] = {}

async def post_archive(request: web.Request) -> web.StreamResponse:
    body = await request.json()
    if not isinstance(body, dict):
        return web.json_response({"error": "Request body must be a JSON object"}, status=400)
    task_def = TaskDefinition(**body)

    resp = web.StreamResponse(
        headers={
            "Content-Type": "application/x-ndjson",
            "Access-Control-Allow-Origin": "*",
        },
    )
    await resp.prepare(request)

    stats = ArchiveStats(_stream=resp)

    async def periodic_notify(interval: float = 0.5):
        try:
            while True:
                await asyncio.sleep(interval)
                await stats.notify()
        except asyncio.CancelledError:
            pass

    bg_task = asyncio.create_task(run_archive_task(task_def, stats))
    ticker = asyncio.create_task(periodic_notify())
    _archive_tasks[str(id(bg_task))] = bg_task
    try:
        await bg_task
    except ConnectionResetError:
        pass
    finally:
        ticker.cancel()
        _archive_tasks.pop(str(id(bg_task)), None)

    await resp.write_eof()
    return resp


async def get_health(request: web.Request) -> web.Response:
    return web.json_response({
        "user": str(client.user),
        "logged_in": client.user is not None,
    })


def create_app() -> web.Application:
    app = web.Application(middlewares=[cors_middleware])
    app.router.add_get("/health", get_health)
    app.router.add_get("/servers/list", get_servers)
    app.router.add_get("/servers/{id}/channels", get_channels)
    app.router.add_post("/archive", post_archive)
    return app


async def main():
    app = create_app()
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "localhost", 8080)

    async with client:
        await client.login(os.environ["DISCORD_TOKEN"])
        log.info("Logged in as %s", client.user)
        await site.start()
        log.info("HTTP server listening on http://localhost:8080")
        if USE_GATEWAY:
            await client.connect()
        else:
            await asyncio.Event().wait()


if __name__ == "__main__":
    asyncio.run(main())
