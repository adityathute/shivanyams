import { notFound } from "next/navigation";
import { UtilityWorkspace } from "../../../../components/tools/UtilityWorkspace";
import { isUtility, titles } from "../../../../components/tools/utilities";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ utility: string }>;
}) {
  const { utility } = await params;
  return { title: isUtility(utility) ? titles[utility][0] : "Tools" };
}
export default async function Page({
  params,
}: {
  params: Promise<{ utility: string }>;
}) {
  const { utility } = await params;
  if (!isUtility(utility)) notFound();
  return <UtilityWorkspace tool={utility} />;
}
