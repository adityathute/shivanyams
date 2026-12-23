/** Only report explicit missing-PK errors inside the related_posts field. */
export function missingRelationIds(response: unknown): number[] {
  if (!response || typeof response !== "object" || !("related_posts" in response)) return [];
  const ids = new Set<number>();
  function visit(value: unknown) {
    if (!value || typeof value !== "object") return;
    if ("target_post_id" in value) {
      const errors = value.target_post_id;
      for (const error of Array.isArray(errors) ? errors : [errors]) {
        if (typeof error !== "string") continue;
        const match = /^Invalid pk "(\d+)" - object does not exist\.$/.exec(error);
        const id = Number(match?.[1]);
        if (Number.isSafeInteger(id) && id > 0) ids.add(id);
      }
    }
    for (const child of Object.values(value)) visit(child);
  }
  visit(response.related_posts);
  return [...ids];
}
