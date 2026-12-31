import type { ReactNode } from "react";
import { Table } from "shivanya-ui";
import "./ManagementAutoTable.css";

/** Opt-in content-sized SDK table; the outer region owns horizontal scrolling. */
export function ManagementAutoTable({label,loading=false,children}:{label:string;loading?:boolean;children:ReactNode}) {
  return <div className="management-auto-table-wrap" role="region" aria-label={label} tabIndex={loading?undefined:0} aria-busy={loading||undefined}>
    <Table size="sm" density="compact" hover={!loading} className="management-auto-table" aria-hidden={loading||undefined}>{children}</Table>
  </div>;
}
