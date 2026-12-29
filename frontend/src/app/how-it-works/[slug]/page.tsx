import { notFound } from "next/navigation";

import { STAGES, getStage } from "../stages";
import StageDetail from "./stage-detail";

export function generateStaticParams() {
  return STAGES.map((stage) => ({ slug: stage.slug }));
}

export default async function HowItWorksStagePage(
  props: PageProps<"/how-it-works/[slug]">,
) {
  const { slug } = await props.params;
  const stage = getStage(slug);

  if (!stage) {
    notFound();
  }

  return <StageDetail stage={stage} />;
}
