import { useSearchParams } from "react-router-dom";

// List filters live in the URL, so a filtered view can be bookmarked and Back works.
export function useFilters(defaults = {}) {
  const [params, setParams] = useSearchParams();
  const filters = { ...defaults, ...Object.fromEntries(params) };
  const page = Number(filters.page || 1);

  function set(patch) {
    const next = { ...filters, ...patch };
    if (!("page" in patch)) next.page = 1; // a new filter starts from the first page
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v !== "" && v != null && v !== 1)), {
      replace: true,
    });
  }
  return { filters, page, set };
}
