"""One-time CLI helper to generate a stateless TELETHON_STRING_SESSION for the bot."""

import asyncio
import sys
from pathlib import Path

# Allow running directly from backend/ without installing as a package
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from telethon import TelegramClient
from telethon.sessions import StringSession

from app.core.config import get_settings


async def main() -> None:
    settings = get_settings()
    client = TelegramClient(
        StringSession(),
        settings.TELEGRAM_API_ID,
        settings.TELEGRAM_API_HASH,
    )
    await client.start(bot_token=settings.TELEGRAM_BOT_TOKEN)
    session_str = client.session.save()
    me = await client.get_me()
    await client.disconnect()

    print(f"Authenticated as @{me.username} (id={me.id})")
    print("\nAdd this to backend/.env:\n")
    print(f"TELETHON_STRING_SESSION={session_str}")


if __name__ == "__main__":
    asyncio.run(main())
