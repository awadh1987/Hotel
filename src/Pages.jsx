import { Save } from "./Itinerary";
import { Estate } from "./Estate";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, Viewer, num } from "./ui";
import { NordicEngraving } from "./Engravings";
import { rooms, extras, articles, guides, offers, formatRate, routes } from "./data";
import { useActiveHotel } from "./PlatformContext";
import { formatMoney } from "./hotelEngine";

export function Story() {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            The Lodge
            <br />
            Since 1934
          </div>
          <h1 className="ed-display">Built for the fjord</h1>
        </div>

        <div className="ed-meta">
          <span>
            Location<strong>Aurland · Sognefjord</strong>
          </span>
          <span>
            Founders<strong>Halvor &amp; Ingrid Solberg</strong>
          </span>
          <span>
            Scale<strong>Eight timber keys</strong>
          </span>
          <span>
            Tradition<strong>Sauna lit at dusk</strong>
          </span>
        </div>

        <div className="ed-s1-grid">
          <div className="ed-copy">
            <p>
              In 1934, boatbuilder Halvor Solberg and his wife Ingrid raised a
              winter-tight timber house on a granite ledge above Aurlandsfjord.
              Halvor could tell tomorrow’s weather from the cloud line on the
              opposite ridge; Ingrid asked only for an oak table long enough for
              twelve neighbours.
            </p>
            <p>
              They named the headland KALDRA for the cold clear meltwater
              current that slips past the rocks below. Each afternoon at four,
              birch logs are laid inside the sauna stove and the hearth room
              doors stand wide to the spruce air.
            </p>
          </div>
          <div className="ed-triptych">
            <Photo
              id="house-0"
              alt="Cantilevered cedar and slate wings of KALDRA above Aurlandsfjord"
              eager
            />
            <Photo id="house-1" alt="Timber lodge glowing under Nordic twilight" eager />
            <Photo id="house-3" alt="Douglas fir interior joinery and fjord vista" eager />
          </div>
        </div>
      </section>

      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">1962 · The guestbook</div>
          <h2 className="ed-h2">Hearth kept burning</h2>
          <div className="ed-folio-sm">KALDRA today</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id="house-3" alt="Douglas fir suite and cast-iron hearth stove" />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>
              The first paying guests arrived after an autumn storm delayed the
              Bergen mail boat. Two mountaineers from Oslo climbed the lantern
              steps for dry wool socks; they stayed five nights and returned the
              following June with skis and friends.
            </p>
            <p>
              Before winter settled, the Solbergs turned eight numbered oak key
              tags and bound a linen guestbook. Both still hang beside the entry
              bench.
            </p>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>
              Granddaughter Astrid Solberg stewards the lodge today. Through
              every architectural renewal she kept the hand-split Otta slate,
              sourced brushed Douglas fir from regional mills and cantilevered
              the new sauna pier out over deep water.
            </p>
            <p>
              She still splits birch kindling beside the hearth at dawn. Ask her
              which bend of Nærøyfjord stays mirror-flat when the mountain wind
              shifts.
            </p>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">
              At four we light the birch stove, mist or starlight.
            </p>
            <p className="script">Warmly, Astrid Solberg</p>
            <div className="ed-actions">
              <Action to={`${base}/map`}>Walk the estate</Action>
              <Action to={`${base}/rooms`}>Explore cabins &amp; suites</Action>
            </div>
          </div>
          <div className="ed-s3-square">
            <Photo id="house-2" alt="Cliffside boardwalk above the birch woods" />
          </div>
        </div>
      </section>
    </div>
  );
}

const venues = [
  [
    "The Hearth Room",
    "07:30 – 10:30 · 12:30 – 15:00",
    "food-0",
    "Morning coffee, warm rye sourdough and long lunches beside the open slate fireplace looking straight down Aurlandsfjord. Breakfast comes included for staying guests.",
    [
      "Stone-baked rye sourdough, cultured butter & cloudberry · Included",
      "Cured Arctic char, wild lingonberries & pickled fennel · NOK 295",
      "Smoked fjord trout broth with root vegetables & dill · NOK 340",
    ],
    "breakfast",
    "Main Timber Hall",
    "Included breakfast",
    "dawn-1",
  ],
  [
    "Boathouse Bar",
    "17:00 – 23:30",
    "food-1",
    "A weathered pine counter set right over the dark water of the guest pier. Settle indoors by beeswax light or step onto the jetty with chilled orchard cider.",
    [
      "Pressed Hardanger apple & meadowsweet tonic · NOK 135",
      "KALDRA botanical aquavit over clear glacier ice · NOK 195",
      "Dry single-orchard fjord cider by the glass · NOK 180",
    ],
    "bar",
    "Lower Timber Pier",
    "À la carte aperitif",
    "dusk-1",
  ],
  [
    "Evening Hearth Table",
    "19:30 – 22:00",
    "food-3",
    "Seven daily courses shaped by the morning fjord catch, high pasture herds and birch-slope foraging. Served around raw pale oak under tall beeswax tapers.",
    [
      "Hand-dived Sognefjord scallop with juniper butter · NOK 310",
      "Ember-roasted Aurland highland lamb & wild bilberry · NOK 480",
      "Seven-course hearth supper with cellar pairing for two · NOK 3,200",
    ],
    "dinner",
    "Slate Hearth",
    "Evening tasting table",
    "food-2",
  ],
];

export function Dining() {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            Hearth
            <br />
            &amp; Cellar
          </div>
          <h1 className="ed-display">At the lodge table</h1>
        </div>

        <div className="ed-meta">
          <span>
            Morning<strong>The Hearth Room · 07:30</strong>
          </span>
          <span>
            Aperitif<strong>Boathouse Bar · 17:00</strong>
          </span>
          <span>
            Supper<strong>Evening Table · 19:30</strong>
          </span>
          <span>
            Larder<strong>Fjord, pasture &amp; forest</strong>
          </span>
        </div>

        <div className="ed-s1-grid">
          <div className="ed-copy">
            <p>
              Meals at KALDRA follow the valley seasons: warm rye loaves and
              cured Arctic char at first mist, crisp orchard cider along the
              lower timber pier at dusk, and seven slow courses cooked over
              seasoned birch embers.
            </p>
          </div>
          <div className="ed-triptych">
            <Photo id="food-0" alt="The Hearth Room oak table" eager />
            <Photo id="food-1" alt="Boathouse Bar along the fjord pier" eager />
            <Photo id="food-2" alt="Cured Arctic char with lingonberries" eager />
          </div>
        </div>
      </section>

      {venues.map(
        ([title, time, pic, copy, menu, id, setting, note, insetPic], idx) => (
          <section id={id} key={id} className="ed-band">
            <div className="ed-s2-head">
              <div className="ed-folio-sm">
                Hearth &amp; Cellar
                <br />
                {setting}
              </div>
              <div className="ed-s2-title">
                <h2 className="ed-h2">{title}</h2>
              </div>
              <div className="ed-num">{num(idx + 1)}</div>
            </div>

            <div className="ed-meta">
              <span>
                Hours<strong>{time}</strong>
              </span>
              <span>
                Setting<strong>{setting}</strong>
              </span>
              <span>
                Service<strong>{note}</strong>
              </span>
              <span>
                Reference<strong>Table {num(idx + 1)}</strong>
              </span>
            </div>

            <div className="ed-s2-stage">
              <div className="ed-s2-inset">
                <Photo id={insetPic} alt={title + " detail"} />
              </div>
              <div className="ed-s2-copy ed-copy">
                <p>{copy}</p>
                <div className="ed-open-block">
                  <div className="ed-open-title">Sample plates</div>
                  {menu.map((v) => (
                    <p key={v}>{v}</p>
                  ))}
                </div>
                <div className="ed-actions">
                  <Action
                    to={
                      id === "dinner"
                        ? `${base}/reservations?add=supper`
                        : `${base}/contact?subject=` + encodeURIComponent(title)
                    }
                  >
                    {id === "dinner"
                      ? "Add supper to a stay"
                      : "Ask about a table"}
                  </Action>
                  <Save
                    id={
                      id === "dinner"
                        ? "supper"
                        : id === "bar"
                          ? "bar"
                          : "hearth"
                    }
                  />
                </div>
              </div>
              <div className="ed-s2-hero">
                <Photo id={pic} alt={title} />
              </div>
            </div>
          </section>
        ),
      )}
    </div>
  );
}

export function Wellness() {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const treatments = [
    [
      "Cedar sauna & birch whisk ritual · 75 min · NOK 1,650",
      extras[3].copy,
      `${base}/reservations?add=sauna`,
      "Add to your stay",
      true,
    ],
    [
      "Glacial sea-salt & juniper scrub · 45 min · NOK 1,250",
      "Coarse fjord sea salt blended with cold-pressed pine oil and crushed juniper needles, finished with a warm wool wrap.",
      `${base}/contact?subject=Wellness`,
      "Ask to book",
      false,
    ],
    [
      "Guided cold-water breath & plunge · 50 min · NOK 950",
      "An unhurried morning session for one or two pacing cedar heat, quiet breathwork and calm immersion off the basalt steps.",
      `${base}/contact?subject=Wellness`,
      "Ask to book",
      false,
    ],
  ];

  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            Sauna
            <br />
            &amp; Baths
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">The cedar sauna</h1>
          </div>
          <div className="ed-num">01</div>
        </div>

        <div className="ed-meta">
          <span>
            Hours<strong>Daily · 07:30 – 21:00</strong>
          </span>
          <span>
            Architecture<strong>Cantilevered cedar &amp; basalt</strong>
          </span>
          <span>
            Admission<strong>Guests 16+ · Included</strong>
          </span>
          <span>
            Botanicals<strong>Birch leaf &amp; juniper</strong>
          </span>
        </div>

        <div className="ed-s2-stage">
          <div className="ed-s2-inset">
            <Photo id="spa-2" alt="Steaming cantilevered dark basalt plunge pool" eager />
          </div>
          <div className="ed-s2-copy ed-copy">
            <p>
              Seasoned birchwood, glass framing vertical cliffs and dark basalt
              stone cantilevered directly over Aurlandsfjord. Heated daily to
              85°C, our sauna pavilion opens onto both a steaming thermal basin
              and the cold glacial water below.
            </p>
            <p>
              Begin with fifteen slow minutes on the upper cedar bench, step
              down the steel ladder into the fjord for twenty crisp seconds, and
              return to hot herbal tea beside the woodpile.
            </p>
            <div className="ed-actions">
              <Save id="baths" />
            </div>
          </div>
          <div className="ed-s2-hero">
            <Photo id="spa-0" alt="Wood-fired cedar sauna overlooking the fjord" eager />
          </div>
        </div>
      </section>

      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Private rituals</div>
          <h2 className="ed-h2">Birch &amp; juniper</h2>
          <div className="ed-folio-sm">By appointment</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id="spa-1" alt="Stacked split birchwood beside the cedar deck" />
          </div>
          <div className="ed-s3-cols-wide ed-copy">
            {treatments.map(([title, copy, to, label, hasSave]) => (
              <div className="ed-open-block" key={title}>
                <div className="ed-open-title">{title}</div>
                <p>{copy}</p>
                <div className="ed-actions">
                  <Action to={to}>{label}</Action>
                  {hasSave && <Save id="sauna" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function Beach() {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            KALDRA
            <br />
            ved fjorden
          </div>
          <h1 className="ed-display">Fjord Pier &amp; Club</h1>
        </div>

        <div className="ed-meta">
          <span>
            Season<strong>Year-round · 07:30 – 22:00</strong>
          </span>
          <span>
            Access<strong>Granite boardwalk stair</strong>
          </span>
          <span>
            Basalt plunge<strong>Heated to 38°C daily</strong>
          </span>
          <span>
            Guests<strong>Overnight exclusive</strong>
          </span>
        </div>

        <div className="ed-s1-grid">
          <div className="ed-copy">
            <p>
              A timber boardwalk winds through silver birch and ferns down to
              our weathered fjord pier and red boathouse. Step straight down the
              steel ladder into deep clear glacial water, or settle into the
              heated basalt basin on the ledge above.
            </p>
            <p>
              Wooden kayaks, wool swim robes and insulated flasks of hot
              lingonberry tea wait inside the boathouse all year long.
            </p>
          </div>
          <div className="ed-triptych">
            <Photo id="shore-0" alt="Timber pier jutting into calm fjord water" eager />
            <Photo id="shore-1" alt="Steel ladder down into deep blue water" eager />
            <Photo id="shore-2" alt="Mahogany launch Stella moored at the jetty" eager />
          </div>
        </div>
      </section>

      <section className="ed-band">
        <div className="ed-s3-head">
          <div className="ed-folio-sm">Private timber jetty</div>
          <h2 className="ed-h2">On the dark water</h2>
          <div className="ed-folio-sm">Launch Stella</div>
        </div>

        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id="shore-2" alt="Varnished mahogany launch Stella moored beside the pier" />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>
              Every cabin has its own timber locker inside the boathouse with
              heavy linen towels, wool slippers and dry bags for kayaking along
              the granite cliffs. Call for smoked trout open sandwiches and
              chilled Hardanger cider between noon and four.
            </p>
            <p>
              Reserved exclusively for overnight guests, with full access
              included in every stay.
            </p>
            <div className="ed-actions">
              <Action to={`${base}/rooms`}>Browse cabins</Action>
              <Save id="fjord" />
            </div>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>
              Meet captain Torstein along the lower pier to explore Nærøyfjord
              from the water. Two unhurried hours aboard Stella, warm cardamom
              buns and silent granite walls.
            </p>
            <div className="ed-actions">
              <Action to={`${base}/experiences`}>See expeditions</Action>
            </div>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">
              Two unhurried hours aboard Stella beneath cascading waterfalls and
              sheer fjord walls.
            </p>
          </div>
          <div className="ed-s3-square">
            <Photo id="shore-3" alt="Lantern-lit timber pier at twilight" />
          </div>
        </div>
      </section>
    </div>
  );
}

export function Collection({ kind }) {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const isOffer = kind === "offers";
  const items = isOffer
    ? hotel.offers?.length
      ? hotel.offers
      : offers
    : hotel.experiences?.length
      ? hotel.experiences
      : extras.slice(0, 3);
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            {isOffer ? "Seasonal invitations" : "With our neighbours"}
          </div>
          <h1 className="ed-display">
            {isOffer ? "Seasonal stays" : "Private expeditions"}
          </h1>
        </div>

        <div className="ed-meta">
          <span>
            Entries<strong>{num(items.length)} available</strong>
          </span>
          <span>
            Booking
            <strong>{isOffer ? "One per stay" : "Whole cabin party"}</strong>
          </span>
          <span>
            Included<strong>Breakfast &amp; wellness</strong>
          </span>
          <span>
            Scheduling<strong>Flexible on arrival</strong>
          </span>
        </div>

        <div className="ed-copy" style={{ maxWidth: "62ch" }}>
          <p>
            {isOffer
              ? "Select one seasonal invitation per stay in any room or suite. Direct bookings always include our best rate guarantee."
              : "Private outings curated with local hosts. Rates cover your party and times confirm on arrival."}
          </p>
        </div>
      </section>

      {items.map((item, i) => (
        <section key={item.id} className="ed-band">
          <div className="ed-s2-head">
            <div className="ed-folio-sm">
              {isOffer ? "Seasonal Offer" : "Private Expedition"}
            </div>
            <div className="ed-s2-title">
              <h2 className="ed-h2">{item.name || item.title}</h2>
            </div>
            <div className="ed-num">{num(i + 1)}</div>
          </div>

          <div className="ed-meta">
            <span>
              {isOffer ? "Stay length" : "Duration"}
              <strong>
                {isOffer ? "Minimum " + (item.min || 2) + " nights" : item.time}
              </strong>
            </span>
            <span>
              {isOffer ? "Privilege" : "Rate"}
              <strong>
                {isOffer
                  ? item.discount
                    ? `${Math.round(item.discount * 100)}% off`
                    : "Included in reservation"
                  : formatMoney(item.price || 0, hotel.currency || "SAR", "en")}
              </strong>
            </span>
            <span>
              Availability<strong>All suites &amp; rooms</strong>
            </span>
            <span>
              Reference
              <strong>
                {num(i + 1)} / {num(items.length)}
              </strong>
            </span>
          </div>

          <div className="ed-s2-stage ed-s2-two">
            <div className="ed-s2-copy ed-copy">
              <p>{item.copy}</p>
              <div className="ed-actions">
                <Action
                  to={
                    `${base}/reservations?` +
                    (isOffer ? "offer" : "add") +
                    "=" +
                    item.id
                  }
                >
                  {isOffer ? "Choose this offer" : "Include in stay"}
                </Action>
                {!isOffer && <Save id={item.id} />}
              </div>
            </div>
            <div className="ed-s2-hero">
              <Photo id={item.pic || "trip-0"} eager={i === 0} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

export function Index({ journal = false }) {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const items = journal ? articles : guides;
  const [hovered, setHovered] = useState(items[0].url);
  const preview = items.find((a) => a.url === hovered) || items[0];

  return (
    <div className="ed-page">
      <div className="ed-dir">
        <aside className="ed-dir-rail">
          <div>
            <div className="ed-folio">{hotel.name}</div>
            <div className="ed-folio">
              {journal ? "Field Notes" : hotel.location}
            </div>
          </div>
          <div className="ed-copy">
            <p>
              {journal
                ? "Seasonal dispatches, property journals and quiet local notes gathered across the grounds."
                : "Curated routes departing directly from our reception and private guides."}
            </p>
          </div>
          {preview && (
            <Link to={`${base}${preview.url}`} className="ed-dir-preview">
              <Photo key={preview.url} id={preview.pic} alt={preview.title} eager />
              <figcaption>
                {preview.line} — {preview.title}
              </figcaption>
            </Link>
          )}
        </aside>

        <section
          className="ed-dir-list"
          aria-label={journal ? "Field notes" : "Local guides"}
        >
          {items.map((a, i) => (
            <Link
              to={`${base}${a.url}`}
              key={a.url}
              className="ed-dir-row"
              onMouseEnter={() => setHovered(a.url)}
              onFocus={() => setHovered(a.url)}
            >
              <div>
                <span className="ed-dir-name">{a.title}</span>
                <span className="ed-dir-sub">{a.line}</span>
              </div>
              <span className="ed-dir-index">{num(i + 1)}</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}

export function Article({ a, items }) {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const index = items.indexOf(a);
  if (items === articles) return <Letter a={a} index={index} />;
  const next = items[(index + 1) % items.length],
    path = "/destination";

  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to={`${base}${path}`}>{routes[path]}</Link>
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{a.title}</h1>
          </div>
          <div className="ed-num">{num(index + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Route<strong>{a.line}</strong>
          </span>
          <span>
            Region<strong>{hotel.location}</strong>
          </span>
          <span>
            Departure<strong>{hotel.name}</strong>
          </span>
          <span>
            Guide
            <strong>
              {num(index + 1)} / {num(items.length)}
            </strong>
          </span>
        </div>

        <div className="ed-s2-stage ed-s2-two">
          <div className="ed-s2-copy ed-copy">
            {a.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div className="ed-actions">
              <Save id={a.slug} />
              <Action to={`${base}${next.url}`}>Next · {next.title}</Action>
            </div>
          </div>
          <div className="ed-s2-hero">
            <Photo id={a.pic} alt={a.title} eager />
          </div>
        </div>
      </section>
    </div>
  );
}

const stops = [
  [
    "Main Lodge",
    53,
    24,
    "house-0",
    "Eight brushed Douglas fir cabins and suites cantilevered above Aurlandsfjord. Step in via the heated slate hall.",
    "/rooms",
  ],
  [
    "Birch Ledges",
    18,
    24,
    "garden",
    "Follow the mossy upper footpath past glacial meltwater and wild lingonberries with botanist Ingrid.",
    "/experiences",
  ],
  [
    "The Hearth Room",
    79,
    33,
    "food-0",
    "Warm rye sourdough, dark roast coffee and seven-course birch-ember suppers facing the peaks.",
    "/dining",
  ],
  [
    "Cedar Sauna & Plunge",
    24,
    56,
    "spa-0",
    "Cantilevered above cold fjord water with birch-fired steam and a 38°C dark basalt thermal basin.",
    "/wellness",
  ],
  [
    "Cliffside Cabins",
    52,
    49,
    "salon",
    "Timber walkways connect the sheltered cliffside suites along the quiet western face of the headland.",
    "/rooms",
  ],
  [
    "Fjord Pier & Stella",
    76,
    71,
    "shore-2",
    "Descend the granite steps to our Falu-red boathouse bar, sea-kayak lockers and wooden launch Stella.",
    "/fjord",
  ],
];

export function MapPage() {
  return <Estate stops={stops} />;
}

const groups = {
  "The lodge": [
    ["house-0", "Cantilevered cedar & slate wings"],
    ["house-1", "Timber facade at twilight"],
    ["house-2", "Cliffside boardwalk steps"],
    ["garden", "Birch slope & morning mist"],
    ["night", "Starlight over Aurlandsfjord"],
  ],
  "Cabins & suites": rooms.map((r) => [r.photos[0], r.name]),
  "Fjord & sauna": [
    ["spa-0", "Cedar wood-fired sauna"],
    ["spa-2", "Cantilevered basalt plunge pool"],
    ["shore-2", "Launch Stella at the pier"],
    ["shore-3", "Lantern-lit timber jetty"],
    ["trip-2", "High ridges above Aurland"],
  ],
  "At the hearth": [
    ["food-0", "The Hearth Room oak table"],
    ["food-2", "Cured Arctic char & lingonberries"],
    ["food-1", "Boathouse Bar at dusk"],
    ["dusk-1", "Beeswax tapers facing the mist"],
    ["extra-3", "Seven-course hearth supper"],
  ],
};

export function Gallery() {
  const [filter, set] = useState("All"),
    [index, show] = useState(null);
  const list = groups[filter] || Object.values(groups).flat();
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s1-head">
          <div className="ed-folio">
            Lodge
            <br />
            Archive
          </div>
          <h1 className="ed-display">Days at KALDRA</h1>
        </div>

        <div className="ed-meta">
          <span>
            Plates<strong>{num(list.length)} selected</strong>
          </span>
          <span>
            Collection<strong>{filter}</strong>
          </span>
          <span>
            Setting<strong>Aurland · Sognefjord</strong>
          </span>
          <span>
            Viewing<strong>Select any plate</strong>
          </span>
        </div>

        <div
          className="filters"
          style={{ justifyContent: "flex-start", marginBottom: 32 }}
        >
          {["All", ...Object.keys(groups)].map((g) => (
            <button key={g} aria-pressed={filter === g} onClick={() => set(g)}>
              {g}
            </button>
          ))}
        </div>

        <div className="ed-contact-sheet">
          {list.map(([pic, title], i) => (
            <button
              key={pic + "-" + i}
              className="ed-sheet-item"
              onClick={() => show(i)}
            >
              <Photo id={pic} alt={title} />
              <div className="ed-sheet-cap">
                <span>{title}</span>
                <span>{num(i + 1)}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {index !== null && (
        <Viewer
          photos={list.map((v) => v[0])}
          captions={list.map((v) => v[1])}
          index={index}
          close={() => show(null)}
        />
      )}
    </div>
  );
}

export function Contact() {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const [draft, set] = useState("");
  return (
    <div className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            Enquiries
            <br />
            &amp; Arrival
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">Drop us a note</h1>
          </div>
          <div className="ed-num">01</div>
        </div>

        <div className="ed-meta">
          <span>
            Property<strong>{hotel.name}</strong>
          </span>
          <span>
            Location<strong>{hotel.location}</strong>
          </span>
          <span>
            Reception<strong>{hotel.contactEmail || "concierge@hotelbooking.app"}</strong>
          </span>
          <span>
            Phone<strong>{hotel.contactPhone || "+966 14 884 0200"}</strong>
          </span>
        </div>

        <div className="contact">
          <div className="ed-contact-info ed-copy">
            <div>
              <p>
                Share your arrival flight or transfer details with reception so
                our host can welcome you smoothly at {hotel.name}.
              </p>
            </div>
            <div>
              <p>
                Check-in opens from {hotel.checkInTime || "15:00"}; keys return
                by {hotel.checkOutTime || "12:00"}.
              </p>
              <div className="ed-actions">
                <Action to={`${base}/map`}>Estate atlas</Action>
              </div>
            </div>
            <Photo id={hotel.heroPhotoId || "trip-3"} alt={hotel.name} />
          </div>

          <form
            onChange={() => set("")}
            onSubmit={(e) => {
              e.preventDefault();
              set(
                Array.from(new FormData(e.currentTarget))
                  .map(([key, v]) => key + " — " + v)
                  .join("\n\n"),
              );
            }}
          >
            <h3>Begin your enquiry</h3>
            <p>
              KALDRA is a boutique showcase lodge. Draft a local note to
              download on your device; nothing is transmitted.
            </p>
            <label>
              Name
              <input name="From" required pattern=".*\S.*" />
            </label>
            <label>
              Email
              <input name="Email" type="email" required />
            </label>
            <label>
              Topic
              <input
                name="Subject"
                defaultValue={
                  new URLSearchParams(location.search).get("subject") ||
                  "Staying at KALDRA"
                }
                required
              />
            </label>
            <label>
              Note
              <textarea required name="Message" rows="4" />
            </label>
            {draft ? (
              <a
                className="label solid"
                download="KALDRA-enquiry.txt"
                href={
                  "data:text/plain;charset=utf-8," + encodeURIComponent(draft)
                }
              >
                Download your note
              </a>
            ) : (
              <Action solid type="submit">
                Draft enquiry
              </Action>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}

function Letter({ a, index }) {
  const hotel = useActiveHotel();
  const base = hotel.baseUrl || `/${hotel.slug}`;
  const [b, c, d, e] = a.body,
    next = articles[(index + 1) % articles.length];
  const photos = [
    "journey-2",
    "salon",
    "house-0",
    "spa-0",
    "food-0",
    "shore-2",
    "spa-2",
    "shore-3",
  ];
  return (
    <article className="ed-page">
      <section className="ed-band">
        <div className="ed-s2-head">
          <div className="ed-folio-sm">
            <Link to={`${base}/journal`}>Field Notes</Link>
            <br />
            {a.line}
          </div>
          <div className="ed-s2-title">
            <h1 className="ed-display">{a.title}</h1>
          </div>
          <div className="ed-num">{num(index + 1)}</div>
        </div>

        <div className="ed-meta">
          <span>
            Section<strong>{a.line}</strong>
          </span>
          <span>
            Entry
            <strong>
              {num(index + 1)} of {num(articles.length)}
            </strong>
          </span>
          <span>
            Setting<strong>{hotel.name}</strong>
          </span>
          <span>
            Archive<strong>{hotel.location}</strong>
          </span>
        </div>

        <div className="ed-s2-stage">
          <div className="ed-s2-inset">
            <NordicEngraving kind={index} />
          </div>
          <div className="ed-s2-copy ed-copy">
            <p>{b}</p>
          </div>
          <div className="ed-s2-hero">
            <Photo id={a.pic} alt={a.title} eager />
          </div>
        </div>
      </section>

      <section className="ed-band">
        <div className="ed-s3-top">
          <div className="ed-s3-wide">
            <Photo id={photos[index % photos.length]} alt={a.title} />
          </div>
          <div className="ed-s3-col1 ed-copy">
            <p>{c}</p>
          </div>
          <div className="ed-s3-col2 ed-copy">
            <p>{e}</p>
            <p className="script" style={{ marginTop: 18 }}>
              {hotel.location}
            </p>
          </div>
        </div>

        <div className="ed-s3-bottom">
          <div className="ed-s3-statement">
            <p className="ed-lead">{d}</p>
          </div>
          <div className="ed-s3-square">
            <Link to={`${base}${next.url}`} className="ed-dir-preview">
              <Photo id={next.pic} alt={next.title} />
              <figcaption>
                Next · {num(((index + 1) % articles.length) + 1)} {next.title}
              </figcaption>
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
