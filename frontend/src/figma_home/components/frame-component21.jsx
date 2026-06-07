/**
 * FrameComponent21 — "Лучшие предложения недели" curated grid.
 *
 * Wave 2026-06 redesign:
 *   • Uses the new `DealCard` (calm motion, EUR price, fixed "Лот",
 *     no BY/RU teaser, white-on-amber clock chip).
 *   • Renders the FIRST 9 cards by default. The admin-set
 *     `display_order` (see backend `wishlist_deals.py`) drives the
 *     top-9 selection — operator picks the order in /admin/wishlist-deals.
 *   • "Больше машин +" — expands the grid to show every curated card
 *     for the active filter. Tapping again collapses back to 9.
 *   • REMOVED the legacy tilt-parallax mouse-move effect (root cause
 *     of the "twitching" yellow icons reported on the old Card1).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Link } from "react-router-dom";
import DealCard from "./DealCard";
import { userEngagementApi } from "../../lib/api";
import useInView from "../../components/useInView";
import { useLang } from "../../i18n";
import styles from "./frame-component21.module.css";

const API = process.env.REACT_APP_BACKEND_URL || "";

const DEFAULT_VISIBLE = 9;

/**
 * Adapt a wishlist row (with cached `snapshot`) into the shape DealCard
 * expects. DealCard reads top-level fields like vin/title/year/make/model
 * /current_bid/images so we flatten the snapshot up to the root.
 */
function wishlistToCard(item) {
  const s = item?.snapshot || {};
  return {
    vin: item.vin,
    id: item.id,
    title: s.title,
    make: s.make,
    model: s.model,
    year: s.year,
    current_bid: s.current_bid,
    odometer: s.odometer,
    odometer_unit: s.odometer_unit,
    images: s.image ? [s.image] : [],
    detail_url: s.detail_url,
    auction_name: s.auction_name,
    sale_date: s.sale_date,
    lot_number: s.lot_number,
    wishlist: {
      category: item.category,
      budget: item.budget,
      week_start: item.week_start,
      note: item.note,
    },
  };
}

const FrameComponent21 = ({ className = "", budget, onCount }) => {
  const { lang } = useLang();
  const isRu = lang === "ru";

  // Engagement state (favorites + compare)
  const [favSet, setFavSet] = useState(new Set());
  const [cmpSet, setCmpSet] = useState(new Set());
  const [cmpCount, setCmpCount] = useState(0);

  // Show only DEFAULT_VISIBLE cards by default; user can expand.
  const [showAll, setShowAll] = useState(false);

  // Reset to 9 visible whenever the budget filter changes.
  useEffect(() => { setShowAll(false); }, [budget]);

  const dealsQ = useQuery({
    queryKey: ["public/wishlist-deals", { budget }],
    queryFn: async ({ signal }) => {
      const params = { week: "current", limit: 30 };
      if (budget) params.budget = budget;
      const { data } = await axios.get(`${API}/api/public/wishlist-deals`, {
        params, signal, timeout: 15000,
      });
      const list = Array.isArray(data?.data) ? data.data : [];
      return { items: list.map(wishlistToCard), raw: list };
    },
    placeholderData: (prev) => prev,
    staleTime: 60_000,
  });

  const items = dealsQ.data?.items || [];
  const total = items.length;
  const visibleItems = showAll ? items : items.slice(0, DEFAULT_VISIBLE);
  const hasMore = total > DEFAULT_VISIBLE;

  useEffect(() => {
    if (typeof onCount === "function") onCount(total);
  }, [total, onCount]);

  /* ── Engagement bootstrap ─────────────────────────────────────── */
  const loadEngagement = useCallback(async () => {
    try {
      const favs = await userEngagementApi.favorites.getMine();
      if (Array.isArray(favs)) {
        setFavSet(new Set(favs.map((f) => (f.vin || f.vehicleId || "").toUpperCase()).filter(Boolean)));
      }
    } catch {/* unauth or API down */}
    try {
      const cmp = await userEngagementApi.compare.getMine();
      const list = Array.isArray(cmp) ? cmp : (cmp?.items || []);
      const ids = list.map((c) => (c.vin || c.vehicleId || "").toUpperCase()).filter(Boolean);
      setCmpSet(new Set(ids));
      setCmpCount(ids.length);
    } catch {/* leave empty */}
  }, []);

  useEffect(() => { loadEngagement(); }, [loadEngagement]);

  const handleToggleFavorite = useCallback((vin, next) => {
    if (!vin) return;
    const v = vin.toUpperCase();
    setFavSet((prev) => {
      const ns = new Set(prev);
      if (next) ns.add(v); else ns.delete(v);
      return ns;
    });
  }, []);

  const handleToggleCompare = useCallback((vin, next) => {
    if (!vin) return;
    const v = vin.toUpperCase();
    setCmpSet((prev) => {
      const ns = new Set(prev);
      if (next) ns.add(v); else ns.delete(v);
      return ns;
    });
    setCmpCount((c) => Math.max(0, c + (next ? 1 : -1)));
  }, []);

  /* ── Loading / empty states ───────────────────────────────────── */
  const isInitialLoading = dealsQ.isLoading || (dealsQ.isFetching && !dealsQ.data);
  const showPlaceholders = items.length === 0 && isInitialLoading;
  const placeholderCount = Math.min(DEFAULT_VISIBLE, 9);
  const isEmpty = !isInitialLoading && items.length === 0;

  /* "More vehicles +" target catalog URL — preserves the active
   * budget so users land on a pre-filtered view if they jump out. */
  const catalogHref = useMemo(() => {
    const qs = new URLSearchParams();
    if (budget) {
      const m = /^(\d+)\s*-\s*(\d+)K$/i.exec(String(budget));
      if (m) {
        qs.set("price_min", String(Number(m[1]) * 1000));
        qs.set("price_max", String(Number(m[2]) * 1000));
      }
    }
    const tail = qs.toString();
    return tail ? `/catalog?${tail}` : "/catalog";
  }, [budget]);

  const [sectionRef, inView] = useInView();

  return (
    <div
      ref={sectionRef}
      className={[styles.cardsBlockWrapper, className, inView ? "is-visible" : ""].join(" ")}
    >
      <div className={styles.cardsGrid}>
        {showPlaceholders && Array.from({ length: placeholderCount }).map((_, i) => (
          <div key={`ph-${i}`} className={styles.placeholderCard} aria-hidden="true" />
        ))}

        {!showPlaceholders && visibleItems.map((v, i) => (
          <div
            key={v.vin || v.id || `card-${i}`}
            className={`${styles.cardCell} reveal reveal--fade-up`}
            style={{ animationDelay: `${(i % 9) * 60}ms` }}
          >
            <DealCard
              data={v}
              favoriteSet={favSet}
              compareSet={cmpSet}
              compareCount={cmpCount}
              onToggleFavoriteLocal={handleToggleFavorite}
              onToggleCompareLocal={handleToggleCompare}
            />
          </div>
        ))}
      </div>

      {isEmpty && (
        <div data-testid="top-deals-empty" className={styles.emptyState}>
          <div className={styles.emptyTitle}>
            {isRu ? "На этой неделе пока нет предложений" : "No curated picks for this combo yet"}
          </div>
          <div className={styles.emptyDesc}>
            {isRu
              ? "Выберите другой бюджет или просмотрите весь каталог."
              : "Pick another budget — or browse the full catalog below."}
          </div>
        </div>
      )}

      <div className={styles.moreRow}>
        {hasMore && !showAll && (
          <button
            type="button"
            className={styles.moreBtn}
            onClick={() => setShowAll(true)}
            data-testid="top-deals-show-more"
          >
            {isRu ? `Больше машин (+${total - DEFAULT_VISIBLE})` : `More vehicles (+${total - DEFAULT_VISIBLE})`}
          </button>
        )}
        {showAll && hasMore && (
          <button
            type="button"
            className={styles.moreBtnGhost}
            onClick={() => setShowAll(false)}
            data-testid="top-deals-show-less"
          >
            {isRu ? "Свернуть" : "Show less"}
          </button>
        )}
        {total > 0 && (
          <Link to={catalogHref} className={styles.catalogLink} data-testid="top-deals-catalog-link">
            {isRu ? "Перейти в каталог →" : "Open full catalog →"}
          </Link>
        )}
      </div>
    </div>
  );
};

export default FrameComponent21;
