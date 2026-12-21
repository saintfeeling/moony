// Server map: a dotted world (96 x 40 cells, 80N to 60S, plate carree) and where Roblox server cities are.
// Land is rasterised from Natural Earth 110m (public domain): one hex row per band of latitude, 1 bit per cell.
const LAND = [
  "0000007fffe0180000100000", "000022e07fe0000101fc0000", "800172f83fc000022fffff00", "8fffff563e000fe7ffffffff",
  "07ffff4e38301ffffffffffe", "0ffffe1808007bffffffffdc", "000ffe0f000213fffffff830", "000fffdf80053ffffffff820",
  "0001fffd0002fffffffff800", "0001fffe0001fffffffff800", "0001fff800039e1ffffff600", "0001fff0000325ffffffc400",
  "0000fff00002e03fffff2c00", "00007fe00003f07fffff0000", "00007e000007ffffffff8000", "00001c20000fffb9ffff0000",
  "00000c60000fffff1ffc0000", "00000e84000fffde1c700000", "000001c0001ffffc08380000", "00000040000fffe408380000",
  "0000003f000ffff804204000", "0000001fc0017ff800510000", "0000001fe0003ff000270000", "0000003ff0001fe000160800",
  "0000003ffe001fc000000600", "0000001ffe001fe000000100", "0000000ffc001fe000001000", "0000000ffc001fe800007a00",
  "00000007f8001f880000fe00", "00000007f0000f880003ff00", "00000007e0000f800003ff80", "00000007e00007000001ff80",
  "00000007c000060000018f00", "0000000f8000000000000700", "0000000e0000000000000000", "0000000e0000000000000004",
  "0000000c0000000000000000", "0000000c0000000000000000", "000000060000000000000000", "000000000000000000000000",
];
export const W = 96, H = 40;
export const landDots = () => LAND.flatMap((row, y) => [...row].flatMap((h, i) => [0, 1, 2, 3].filter((b) => (parseInt(h, 16) >> (3 - b)) & 1).map((b) => [i * 4 + b, y])));
// lat/lon -> map cells
export const project = (lat, lon) => [((lon + 180) / 360) * W, ((80 - lat) / 140) * H];

const CITY = {
  Ashburn: [39, -77.5], Washington: [38.9, -77], "New York": [40.7, -74], Secaucus: [40.8, -74.1], Chicago: [41.9, -87.6], Dallas: [32.8, -96.8], Miami: [25.8, -80.2], Atlanta: [33.7, -84.4],
  "Los Angeles": [34, -118.2], "San Jose": [37.3, -121.9], Seattle: [47.6, -122.3], Elk: [38.9, -121.3], Denver: [39.7, -105],
  Frankfurt: [50.1, 8.7], "Frankfurt am Main": [50.1, 8.7], Amsterdam: [52.4, 4.9], London: [51.5, -0.1], Paris: [48.9, 2.4], Warsaw: [52.2, 21], Madrid: [40.4, -3.7], Stockholm: [59.3, 18.1],
  Singapore: [1.35, 103.8], Tokyo: [35.7, 139.7], "Hong Kong": [22.3, 114.2], Mumbai: [19.1, 72.9], Sydney: [-33.9, 151.2], "São Paulo": [-23.5, -46.6], "Sao Paulo": [-23.5, -46.6],
};
const US_STATE = { Virginia: [38.9, -77.5], California: [36, -119.5], Texas: [32.8, -96.8], Illinois: [41.9, -87.6], Florida: [25.8, -80.2], Georgia: [33.7, -84.4], Washington: [47.6, -122.3], "New York": [40.7, -74], "New Jersey": [40.8, -74.1], Oregon: [45.5, -122.7] };
const COUNTRY = { US: [39, -98], CA: [45.5, -73.6], MX: [19.4, -99.1], GB: [51.5, -0.1], DE: [50.1, 8.7], NL: [52.4, 4.9], FR: [48.9, 2.4], PL: [52.2, 21], ES: [40.4, -3.7], SE: [59.3, 18.1], SG: [1.35, 103.8], JP: [35.7, 139.7], HK: [22.3, 114.2], IN: [19.1, 72.9], AU: [-33.9, 151.2], BR: [-23.5, -46.6], KR: [37.6, 127] };
// { country, region, city } from the region lookup -> [lat, lon], or null when it can't be placed
export const locate = (r) => (r ? CITY[r.city] || (r.country === "US" && US_STATE[r.region]) || COUNTRY[r.country] || null : null);
