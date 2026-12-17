"use client";
import { useParams } from "next/navigation";
import { SubmissionPreview } from "../../../../../components/admin/SubmissionPreview";

export default function AdminSubmissionPreviewPage() {
  const {id} = useParams<{id:string}>();
  return <SubmissionPreview kind="submission" id={id} admin/>;
}
