# File Location: shivanyams/backend/apps/portal/public_content.py
# References: shivanya-sdk v1.0.0 (sdk-v2); shivanya-auth v1.0.0 (auth-v2), read-only.
# Repository Commit: fd5f93e57b3b483e1cea84e5c9d414ecf91149b8
# Cleanup Status: Cleanup Pending
# Cleanup Info: Shared public video URL visibility pattern; three callers retain their existing regex engines. UI/SDK/custom components/CSS selectors: 0. Runtime verification pending.

"""Shared public content policy constants."""

VIDEO_HTTP_URL_PATTERN = r"^https?://[^/\s?#]+"
