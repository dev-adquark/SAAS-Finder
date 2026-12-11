import type { Product } from "@/lib/content/types";
import { IconStar } from "@/components/icons";

/** Editorial score, hidden when absent or not yet reviewed — scores are never invented. */
export function ScoreBadge({ product }: { product: Pick<Product, "review"> }) {
  const r = product.review.rating;
  if (typeof r !== "number" || product.review.reviewStatus === "NOT_STARTED") return null;
  return (
    <span className="rating" title="FindMy.tech editorial score — see methodology">
      <IconStar className="star" size={15} fill="currentColor" /> {r.toFixed(1)} <span className="muted tiny">/5</span>
    </span>
  );
}
