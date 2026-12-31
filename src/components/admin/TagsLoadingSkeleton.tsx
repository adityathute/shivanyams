"use client";

import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { Select } from "shivanya-ui";

export const TAGS_PAGE_SIZE = 15;

function Bone({width="70%",height="12px"}:{width?:string;height?:string}={}){
  return <span className="admin-post-placeholder admin-tags-bone" style={{width,height}} aria-hidden="true"/>;
}

export function TagsFiltersSkeleton(){
  return <div className="admin-filters admin-tags-filters" aria-hidden="true">
    <ManagementSearch disabled placeholder="Search tags..." aria-label="Search tags"/>
    <Select size="sm" fullWidth disabled value="popular" aria-label="Sort tags" options={[{value:"popular",label:"Most used"}]} onChange={()=>{}}/>
  </div>;
}

export function TagsRowsSkeleton({readOnly=false,count=TAGS_PAGE_SIZE}:{readOnly?:boolean;count?:number}={}){
  return <div className="admin-table-wrap admin-tags-table-wrap admin-post-skeleton" role="status" aria-label="Loading tags" aria-busy="true">
    <table className="admin-post-table admin-tags-table" aria-hidden="true">
      <thead><tr><th scope="col">Tag</th><th scope="col">Posts</th>{!readOnly&&<th>Actions</th>}</tr></thead>
      <tbody>{Array.from({length:count},(_,index)=><tr key={index}>
        <td><Bone width={index%3===0?"45%":index%3===1?"72%":"58%"}/></td>
        <td><Bone width="3ch"/></td>
        {!readOnly&&<td><div className="admin-tag-actions"><button type="button" disabled>Edit</button><button type="button" disabled className="danger">Delete</button></div></td>}
      </tr>)}</tbody>
    </table>
  </div>;
}

export function TagsPaginationSkeleton(){
  return <div className="admin-table-footer admin-post-skeleton" aria-hidden="true"><span><Bone width="150px"/></span><div className="admin-pagination"><ManagementPaginationNav disabled/></div></div>;
}
