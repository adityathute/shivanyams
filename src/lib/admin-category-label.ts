/** Display-only category formatting; keep canonical slug values unchanged. */
export function formatAdminCategoryLabel(value:string){
  return value.trim().replace(/[-_\s]+/g," ").split(" ").filter(Boolean).map(word=>word.charAt(0).toUpperCase()+word.slice(1).toLowerCase()).join(" ");
}
