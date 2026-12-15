import { useCallback, useState } from 'react';

export function usePagination(initialLimit = 12) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(initialLimit);

  const resetPage = useCallback(() => setPage(1), []);

  return {
    page,
    limit,
    setPage,
    setLimit,
    resetPage,
  };
}
