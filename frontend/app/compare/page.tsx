import { Comparison } from "@/components/comparison";
import { Faq } from "@/components/faq";
import { EditorialGuide } from "@/components/editorial-guide";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/structured-data";
export const metadata = pageMetadata("/compare");
export default function Page() {
  return (
    <>
      <PageSchema path="/compare" />
      <Comparison />
      <EditorialGuide topic="comparison" />
      <Faq topic="buying" />
    </>
  );
}
