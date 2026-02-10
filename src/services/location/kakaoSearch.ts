import { KAKAO_BASE_URL, KAKAO_REST_API_KEY } from '@/src/config/kakao';

// ============================================
// Kakao Local API Search Service
// Keyword search + Address search for Korean places
// ============================================

export interface KakaoSearchResult {
  name: string;
  address: string;
  roadAddress: string;
  latitude: number;
  longitude: number;
  category: string;
  phone: string;
  placeUrl: string;
}

interface KakaoKeywordDocument {
  place_name: string;
  address_name: string;
  road_address_name: string;
  x: string; // longitude
  y: string; // latitude
  category_group_code: string;
  category_group_name: string;
  category_name: string;
  phone: string;
  place_url: string;
}

interface KakaoAddressDocument {
  address_name: string;
  address_type: string;
  x: string;
  y: string;
  address?: {
    address_name: string;
    region_1depth_name: string;
    region_2depth_name: string;
    region_3depth_name: string;
  };
  road_address?: {
    address_name: string;
    building_name: string;
  };
}

const headers = {
  Authorization: `KakaoAK ${KAKAO_REST_API_KEY}`,
};

/**
 * Keyword search — "스타벅스 강남", "송파도서관" 등 장소명 검색
 */
export async function searchByKeyword(
  query: string,
  options?: { x?: number; y?: number; radius?: number; page?: number; size?: number }
): Promise<KakaoSearchResult[]> {
  const params = new URLSearchParams({
    query,
    size: String(options?.size ?? 10),
    page: String(options?.page ?? 1),
  });

  // 현재 위치 기반 정렬 (가까운 순)
  if (options?.x && options?.y) {
    params.set('x', String(options.x));
    params.set('y', String(options.y));
    params.set('sort', 'distance');
    if (options?.radius) {
      params.set('radius', String(options.radius));
    }
  }

  const response = await fetch(
    `${KAKAO_BASE_URL}/v2/local/search/keyword?${params}`,
    { headers }
  );

  if (!response.ok) {
    const errBody = await response.text();
    console.error('[Kakao] Keyword search failed:', response.status, errBody);
    return [];
  }

  const data = await response.json();
  return (data.documents as KakaoKeywordDocument[]).map(mapKeywordDoc);
}

/**
 * Address search — "서울시 송파구 송파대로 201" 등 정확한 주소 검색
 */
export async function searchByAddress(
  query: string
): Promise<KakaoSearchResult[]> {
  const params = new URLSearchParams({
    query,
    analyze_type: 'similar',
  });

  const response = await fetch(
    `${KAKAO_BASE_URL}/v2/local/search/address?${params}`,
    { headers }
  );

  if (!response.ok) {
    const errBody = await response.text();
    console.error('[Kakao] Address search failed:', response.status, errBody);
    return [];
  }

  const data = await response.json();
  return (data.documents as KakaoAddressDocument[]).map(mapAddressDoc);
}

/**
 * Combined search — keyword first, then address fallback
 * Best for search bar: handles both "송파도서관" and "서울시 송파구 송파대로 201"
 */
export async function searchPlaces(
  query: string,
  currentLocation?: { latitude: number; longitude: number }
): Promise<KakaoSearchResult[]> {
  // Try keyword search first (장소명, 건물명)
  const keywordResults = await searchByKeyword(query, {
    x: currentLocation?.longitude,
    y: currentLocation?.latitude,
    radius: 20000, // 20km
    size: 5,
  });

  if (keywordResults.length > 0) {
    return keywordResults;
  }

  // Fallback to address search (주소)
  const addressResults = await searchByAddress(query);
  return addressResults.slice(0, 5);
}

/**
 * Map keyword document to unified result
 */
function mapKeywordDoc(doc: KakaoKeywordDocument): KakaoSearchResult {
  return {
    name: doc.place_name,
    address: doc.address_name,
    roadAddress: doc.road_address_name,
    latitude: parseFloat(doc.y),
    longitude: parseFloat(doc.x),
    category: doc.category_group_name || doc.category_name,
    phone: doc.phone,
    placeUrl: doc.place_url,
  };
}

/**
 * Map address document to unified result
 */
function mapAddressDoc(doc: KakaoAddressDocument): KakaoSearchResult {
  const buildingName = doc.road_address?.building_name || '';
  return {
    name: buildingName || doc.address_name,
    address: doc.address?.address_name || doc.address_name,
    roadAddress: doc.road_address?.address_name || '',
    latitude: parseFloat(doc.y),
    longitude: parseFloat(doc.x),
    category: '',
    phone: '',
    placeUrl: '',
  };
}
