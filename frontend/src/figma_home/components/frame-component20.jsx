/**
 * FrameComponent20 — "Подборка недели" filter row (Wave 2026-06 redesign).
 *
 * Sits BELOW the new VehicleDeals1 editorial header (which now owns the
 * stats "18 / 9 / Каждый понедельник"). This row only handles user input:
 *
 *   ── ФИЛЬТР ПО БЮДЖЕТУ      [ ВСЕ ] [ 10-15K ] [ 15-25K ] [ 30-50K ]
 *
 * The category chip-bar (motorbike / sedan / suv / pickup / van) was
 * removed in the previous wave — the homepage block is BUDGET-only now.
 */
import { useState } from "react";
import { useLang } from "../../i18n";
import useInView from "../../components/useInView";
import styles from "./frame-component20.module.css";

/* Budget tiers — sent verbatim to /api/public/wishlist-deals?budget=… */
const PRICE_TIERS = [
  { label: "ALL",    value: null,     labelRu: "ВСЕ" },
  { label: "10-15K", value: "10-15K" },
  { label: "15-25K", value: "15-25K" },
  { label: "30-50K", value: "30-50K" },
];

const FrameComponent20 = ({ className = "", onChange }) => {
  const { lang } = useLang();
  const isRu = lang === "ru";
  const [tierValue, setTierValue] = useState(null);
  const [rowRef, rowInView] = useInView();

  const selectTier = (value) => {
    setTierValue(value);
    if (typeof onChange === "function") onChange({ budget: value });
  };

  return (
    <section
      ref={rowRef}
      className={[styles.frameWrapper, className, rowInView ? "is-visible" : ""].join(" ")}
    >
      <div className={styles.row}>
        {/* Filter eyebrow on the left — same dash-pattern as the section header */}
        <div className={styles.filterEyebrow}>
          <span className={styles.eyebrowDash} aria-hidden="true" />
          <span className={styles.eyebrowText}>
            {isRu ? "Фильтр по бюджету" : "Filter by budget"}
          </span>
        </div>

        {/* Budget pills — solid amber when active */}
        <div className={styles.tiers} role="tablist" aria-label={isRu ? "Ценовой диапазон" : "Price range"}>
          {PRICE_TIERS.map((p) => {
            const display = (isRu && p.labelRu) ? p.labelRu : p.label;
            const isActive = tierValue === p.value;
            return (
              <button
                key={p.label}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`top-deals-tier-${p.label}`}
                className={`${styles.tierBtn} ${isActive ? styles.tierBtnActive : ""}`}
                onClick={() => selectTier(p.value)}
              >
                {display}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FrameComponent20;
