/** One-based paging for local lists and API navigation. */
export function managementPageRange(total:number,size:number,requested:number){
  const pages=Math.max(1,Math.ceil(total/size));
  const page=Math.max(1,Math.min(requested,pages));
  const start=(page-1)*size;
  const end=Math.min(page*size,total);
  return {pages,page,start,end,first:total===0?0:start+1};
}
export function managementNavState(page:number,pages:number|undefined,disabled=false,canPrevious?:boolean,canNext?:boolean){
  const atFirst=disabled||page<=1||canPrevious===false;
  const atLast=disabled||(pages!==undefined&&page>=pages)||canNext===false;
  return {atFirst,atLast,canJumpLast:pages!==undefined&&!atLast};
}
