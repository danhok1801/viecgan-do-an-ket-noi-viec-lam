async function testNominatim() {
  try {
    const q = '54 triều khúc';
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ViecGanApp/1.0 (contact@viecgan.vn)' }
    });
    const data = await res.json();
    console.log('Nominatim search result for 54 triều khúc:', data);
  } catch (err) {
    console.error('Nominatim error:', err);
  }
}
testNominatim();
