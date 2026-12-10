// =========================================================
// MAP + PARKING — edit this file to change the Visit page map.
// =========================================================
// The map is a regular Google Maps embed (no API key). The buttons above
// it switch the map between The Library and each parking spot.
//
// How to get exact coordinates for a spot:
//   1. Open Google Maps and find the spot.
//   2. Right-click the exact place → click the numbers at the top
//      of the menu (e.g. 35.21140, -97.44950). They're now copied.
//   3. Paste them below as  lat: 35.21140, lng: -97.44950
//
// Rates come from the City of Norman's "Where to park and how to pay"
// page (normanok.gov), checked Dec 10, 2026. If the city changes them,
// change the "rate" lines here.
//
// The parking spots were placed from the Google map's street labels:
// double-check each pin once in Google Maps before launch, and ask the
// client whether The Library has any parking spaces of its own.

// The pub itself. "search" is what Google looks up, so the map shows
// The Library's own Google listing (name, rating, "Open in Maps").
const LIBRARY_SPOT = {
  name: "The Library",
  short: "The Library",
  address: "607 W Boyd St, Norman, OK 73069",
  search: "Library Bar & Grill, 607 W Boyd St, Norman, OK 73069",
  lat: 35.21140,   // north side of Boyd St, just east of Chautauqua Ave
  lng: -97.44950
};

// Parking spots: each one gets a button above the map and a card beside it.
//   short: the label on the map button
//   kind:  "street" or "lot"
//   rate:  the price line shown in bold
const PARKING = [
  {
    name: "Campus Corner street parking",
    short: "Street parking",
    kind: "street",
    lat: 35.21220,   // Buchanan Ave between Boyd St and White St
    lng: -97.44450,
    rate: "$1/hour · Mon–Sat, 8 am–9 pm"
  },
  {
    name: "Asp Avenue city lot",
    short: "Asp Ave lot",
    kind: "lot",
    lat: 35.21340,   // entrance on Asp Ave, just north of White St
    lng: -97.44400,
    rate: "50¢/hour · Mon–Sat, 8 am–9 pm"
  }
];

// One short line under the parking cards
const PARKING_PAY = "Free on Sundays and city holidays. Pay at the meter or in the ParkMobile app.";

// Shown at the bottom. Leave as "" to hide it.
const PARKING_NOTE = "";
