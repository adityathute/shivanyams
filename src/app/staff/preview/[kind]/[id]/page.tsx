"use client";
import { useParams } from "next/navigation";
import { SubmissionPreview } from "../../../../../components/admin/SubmissionPreview";

export default function StaffPreviewPage() {
  const {kind,id} = useParams<{kind:string;id:string}>();
  return <SubmissionPreview kind={kind} id={id}/>;
}
