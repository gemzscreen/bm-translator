/* BM Translator - sign gallery: simplified drawings (not the official artwork) with meaning, place and what to do.
   One line per sign: S(id, group, malay, english, drawing, "where you see it", "what to do"). */
(function (root) {
  "use strict";
  var K = "#141414", R = "#c8102e", Y = "#ffc60b", B = "#0a4ea2", G = "#0b7a3b", O = "#f58220", W = "#fff";
  function svg(x) { return '<svg class="sg" viewBox="0 0 100 100" aria-hidden="true">' + x + "</svg>"; }
  function f(d, c) { return '<path d="' + d + '" fill="' + (c || K) + '"/>'; }
  function l(d, w, c) { return '<path d="' + d + '" fill="none" stroke="' + (c || K) + '" stroke-width="' + (w || 6) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function c(x, y, r, col) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (col || K) + '"/>'; }
  function at(x, y, s, g) { return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + g + "</g>"; }
  function man(x, y, s, col) { return at(x, y, s, c(0, -16, 5, col) + f("M-7-9H7V6H4V21H1V7H-1V21H-4V6H-7Z", col)); }
  function woman(x, y, s, col) { return at(x, y, s, c(0, -16, 5, col) + f("M-4-9H4L10 8H4V21H1V8H-1V21H-4V8H-10Z", col)); }
  function walker(x, y, s, col) { return at(x, y, s, c(1, -17, 5, col) + l("M0-9V4M0 4 8 19M0 4-7 19M0-7 9 0M0-7-8 1", 5, col)); }
  function text(t, y, size, col, max) {
    var w = Math.min(max || 80, t.length * size * 0.68);
    return '<text x="50" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="900" fill="' + (col || K) + '" textLength="' + w.toFixed(1) + '" lengthAdjust="spacingAndGlyphs">' + t + "</text>";
  }
  // sign shapes
  function tri(x) { return svg('<path d="M50 11 93 85H7Z" fill="#fff" stroke="' + R + '" stroke-width="9" stroke-linejoin="round"/>' + x); }
  function ring(x) { return svg('<circle cx="50" cy="50" r="41" fill="#fff" stroke="' + R + '" stroke-width="9"/>' + x); }
  function ban(x) { return svg('<circle cx="50" cy="50" r="41" fill="#fff"/>' + x + '<circle cx="50" cy="50" r="41" fill="none" stroke="' + R + '" stroke-width="9"/><path d="M21 21 79 79" stroke="' + R + '" stroke-width="8"/>'); }
  function blue(x) { return svg(c(50, 50, 45, B) + x); }
  function info(x, col) { return svg('<rect x="8" y="8" width="84" height="84" rx="9" fill="' + (col || B) + '"/>' + x); }
  function warn(x) { return svg('<path d="M50 11 93 85H7Z" fill="' + Y + '" stroke="' + K + '" stroke-width="7" stroke-linejoin="round"/>' + x); }
  function plate(lines, bg, col) {
    lines = lines.split("|"); var n = lines.length, size = n > 2 ? 14 : n > 1 ? 18 : 22, h = n * (size + 5) + 18, top = 50 - h / 2;
    return svg('<rect x="3" y="' + top + '" width="94" height="' + h + '" rx="7" fill="' + (bg || Y) + '" stroke="' + (bg === R || bg === B || bg === G ? W : K) + '" stroke-width="3"/>' +
      lines.map(function (t, i) { return text(t, top + 9 + (i + 1) * (size + 5) - 6, size, col || (bg === R || bg === B || bg === G ? W : K), 82); }).join(""));
  }
  function roadPaint(t) { return svg(f("M24 8H76L98 92H2Z", "#4a4a4a") + l("M27 14 9 88M73 14 91 88", 2.5, W) + text(t, 62, 20, W, 62)); }
  var car = function (x, y, s, col) { return at(x, y, s, f("M-14 4V-3L-10-5-7-12H7L10-5 14-3V4Z", col) + c(-8, 5, 3.6, col) + c(8, 5, 3.6, col)); };
  var lorry = f("M20 34H56V62H20ZM59 42H71L80 52V62H59Z") + c(32, 65, 6) + c(68, 65, 6);
  var flame = "M50 24C52 38 68 44 68 60A18 18 0 0 1 32 60C32 52 37 48 39 41 42 46 44 48 46 48 49 41 46 32 50 24Z";

  var GROUPS = [["warn", "Road warnings"], ["rule", "Road rules"], ["guide", "Road information"], ["work", "Road works"], ["site", "Site safety"], ["public", "Buildings"]];
  var L = [];
  function S(id, g, ms, en, d, where, act) { L.push({ id: id, g: g, ms: ms, en: en, svg: d, where: where, act: act }); }

  /* road warnings: red triangle */
  S("awas", "warn", "awas", "caution / beware", tri(l("M50 36V58", 9) + c(50, 71, 5)), "Any road with a hazard ahead.", "Slow down and look for the danger.");
  S("bonggol", "warn", "bonggol", "hump", tri(l("M27 71H36C43 71 43 54 50 54S57 71 64 71H73", 6)), "Housing areas, schools, mosques and hospitals.", "Slow right down before the hump.");
  S("simpang-tiga", "warn", "simpang tiga", "T-junction", tri(l("M50 74V50M34 50H66", 8)), "Before a road that ends at another road.", "Slow down and be ready to give way.");
  S("simpang-empat", "warn", "simpang empat", "crossroads", tri(l("M50 74V38M34 57H66", 8)), "Before two roads that cross.", "Slow down and look both ways.");
  S("bulatan", "warn", "bulatan di hadapan", "roundabout ahead", tri(l("M42 50A12 12 0 0 1 60 54M62 63A12 12 0 0 1 46 71M39 66A12 12 0 0 1 40 53", 5) + f("M57 47 67 55 56 60Z") + f("M50 65 48 77 39 69Z") + f("M35 57 41 46 46 57Z")), "Before a roundabout.", "Slow down and give way to vehicles already in it.");
  S("selekoh", "warn", "selekoh", "bend / corner", tri(l("M42 74V58Q42 50 52 50H58", 7) + f("M57 40 70 50 57 60Z")), "Before a bend. The arrow shows which way it turns.", "Brake before the bend, not in it. Do not overtake.");
  S("berliku", "warn", "jalan berliku", "winding road", tri(l("M46 75C46 64 58 64 56 55 54 48 46 50 49 42", 7) + f("M41 45 51 32 58 46Z")), "Hilly and jungle roads.", "Keep your speed low through all the bends.");
  S("sempit", "warn", "jalan sempit", "narrow road", tri(l("M35 75V65L44 56V42M65 75V65L56 56V42", 6)), "Where the road gets narrower.", "Slow down and watch for vehicles coming the other way.");
  S("jambatan-sempit", "warn", "jambatan sempit", "narrow bridge", tri(l("M33 75 42 68V48L36 42M67 75 58 68V48L64 42", 6)), "Before a small bridge.", "Let the other vehicle clear the bridge first if there is no room.");
  S("licin", "warn", "jalan licin", "slippery road", tri(car(50, 50, 0.95) + l("M42 60C36 66 48 69 40 77M59 60C53 66 65 69 57 77", 4)), "Places that become slippery when it rains.", "Slow down. Do not brake or turn suddenly.");
  S("lampu", "warn", "lampu isyarat di hadapan", "traffic lights ahead", tri('<rect x="40" y="35" width="20" height="42" rx="5" fill="' + K + '"/>' + c(50, 43, 5, R) + c(50, 56, 5, Y) + c(50, 69, 5, "#1fa35c")), "Before traffic lights you cannot see yet.", "Be ready to stop.");
  S("dua-hala", "warn", "jalan dua hala", "two-way traffic", tri(l("M41 73V55M59 47V66", 6) + f("M33 56 41 43 49 56Z") + f("M51 63 59 76 67 63Z")), "Where a one-way road becomes two-way.", "Keep left. Vehicles will come towards you.");
  S("sekolah", "warn", "kanak-kanak melintas", "children crossing", tri(walker(41, 60, 0.75) + walker(60, 62, 0.62)), "Near schools and playgrounds.", "Slow down and be ready to stop.");
  S("pejalan-kaki", "warn", "lintasan pejalan kaki", "pedestrian crossing", tri(walker(50, 53, 0.72) + f("M32 71H39L36 79H28ZM45 71H52L51 79H43ZM58 71H65L68 79H60Z")), "Before a zebra crossing.", "Stop for people who are crossing.");
  S("binatang", "warn", "binatang melintas", "animals crossing", tri(f("M31 53H58L64 46 72 50 70 56 64 57 62 62V75H57V65H40V75H35V62L31 60Z") + l("M66 46 70 40M62 46 60 40", 3)), "Rural roads. Buffalo, cows, dogs and monkeys.", "Slow down, above all at night.");
  S("batu-jatuh", "warn", "batu jatuh", "falling rocks", tri(f("M29 77V47L38 52 41 62 50 77Z") + c(52, 51, 4.5) + c(61, 62, 5) + c(56, 73, 3.8)), "Beside steep slopes, above all after rain.", "Do not stop here. Watch for rocks on the road.");
  S("tanah-runtuh", "warn", "kawasan tanah runtuh", "landslide area", plate("AWAS|TANAH RUNTUH"), "Hill roads after heavy rain.", "Drive on without stopping, and turn back if the road is broken.");
  S("banjir", "warn", "kawasan banjir", "flood area", plate("AWAS|KAWASAN BANJIR"), "Low roads that flood in the wet season.", "Do not drive into water when you cannot see the road.");
  S("kemalangan", "warn", "kawasan kerap kemalangan", "accident-prone area", plate("KAWASAN|KERAP|KEMALANGAN"), "Stretches of road with many past accidents.", "Slow down and do not overtake.");

  /* road rules */
  S("berhenti", "rule", "berhenti", "stop", svg('<path d="M33 7H67L93 33V67L67 93H33L7 67V33Z" fill="' + R + '"/><path d="M35 12H65L88 35V65L65 88H35L12 65V35Z" fill="none" stroke="#fff" stroke-width="2.5"/>' + text("BERHENTI", 56, 16, W, 70)), "Junctions, site gates and checkpoints.", "Stop fully at the line, look, then go when it is clear.");
  S("beri-laluan", "rule", "beri laluan", "give way", svg('<path d="M50 88 93 14H7Z" fill="#fff" stroke="' + R + '" stroke-width="9" stroke-linejoin="round"/>' + text("BERI", 35, 12, K, 30) + text("LALUAN", 48, 11, K, 36)), "Junctions and roundabouts.", "Let vehicles on the other road go first.");
  S("dilarang-masuk", "rule", "dilarang masuk", "no entry", svg(c(50, 50, 45, R) + f("M20 42H80V58H20Z", W)), "The wrong end of a one-way road, and private gates.", "Do not go in. Find another way.");
  S("had-laju", "rule", "had laju", "speed limit", ring(text("50", 64, 40, K, 52)), "All roads. The number is in km an hour.", "Do not drive faster than the number.");
  S("had-tinggi", "rule", "had tinggi", "height limit", ring(text("4.5m", 58, 22, K, 48) + f("M42 22H58L50 32ZM42 78H58L50 68Z")), "Bridges, car parks and site gates.", "Check the height of the lorry and its load first.");
  S("had-berat", "rule", "had berat", "weight limit", ring(text("10t", 62, 32, K, 46)), "Small bridges and culverts.", "Check lorry and crane weight before you send them.");
  S("had-lebar", "rule", "had lebar", "width limit", ring(text("2.5m", 57, 20, K, 38) + f("M18 42V58L28 50ZM82 42V58L72 50Z")), "Narrow bridges and gates.", "Wide loads must use another road.");
  S("no-parking", "rule", "dilarang meletak kenderaan", "no parking", svg(c(50, 50, 41, B) + '<circle cx="50" cy="50" r="41" fill="none" stroke="' + R + '" stroke-width="9"/><path d="M21 21 79 79" stroke="' + R + '" stroke-width="9"/>'), "Shops, offices, gates and roadsides.", "Do not park here. Your car can be clamped or towed.");
  S("no-stopping", "rule", "dilarang berhenti", "no stopping", svg(c(50, 50, 41, B) + '<circle cx="50" cy="50" r="41" fill="none" stroke="' + R + '" stroke-width="9"/><path d="M21 21 79 79M79 21 21 79" stroke="' + R + '" stroke-width="9"/>'), "Busy roads and junctions.", "Do not stop, even to drop someone off.");
  S("no-overtaking", "rule", "dilarang memotong", "no overtaking", ring(car(35, 53, 0.92, R) + car(65, 53, 0.92)), "Bends, bridges and narrow roads.", "Stay behind the vehicle in front.");
  S("no-uturn", "rule", "dilarang pusingan u", "no U-turn", ban(l("M61 72V46A11 11 0 0 0 39 46V57", 8) + f("M28 55H50L39 70Z")), "Junctions and road dividers.", "Go on to the next roundabout and turn there.");
  S("no-left", "rule", "dilarang belok kiri", "no left turn", ban(l("M60 74V48H44", 8) + f("M46 35V61L28 48Z")), "Junctions.", "Go straight or turn the other way.");
  S("no-right", "rule", "dilarang belok kanan", "no right turn", ban(l("M40 74V48H56", 8) + f("M54 35V61L72 48Z")), "Junctions.", "Go straight or turn the other way.");
  S("no-horn", "rule", "dilarang membunyikan hon", "no horn", ban(f("M26 43H40L62 30V70L40 57H26Z") + l("M69 42V58", 5)), "Near hospitals, schools and mosques.", "Do not sound your horn.");
  S("no-lorry", "rule", "kenderaan berat dilarang masuk", "no entry for heavy vehicles", ring(lorry), "Housing roads and some town roads.", "Lorries must use another road. Plan deliveries for this.");
  S("perlahan", "rule", "perlahan", "slow down", roadPaint("PERLAHAN"), "Painted on the road before schools, humps and bends.", "Take your foot off the pedal and slow down.");
  S("kurangkan-laju", "rule", "kurangkan laju", "reduce speed", plate("KURANGKAN|LAJU"), "Before bends, schools and road works.", "Slow down now.");

  /* road information */
  S("sehala", "guide", "jalan sehala", "one-way road", info(l("M50 78V38", 11, W) + f("M30 44H70L50 18Z", W)), "Town streets.", "Drive only the way the arrow points.");
  S("ikut-kiri", "guide", "ikut kiri", "keep left", blue(l("M66 34 40 60", 11, W) + f("M27 73 30 45 55 70Z", W)), "Road dividers and islands.", "Pass on the left side of the sign.");
  S("terus", "guide", "terus ke hadapan", "straight ahead", blue(l("M50 76V42", 11, W) + f("M31 47H69L50 20Z", W)), "Junctions where you may not turn.", "Go straight on.");
  S("parking", "guide", "tempat letak kereta", "car park", info(text("P", 74, 66, W, 44)), "Shops, offices and hospitals.", "You may park here. Look for a sign about payment.");
  S("hospital", "guide", "hospital", "hospital", info(text("H", 74, 66, W, 48)), "Roads near a hospital.", "Drive quietly and keep the road clear for ambulances.");
  S("bas", "guide", "perhentian bas", "bus stop", info('<rect x="24" y="24" width="52" height="46" rx="7" fill="#fff"/>' + f("M30 32H70V49H30Z", B) + c(34, 60, 4, B) + c(66, 60, 4, B) + f("M30 70H40V78H30ZM60 70H70V78H60Z", W)), "Main roads.", "Do not park in front of it.");
  S("minyak", "guide", "stesen minyak", "petrol station", info(f("M28 24H56V78H28Z", W) + f("M34 31H50V44H34Z", B) + l("M58 52H63V66A5 5 0 0 0 73 66V42L64 32", 5, W)), "Highways and towns.", "Fill up here before a long drive.");
  S("mati", "guide", "jalan mati", "dead end / no through road", info(f("M44 34H56V80H44Z", W) + f("M26 22H74V35H26Z", R)), "Side roads (simpang).", "You cannot drive through. Turn back unless you live or work there.");
  S("jalan-keluar", "guide", "keluar", "exit / go out", plate("KELUAR", B), "Highways, car parks and buildings.", "Follow it to get out.");
  S("sekatan", "guide", "sekatan jalan raya", "roadblock", plate("BERHENTI|SEKATAN|JALAN RAYA", R), "Police checks, often at night.", "Slow down, open the window and have your licence and IC ready.");

  /* road works */
  S("kerja-jalan", "work", "kerja jalan raya di hadapan", "road works ahead", tri(c(47, 41, 5) + l("M45 48 41 60M41 60 49 74M41 60 34 74M44 51 55 58M50 62 63 52", 5) + f("M56 77C58 66 70 66 74 77Z")), "Before road repairs.", "Slow down and watch for workers and machines.");
  S("lencongan", "work", "lencongan", "diversion / detour", plate("LENCONGAN", O), "Where a road is closed for works.", "Follow the arrows around the works.");
  S("jalan-tutup", "work", "jalan tutup", "road closed", plate("JALAN|DITUTUP", R), "At the start of a closed road.", "Do not pass. Look for the lencongan sign.");
  S("harap-maaf", "work", "harap maaf atas segala kesulitan", "sorry for the inconvenience", plate("HARAP MAAF|ATAS SEGALA|KESULITAN", O), "Road works and building renovation.", "Nothing to do. It is an apology from the contractor.");
  S("lori-keluar", "work", "lori keluar masuk", "lorries entering and leaving", plate("AWAS|LORI KELUAR|MASUK", O), "Next to a construction site gate.", "Slow down and give lorries room.");
  S("bahu-lembut", "work", "bahu jalan lembut", "soft shoulder", plate("BAHU JALAN|LEMBUT", O), "New or repaired roads.", "Keep your wheels on the hard road.");

  /* site safety: blue = you must, red ring = do not, yellow = danger, green = safe */
  S("topi", "site", "pakai topi keselamatan", "wear a safety helmet", blue(f("M24 56A26 24 0 0 1 76 56ZM18 58H82V65H18Z", W) + l("M50 34V46", 5, B)), "Site entrances.", "Put on your helmet before you go in.");
  S("kasut", "site", "pakai kasut keselamatan", "wear safety shoes", blue(f("M32 24H52V46L74 58C79 61 79 66 79 72H32Z", W) + f("M32 74H79V79H32Z", W)), "Site entrances and workshops.", "Closed safety shoes only. No slippers.");
  S("goggles", "site", "pakai kaca mata keselamatan", "wear safety goggles", blue('<rect x="20" y="40" width="26" height="21" rx="8" fill="#fff"/><rect x="54" y="40" width="26" height="21" rx="8" fill="#fff"/>' + l("M46 48Q50 44 54 48", 5, W)), "Cutting, grinding and chipping areas.", "Protect your eyes before you start.");
  S("sarung-tangan", "site", "pakai sarung tangan", "wear gloves", blue(f("M36 80V56L26 44C24 38 30 35 34 39L40 46V26C40 21 47 21 47 26V42H49V21C49 16 56 16 56 21V42H58V25C58 20 65 20 65 25V44H67V32C67 27 73 27 73 32V58L66 70V80Z", W)), "Handling steel, blocks and chemicals.", "Put on gloves.");
  S("telinga", "site", "pakai pelindung telinga", "wear ear protection", blue(c(50, 53, 17, W) + l("M27 52A23 25 0 0 1 73 52", 5, W) + '<rect x="21" y="46" width="13" height="21" rx="5" fill="#fff"/><rect x="66" y="46" width="13" height="21" rx="5" fill="#fff"/>'), "Near generators, piling and breakers.", "Put on ear muffs or plugs.");
  S("abah", "site", "pakai abah-abah keselamatan", "wear a safety harness", blue(man(50, 54, 1.3, W) + l("M43 43 57 60M57 43 43 60", 3, B) + l("M57 44 72 22", 4, W)), "Scaffolding, roofs and work at height.", "Wear the harness and hook it on.");
  S("tiada-kebenaran", "site", "dilarang masuk tanpa kebenaran", "no entry without permission", ban(man(50, 52, 1.3)), "Site gates and plant rooms.", "Report to the guard or site office first.");
  S("merokok", "site", "dilarang merokok", "no smoking", ban(f("M22 52H62V61H22ZM65 52H70V61H65ZM73 52H78V61H73Z") + l("M68 45C68 38 76 40 75 31", 3.5)), "Offices, hospitals, fuel stores and most public buildings.", "Do not smoke here. There are fines.");
  S("sentuh", "site", "jangan sentuh", "do not touch", ban(f("M40 76V58L32 48C31 43 36 41 39 44L44 50V28C44 23 51 23 51 28V46L68 50C71 51 71 54 70 58L66 76Z")), "Electrical panels, wet paint and displays.", "Keep your hands off.");
  S("gambar", "site", "dilarang mengambil gambar", "no photography", ban(f("M24 38H36L41 31H59L64 38H76V68H24Z") + c(50, 53, 10, W) + c(50, 53, 6)), "Government, security and some project sites.", "Ask for permission before you take site photos.");
  S("bahaya", "site", "bahaya", "danger", plate("BAHAYA", R), "Anywhere with a serious risk.", "Keep away unless you are trained and allowed.");
  S("voltan", "site", "bahaya voltan tinggi", "danger, high voltage", warn(f("M55 30 37 58H48L43 78 64 50H52Z")), "Substations, panels and overhead lines.", "Do not open or touch. It can kill.");
  S("terbakar", "site", "mudah terbakar", "flammable", warn(at(10, 20, 0.8, f(flame) + f("M34 74H66V79H34Z"))), "Fuel, paint, thinner and gas stores.", "No smoking, sparks or hot work near it.");
  S("beracun", "site", "beracun", "poisonous", warn(c(50, 50, 11) + f("M44 58H56V66H44Z") + c(46, 50, 2.8, Y) + c(54, 50, 2.8, Y) + l("M34 68 66 78M66 68 34 78", 4)), "Chemicals and pest control.", "Do not drink, touch or breathe it in.");
  S("lantai-licin", "site", "awas lantai licin", "caution, wet floor", warn(c(56, 42, 5) + l("M52 49 45 60M45 60 60 66M45 60 38 70M51 50 63 53M50 51 38 48", 4.5) + l("M30 78H70", 4)), "Lobbies, toilets and corridors after cleaning or rain.", "Walk slowly.");
  S("beban", "site", "awas beban tergantung", "caution, suspended load", warn(l("M50 33V45M50 45 38 57M50 45 62 57", 3.5) + f("M35 57H65V71H35Z")), "Under cranes and hoists.", "Never stand or walk under the load.");
  S("jatuh", "site", "awas batu atau alat jatuh", "caution, falling objects", warn(f("M46 34H56V42H46ZM39 47 46 45 48 52 41 54Z") + c(56, 52, 3.5) + man(50, 68, 0.52)), "Below scaffolding and roof work.", "Wear your helmet and use the covered way.");
  S("lubang", "site", "awas lubang", "caution, hole", warn(c(43, 42, 5) + l("M44 49 48 60M48 60 40 68M48 60 58 66M45 51 56 48", 4.5) + f("M27 74H45V80H27ZM62 74H74V80H62Z")), "Excavations, manholes and floor openings.", "Keep back from the edge. Cover or fence it.");
  S("kecemasan", "site", "keluar kecemasan", "emergency exit", info(walker(40, 53, 1.25, W) + f("M62 22H82V80H62ZM66 27V75H78V27Z", W), G), "Corridors, halls and stairs.", "Use this way out in a fire. Keep it clear.");
  S("cemas", "site", "pertolongan cemas", "first aid", info(f("M40 20H60V40H80V60H60V80H40V60H20V40H40Z", W), G), "Site offices and public buildings.", "Go here for a first aid box or a first aider.");
  S("berkumpul", "site", "tempat berkumpul", "assembly point", info(man(50, 52, 0.85, W) + man(34, 56, 0.62, W) + man(66, 56, 0.62, W) + f("M32 32H18L24 26 12 14 15 11 27 23 32 18ZM68 32H82L76 26 88 14 85 11 73 23 68 18ZM32 76V88L27 84 18 92 14 88 22 80 18 76ZM68 76V88L73 84 82 92 86 88 78 80 82 76Z", W), G), "Open ground near a building or site office.", "Walk here when the alarm sounds, and wait to be counted.");
  S("pemadam", "site", "alat pemadam api", "fire extinguisher", info('<rect x="36" y="38" width="24" height="42" rx="7" fill="#fff"/>' + f("M43 28H53V38H43Z", W) + l("M36 28H58M58 30Q72 34 70 54", 5, W), R), "Walls, corridors and hot work areas.", "Know where it is. Do not block it.");
  S("hos", "site", "gelung hos", "hose reel", info('<circle cx="46" cy="48" r="24" fill="none" stroke="#fff" stroke-width="7"/><circle cx="46" cy="48" r="10" fill="none" stroke="#fff" stroke-width="6"/>' + l("M70 48V78H80", 6, W), R), "Building corridors.", "For fires only. Do not use it for washing or mixing.");

  /* buildings and public places */
  S("lelaki", "public", "tandas lelaki", "men's toilet", info(man(50, 50, 1.6, W)), "Public buildings, malls and mosques.", "For men.");
  S("wanita", "public", "tandas wanita", "women's toilet", info(woman(50, 50, 1.6, W)), "Public buildings, malls and mosques. Also written tandas perempuan.", "For women.");
  S("oku", "public", "orang kurang upaya", "person with disability (OKU)", info(c(45, 25, 6, W) + l("M45 35V54H62L70 72", 7, W) + '<path d="M38 46A17 17 0 1 0 61 68" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'), "Parking bays, toilets and ramps.", "Keep it free for people who need it.");
  S("tolak", "public", "tolak", "push", plate("TOLAK", B), "Doors.", "Push the door.");
  S("tarik", "public", "tarik", "pull", plate("TARIK", B), "Doors.", "Pull the door.");
  S("masuk", "public", "masuk", "enter / way in", plate("MASUK", G), "Gates, car parks and doors.", "Go in here.");
  S("buka", "public", "buka", "open", plate("BUKA", G), "Shops and counters.", "It is open.");
  S("tutup", "public", "tutup", "closed / close", plate("TUTUP", R), "Shops and counters. Many close from 12 noon to 2 pm on Friday.", "Come back later.");
  S("buka-kasut", "public", "sila buka kasut", "please take off your shoes", ban(f("M27 34H45V50L68 58C74 60 74 65 74 70H27Z")), "Mosques, surau, homes and some offices.", "Take off your shoes at the door.");
  S("senyap", "public", "sila senyap", "please be quiet", plate("SILA|SENYAP", W), "Libraries, hospitals and prayer rooms.", "Speak softly and silence your phone.");
  S("beratur", "public", "sila beratur", "please queue", plate("SILA|BERATUR", W), "Counters and clinics.", "Wait in line. Look for a queue number machine.");
  S("nombor", "public", "sila ambil nombor", "please take a queue number", plate("SILA AMBIL|NOMBOR", W), "Banks, clinics and government counters.", "Take a ticket and wait for your number.");
  S("kakitangan", "public", "kakitangan sahaja", "staff only", plate("KAKITANGAN|SAHAJA", W), "Office doors.", "Do not enter unless you work there.");
  S("rosak", "public", "rosak", "out of order / damaged", plate("ROSAK", R), "Lifts, toilets and machines.", "It does not work. Use another one.");
  S("sampah", "public", "dilarang membuang sampah", "no littering / no dumping", ban(c(38, 27, 4.5) + l("M38 34V52L32 70M38 52 45 70M38 37 52 45", 5) + f("M57 54H75L72 74H60Z")), "Roadsides, drains and empty land.", "Take your rubbish and site waste to the proper place.");
  S("buaya", "public", "awas buaya", "beware of crocodiles", warn(f("M22 74C32 64 40 62 48 62L70 57 74 60 58 66 76 67 74 71 56 72 50 79H45V74L36 75 34 79H29V75Z") + c(56, 58, 2.6)), "Riverbanks and jetties.", "Stay out of the water and back from the edge.");
  S("anjing", "public", "awas anjing", "beware of the dog", warn(f("M33 56H54L58 46 63 41 65 46 73 50 71 55 64 56 60 63V77H55V66H42V77H37V64L30 52Z")), "House and store gates.", "Call out at the gate. Do not walk in.");

  root.BM_SIGNS = { groups: GROUPS, list: L };
})(typeof window !== "undefined" ? window : globalThis);
