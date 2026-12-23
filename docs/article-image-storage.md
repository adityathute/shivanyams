# Editorial image uploads

Admin and staff use a file picker for featured images and guide step/image/gallery items.
Existing URL values remain in the post document for compatibility. Saving a post or
staff submission is still a separate action. No schema migration is needed.

The browser converts JPEG/PNG/WebP up to 10 MiB to WebP (max edge 1600 px,
max transmitted file 384 KiB). The API validates and re-encodes uploaded bytes
(max 512 KiB input, max 4 megapixels, still images only) and stores at most 256 KiB
per optimized file. Original files and metadata are not retained. Files are named
by SHA-256 and deduplicated. The shared directory quota is 512 MiB. Uploads require
admin or active category editor access; normal save/review permissions are unchanged.

**Public media:** Upload only images intended for public viewing. A file URL becomes
publicly readable when uploaded, including before the post is published. Do not
upload customer documents or sensitive screenshots. Removing/replacing an image
removes only its reference; older files remain to preserve post versions and drafts.
Do not delete files without auditing all live posts, revisions and submissions.
A crashed writer may leave a .upload-lock directory or .image-* temporary file;
remove these only after confirming no upload process is running.

## Local
Install backend requirements (Pillow is new), restart Django, and rebuild Next.js.
The default directory is ~/.local/share/shivanyams/article-images (outside Git).
The frontend API base must be the reachable public API URL for the environment.
Local HTTP loopback image URLs work for local testing; do not import local image
URLs to production. Transfer image files and replace local URLs with public URLs
when moving test data across environments.

## Production (required before enabling editor uploads)
Mount a persistent writable volume outside application code, e.g.
 /var/lib/shivanyams/article-images inside the backend container, and set
PORTAL_ARTICLE_IMAGE_DIR to that absolute path. Use UID/GID 10001 for the existing
non-root backend service. Configure the public API base with HTTPS, permit at
least 544 KiB multipart bodies at the upload endpoint, and preserve public
GET access at /api/v1/portal/article-images/<sha256>.webp.
Include this directory in backups; it is not included in existing JSON exports.
For higher traffic, serve this exact immutable WebP route directly through
Nginx/CDN with the same filename restrictions, content type and cache headers.
Never expose the storage directory as a browsable tree. Volume, proxy and
backup wiring must be tested before production deployment.
