import { useState, useEffect, useRef, useCallback } from 'react';
import { searchAddress } from '../services/nominatimService';

/**
 * Hook tìm kiếm địa chỉ:
 * - Debounce 400ms
 * - AbortController tự động hủy request cũ khi tiếp tục gõ
 * - Trả về gợi ý từ Backend Geo Service hoặc Photon OpenStreetMap
 */
export function useGeocode(debounceMs = 400) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const abortControllerRef = useRef(null);
  const timeoutRef = useRef(null);

  const performSearch = useCallback(async (searchQuery) => {
    const trimmed = String(searchQuery || '').trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      const list = await searchAddress(trimmed, {
        signal: abortControllerRef.current.signal,
        limit: 6
      });
      setResults(list || []);
      setError(null);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.warn('Search geocode error:', err);
        setResults([]);
        // Không hiện thông báo đỏ đáng sợ nếu chỉ là lỗi mạng tạm thời
        setError(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (!query || query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    timeoutRef.current = setTimeout(() => {
      performSearch(query);
    }, debounceMs);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [query, debounceMs, performSearch]);

  const clear = useCallback(() => {
    setQuery('');
    setResults([]);
    setError(null);
    setLoading(false);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return {
    query,
    setQuery,
    results,
    loading,
    error,
    clear,
    retry: () => performSearch(query)
  };
}
