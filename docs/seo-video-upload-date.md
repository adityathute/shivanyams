# Video structured data — Phase 2

The optional video_details.upload_date is the original provider publication date
(YYYY-MM-DD). The Django migration 0074 adds a nullable field; it does not invent
dates, backfill from portal timestamps or alter existing video publication status.
Invalid dates and future dates are rejected by the API. Leave the field null when
the original publication day cannot be verified. Changing a video URL or provider
in the admin editor clears its old date so the new video can be verified.

The JSON transfer schema and template are generated from the serializer and
include the nullable date. Export/import supports this field. In the admin,
edit each existing video, verify the publication date from its source, save and
publish the revision. Do not enter estimated dates.

Only public playable videos with the original date, title, description and
thumbnail emit VideoObject. An embedded player uses embedUrl; direct video files
use contentUrl. Missing dates do not disable video playback or page indexing.
Google requires the original video publication date for video rich results.

Before production release, review the exact new migration in the guarded DevOps
release workflow, run the local backend and frontend suites and isolated backup
rehearsal, then verify all existing video pages with Google's Rich Results Test.
Do not request Search Console validation until the production fix is verified.
AdSense settings, ads.txt and site verification remain untouched.

Google documentation: https://developers.google.com/search/docs/appearance/structured-data/video
