export interface DiscoveredBusiness {
  id: string;
  businessName: string;
  industry: string;
  city: string;
  state: string;
  country: string;
  address: string;
  phone?: string;
  websiteUrl?: string;
  hasWebsite: boolean;
  rating?: number;
  userRatingsTotal?: number;
  readinessScoreEstimate: number;
  source: string;
}

const CITY_DISTRICTS: Record<string, string[]> = {
  // Major Commercial Metropolises & Cities
  Abuja: ['Wuse 2', 'Maitama', 'Gwarinpa', 'Garki', 'Jabi', 'Utako'],
  'FCT Abuja': ['Wuse 2', 'Maitama', 'Gwarinpa', 'Garki', 'Jabi', 'Utako'],
  Lagos: ['Lekki Phase 1', 'Ikeja', 'Victoria Island', 'Surulere', 'Yaba', 'Ikoyi'],
  Ibadan: ['Bodija', 'Ring Road', 'Dugbe', 'Jericho', 'Oluyole'],
  'Port Harcourt': ['GRA Phase 2', 'Peter Odili Road', 'Trans Amadi', 'Aba Road'],
  Kano: ['Fagge', 'Nasarawa', 'Sabon Gari', 'Tarauni', 'Bompai'],
  Kaduna: ['Barnawa', 'Kaduna North', 'Malali', 'Sabon Tasha'],
  Onitsha: ['Main Market', 'Fegge', 'Woliwo', 'Awka Road'],
  Aba: ['Ariaria', 'Asa Road', 'Faulks Road', 'Pound Road'],
  Warri: ['Effurun', 'Airport Road', 'Enerhen', 'Warri Mall'],
  Asaba: ['Nnebisi Road', 'Okpanam Road', 'GRA', 'Cable Point'],
  'Benin City': ['GRA', 'Airport Road', 'Mission Road'],
  Enugu: ['Independence Layout', 'New Haven', 'Ogui Road'],
  Owerri: ['Ikenegbu', 'Aladinma', 'Wetheral Road', 'New Owerri'],
  Uyo: ['Ewet Housing', 'Oron Road', 'Ikot Ekpene Road', 'Shelter Afrique'],
  Calabar: ['Marian Road', 'State Housing', 'Calabar Road', 'MCC Road'],
  Abeokuta: ['Ibara', 'Panseke', 'Kuto', 'Oke-Ilewo'],
  Akure: ['Alagbaka', 'Oyemekun', 'Arakale'],
  Osogbo: ['Station Road', 'Gbongan Road', 'Oja Oba', 'Alekuwodo'],
  Ilorin: ['Tanke', 'Taiwo Road', 'Fate'],
  Jos: ['Rayfield', 'Ahmadu Bello Way', 'Bukuru', 'Terminus'],
  'Ado-Ekiti': ['Fajuyi', 'Bank Road', 'Ajilosun', 'Basiri'],
  Lokoja: ['Ganaja Road', 'Muritala Mohammed Way'],
  Minna: ['Tunga', 'Bosso Road'],
  Makurdi: ['High Level', 'Wurukum'],
  Yenagoa: ['Swali', 'Amarata'],
  Abakaliki: ['Water Works Road', 'Ogoja Road'],
  Awka: ['Ziks Avenue', 'Enugu-Onitsha Expressway'],
  Sokoto: ['Sultan Abubakar Road', 'Ahmadu Bello Way'],
  Maiduguri: ['Post Office Area', 'Bama Road'],
  Gombe: ['Commercial Area', 'Ashaka Road'],
  Bauchi: ['Wunti Market', 'Yandoka Road'],
  Yola: ['Jimeta', 'Atiku Abubakar Way'],
  Katsina: ['IBB Way', 'Kano Road'],
  Lafia: ['Jos Road', 'Makurdi Road'],
  Jalingo: ['Hammaruwa Way', 'Barde Way'],
  Gusau: ['Canteen Daji', 'Sani Abacha Way'],
  'Birnin Kebbi': ['Ahmadu Bello Way', 'Haliru Abdu Road'],
  Dutse: ['Sani Abacha Way', 'Dutse Central'],
  Damaturu: ['Maiduguri Road', 'Potiskum Road'],

  // Nigerian States (All 36 States + FCT Mapping)
  Abia: ['Ariaria, Aba', 'Asa Road, Aba', 'Umuahia'],
  Adamawa: ['Jimeta, Yola', 'Atiku Abubakar Way, Yola'],
  'Akwa Ibom': ['Ewet Housing, Uyo', 'Oron Road, Uyo', 'Shelter Afrique, Uyo'],
  Anambra: ['Main Market, Onitsha', 'Awka Road, Onitsha', 'Awka', 'Nnewi'],
  Bayelsa: ['Swali, Yenagoa', 'Amarata, Yenagoa'],
  Benue: ['High Level, Makurdi', 'Wurukum, Makurdi'],
  Borno: ['Post Office Area, Maiduguri', 'Bama Road, Maiduguri'],
  'Cross River': ['Marian Road, Calabar', 'State Housing, Calabar'],
  Delta: ['Effurun, Warri', 'Airport Road, Warri', 'Nnebisi Road, Asaba'],
  Ebonyi: ['Water Works Road, Abakaliki', 'Ogoja Road, Abakaliki'],
  Edo: ['GRA, Benin City', 'Airport Road, Benin City', 'Mission Road, Benin City'],
  Ekiti: ['Fajuyi, Ado-Ekiti', 'Bank Road, Ado-Ekiti'],
  Imo: ['Ikenegbu, Owerri', 'Wetheral Road, Owerri', 'New Owerri'],
  Jigawa: ['Sani Abacha Way, Dutse', 'Dutse Central'],
  Kebbi: ['Ahmadu Bello Way, Birnin Kebbi', 'Birnin Kebbi'],
  Kogi: ['Ganaja Road, Lokoja', 'Muritala Mohammed Way, Lokoja'],
  Kwara: ['Tanke, Ilorin', 'Taiwo Road, Ilorin', 'Fate, Ilorin'],
  Nasarawa: ['Jos Road, Lafia', 'Makurdi Road, Lafia'],
  Niger: ['Tunga, Minna', 'Bosso Road, Minna'],
  Ogun: ['Ibara, Abeokuta', 'Panseke, Abeokuta', 'Oke-Ilewo, Abeokuta'],
  Ondo: ['Alagbaka, Akure', 'Oyemekun, Akure', 'Arakale, Akure'],
  Osun: ['Station Road, Osogbo', 'Gbongan Road, Osogbo', 'Alekuwodo, Osogbo'],
  Oyo: ['Bodija, Ibadan', 'Ring Road, Ibadan', 'Dugbe, Ibadan'],
  Plateau: ['Rayfield, Jos', 'Ahmadu Bello Way, Jos', 'Bukuru, Jos'],
  Rivers: ['GRA Phase 2, Port Harcourt', 'Peter Odili Road, Port Harcourt', 'Trans Amadi, Port Harcourt'],
  Taraba: ['Hammaruwa Way, Jalingo', 'Barde Way, Jalingo'],
  Yobe: ['Maiduguri Road, Damaturu', 'Potiskum Road, Damaturu'],
  Zamfara: ['Canteen Daji, Gusau', 'Sani Abacha Way, Gusau'],
};

const fetchPlacesNew = async (
  apiKey: string,
  queryText: string,
  pageToken?: string
): Promise<{ places: any[]; nextPageToken?: string }> => {
  try {
    const requestBody: any = {
      textQuery: queryText,
      pageSize: 20,
    };
    if (pageToken && pageToken.trim().length > 0) {
      requestBody.pageToken = pageToken.trim();
    }

    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,nextPageToken',
      },
      body: JSON.stringify(requestBody),
    });

    const data = (await res.json()) as any;
    if (data.places && Array.isArray(data.places)) {
      return { places: data.places, nextPageToken: data.nextPageToken || undefined };
    }
  } catch (err: any) {
    console.warn('[Veltrix Leads] Places API (New) error:', err.message);
  }
  return { places: [] };
};

const mapPlaceToBusiness = (p: any, city: string, industry: string): DiscoveredBusiness => {
  const hasWeb = Boolean(p.websiteUri && p.websiteUri.trim().length > 0);
  const name = p.displayName?.text || 'Business';
  const phone = p.internationalPhoneNumber || p.nationalPhoneNumber || undefined;

  return {
    id: p.id || String(Math.random()),
    businessName: name,
    industry: industry || 'Retail',
    city,
    state: city,
    country: 'Nigeria',
    address: p.formattedAddress || `${city}, Nigeria`,
    phone,
    websiteUrl: p.websiteUri || undefined,
    hasWebsite: hasWeb,
    rating: p.rating,
    userRatingsTotal: p.userRatingCount,
    readinessScoreEstimate: hasWeb ? 40 : 85,
    source: 'Google Places Multi-District Live API',
  };
};

export const searchGooglePlacesOrCurated = async (
  city: string,
  industry: string,
  keyword?: string,
  pageToken?: string
): Promise<{ businesses: DiscoveredBusiness[]; source: string; nextPageToken?: string }> => {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey || apiKey.trim().length <= 10) {
    return {
      businesses: [],
      source: 'Google Places API Key not configured in backend/.env',
    };
  }

  // If a specific pageToken is requested, query the specific next page
  if (pageToken && pageToken.trim().length > 0) {
    const baseQuery = `${keyword ? keyword + ' ' : ''}${industry} in ${city}, Nigeria`;
    const { places, nextPageToken } = await fetchPlacesNew(apiKey, baseQuery, pageToken);
    const mapped = places.map((p) => mapPlaceToBusiness(p, city, industry));
    return {
      businesses: mapped,
      source: 'Google Places Live API',
      nextPageToken,
    };
  }

  // Multi-District Parallel Expansion:
  // Identify commercial districts for this city
  const normalizedCity =
    Object.keys(CITY_DISTRICTS).find((c) => c.toLowerCase() === city.toLowerCase()) || city;
  const districts = CITY_DISTRICTS[normalizedCity] || [];

  // Build queries: each major commercial district + general city query
  const queriesToRun: string[] = [];
  if (districts.length > 0) {
    districts.forEach((dist) => {
      queriesToRun.push(`${keyword ? keyword + ' ' : ''}${industry} in ${dist}, ${city}, Nigeria`);
    });
  } else {
    queriesToRun.push(`${keyword ? keyword + ' ' : ''}${industry} in ${city}, Nigeria`);
  }

  // Execute queries in parallel
  const searchPromises = queriesToRun.map((q) => fetchPlacesNew(apiKey, q));
  const resultsArray = await Promise.all(searchPromises);

  // Combine and deduplicate
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const allPlaces: DiscoveredBusiness[] = [];

  for (const res of resultsArray) {
    for (const rawPlace of res.places) {
      const nameKey = (rawPlace.displayName?.text || '').trim().toLowerCase();
      if (!rawPlace.id || seenIds.has(rawPlace.id) || seenNames.has(nameKey)) {
        continue;
      }
      seenIds.add(rawPlace.id);
      seenNames.add(nameKey);
      allPlaces.push(mapPlaceToBusiness(rawPlace, city, industry));
    }
  }

  // Prioritize businesses with phone numbers and without websites (prime outreach targets)
  allPlaces.sort((a, b) => {
    if (a.phone && !b.phone) return -1;
    if (!a.phone && b.phone) return 1;
    if (!a.hasWebsite && b.hasWebsite) return -1;
    if (a.hasWebsite && !b.hasWebsite) return 1;
    return (b.rating || 0) - (a.rating || 0);
  });

  return {
    businesses: allPlaces,
    source: `Google Places Multi-District Engine (${queriesToRun.length} commercial zones scanned)`,
    nextPageToken: undefined,
  };
};
