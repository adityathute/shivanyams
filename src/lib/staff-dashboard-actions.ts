/** Navigation reflects effective server grants, not stored/unimplemented flags. */
export function staffDashboardActions(permissions: string[], workflowEnabled: boolean) {
  const has = (permission: string) => permissions.includes(permission);
  const websiteStatistics = has("statistics.website");
  return {
    statistics: { label: "Statistics", href: websiteStatistics ? "/staff/website-statistics" : "/staff/statistics" },
    features: [
      { label: "Statistics", href: websiteStatistics ? "/staff/website-statistics" : "/staff/statistics", kind: "statistics" },
      ...(websiteStatistics ? [{ label: "My Statistics", href: "/staff/statistics", kind: "statistics" }] : []),
      { label: "Achievements", href: "/staff/achievements", kind: "achievements" },
      { label: "My Submissions", href: "/staff/submissions", kind: "submissions" },
      ...((has("tags.view") || has("tags.manage.delegated")) ? [{label:"Tags",href:"/staff/features/tags",kind:"feature"}] : []),
      ...((has("contact.summary") || has("contact.manage.delegated")) ? [{label:"Contact Messages",href:"/staff/features/contact-messages",kind:"feature"}] : []),
      ...((has("comments.view") || has("comments.manage.delegated")) ? [{label:"Comments",href:"/staff/features/comments",kind:"feature"}] : []),
      ...((has("questions.view") || has("questions.manage.delegated")) ? [{label:"Questions",href:"/staff/features/questions",kind:"feature"}] : []),
      ...((has("reports.view") || has("reports.manage.delegated")) ? [{label:"Reports",href:"/staff/features/reports",kind:"feature"}] : []),
      ...(has("content_hub.access") ? [{label:"Content Hub",href:"/staff/content-hub",kind:"content"}] : []),
      ...(has("seo.correct") ? [{label:"SEO",href:"/staff/seo",kind:"seo"}] : []),
      ...(workflowEnabled && (has("posts.edit_own") || has("posts.edit_others"))
        ? [{ label: "Propose Revision", href: "/staff/revisions", kind: "revision" }] : []),
    ],
    create: workflowEnabled && has("posts.create"),
    import: workflowEnabled && has("posts.import"),
  };
}

export function staffFirstName(displayName: string) {
  const first = displayName.trim().split(/\s+/)[0] || "";
  return first ? first.charAt(0).toLocaleUpperCase() + first.slice(1) : "";
}

export function staffGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
