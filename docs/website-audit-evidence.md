# Website Audit V3 evidence boundaries

Refresh samples at most 21 public HTML pages, one nonexistent URL, two canonical variants and six additional same-origin links. No external link requests, no private-route probes and no broad crawl. The browser's manual redirect response is opaque: no destination is assumed. HTML decoded size is not transfer size. Header latency is not server-only TTFB. Structured data field presence is not rich-result or eligibility certification.

Remaining work: production host redirect verification, independent eligible inventory, full link graph, mobile browser automation, server logs and uptime/cache evidence, multilingual configuration and parity, full structured-data validation, catalogue duplicate/expiry evidence and manual editorial/source/backlink review. Connect each with origin, timestamp, scope and tests before scoring. CrUX mismatched-origin data is explicitly explained, not silently substituted.
