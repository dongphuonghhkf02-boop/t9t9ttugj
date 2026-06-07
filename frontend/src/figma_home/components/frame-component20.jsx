/**
 * FrameComponent20 — "Top vehicles deals" filter row (Wave 2026-06 redesign).
 *
 * Single segmented control: BUDGET only.
 *   [ ВСЕ ] [ 10–15K ] [ 15–25K ] [ 30–50K ]                  ПРЕДЛОЖЕНИЯ – n
 *
 * The previous vehicle-type segment (motorbike / sedan / suv / pickup / van)
 * was removed per product decision — the weekly curation is hand-picked in
 * the admin panel (sorted there by VIN), and the only knob the public site
 * surfaces is BUDGET. This keeps the surface area honest with the data the
 * admin actually maintains.
 *
 * Layout language stays aligned with the rest of the site: amber border,
 * rounded pill segment, brand-amber active fill, Mazzard family.
 */
import { useEffect, useState } from "react";
import axios from "axios";
import { useLang } from "../../i18n";
import useInView from "../../components/useInView";
import styles from "./frame-component20.module.css";

const API = process.env.REACT_APP_BACKEND_URL || "";

/* Budget tiers — sent verbatim to /api/public/wishlist-deals?budget=…
 * and parsed by the catalog page if the user clicks "Больше машин +". */
const PRICE_TIERS = [
  { label: "ALL", value: null,      labelRu: "ВСЕ" },
  { label: "10-15K", value: "10-15K" },
  { label: "15-25K", value: "15-25K" },
  { label: "30-50K", value: "30-50K" },
];

const FrameComponent20 = ({ className = "", onChange, countOverride }) => {
  const { lang } = useLang();
  const isRu = lang === "ru";
  /* Default to "ALL" so first paint shows every curated card for the week. */
  const [tierValue, setTierValue] = useState(null);
  /* Fallback total when parent didn't supply countOverride (legacy usage). */
  const [count, setCount] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const { data } = await axios.get(`${API}/api/public/vehicles`, {
          params: { limit: 1 },
          signal: controller.signal,
          timeout: 15000,
        });
        const apiTotal = Number.isFinite(data?.total) ? Number(data.total) : 0;
        setCount(apiTotal);
      } catch (e) {
        if (e?.name !== "CanceledError" && e?.code !== "ERR_CANCELED") {
          setCount(0);
        }
      }
    })();
    return () => controller.abort();
  }, []);

  const countLabel = countOverride != null
    ? String(countOverride)
    : (count == null ? "—" : String(count));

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
      <div className={styles.frameParent} data-stagger="80" style={{ "--stagger-step": "120ms" }}>
        <div className={styles.frameGroup} data-stagger="80" style={{ "--stagger-step": "80ms" }}>
          {/* Budget tier segmented control */}
          <div className={styles.segment} role="tablist" aria-label={isRu ? "Ценовой диапазон" : "Price range"}>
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

        <div className={styles.proposalsBlock}>
          <div
            className={styles.proposals}
            data-testid="top-deals-proposals-count"
            aria-live="polite"
          >
            <span className={styles.proposalsLabel}>
              {isRu ? "предложения" : "proposals"}
            </span>
            <span className={styles.proposalsSep} aria-hidden="true">-</span>
            <span className={styles.proposalsCount}>{countLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FrameComponent20;
