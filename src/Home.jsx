import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Photo, Action, Logo, Sun, Controls } from "./ui";
import { mediaOf } from "./media";
import { articles } from "./data";
import { getStage, scrollElementIntoStage } from "./scroll";
import { NordicEngraving } from "./Engravings";
import { Dial, useDay } from "./Day";
import { EstatePreviewGraphic } from "./Estate";

function Cover() {
  const [i, change] = useState(0);
  const slides = ["cover", "salon", "swim", "sunset"];
  const ref = useRef();
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const pan = () => {
      if (!media.matches && stage.scrollLeft <= innerWidth && ref.current)
        ref.current.style.transform =
          "translateX(" + stage.scrollLeft * 0.16 + "px)";
    };
    stage.addEventListener("scroll", pan, { passive: true });
    return () => stage.removeEventListener("scroll", pan);
  }, []);
  return (
    <section
      className="cover"
      aria-label="First light to starlight at KALDRA"
    >
      <h1>
        <Sun />
        <Logo />
        <span className="label">Aurland · Sognefjord</span>
      </h1>
      <div ref={ref} className="cinema">
        {slides.map((id, j) => {
          const item = mediaOf(id);
          return (
            <img
              key={id}
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
              className={i === j ? "show" : ""}
              src={item.url}
              style={{ objectPosition: item.pos }}
              alt={
                [
                  "KALDRA timber and slate lodge cantilevered above Aurlandsfjord at golden dawn",
                  "Douglas fir suite with raw slate hearth facing misty Norwegian peaks",
                  "Cedar wood-fired sauna and steaming basalt plunge pool over the fjord",
                  "Starlit KALDRA lodge glowing warmly above the timber jetty at dusk",
                ][j]
              }
              aria-hidden={i !== j}
              fetchPriority={j === 0 ? "high" : "low"}
            />
          );
        })}
      </div>
      <div className="edge">
        <div className="soundset" aria-hidden="true" />
        <a
          href="#day"
          aria-label="Scroll right to begin"
          className="discover label"
          onClick={(e) => {
            e.preventDefault();
            scrollElementIntoStage(document.getElementById("day"));
          }}
        >
          Scroll to begin
        </a>
        <Controls i={i} count={4} change={change} />
      </div>
    </section>
  );
}

function Sprig() {
  // Minimalist silver birch branch
  return (
    <svg
      className="sprig"
      aria-hidden="true"
      viewBox="0 0 160 90"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 82 Q54 58 84 42 T148 10 M36 66 L50 42 M82 43 L92 22 M64 53 L88 58 M104 30 L124 34" />
      {[
        [48, 46, -58],
        [62, 54, -84],
        [86, 34, -60],
        [102, 26, -82],
        [114, 21, -24],
        [38, 67, 10],
        [70, 56, 14],
        [92, 58, -8],
        [118, 33, 18],
        [130, 15, -4],
      ].map(([x, y, a], idx) => (
        <g
          key={idx}
          transform={"translate(" + x + " " + y + ")rotate(" + a + ")"}
        >
          <path d="M0 0 Q10 -9 28 -2 Q12 8 0 0 L22 -2" />
        </g>
      ))}
    </svg>
  );
}

export function Home() {
  const day = useDay();
  return (
    <>
      <Cover day={day} />
      <Dial day={day} />
      <section id="day" className="welcome wrap">
        <Sprig />
        <span className="label">Aurland · Western Norway</span>
        <h2>Light on the Fjord</h2>
        <p>
          Cantilevered over a sheltered bend of Aurlandsfjord, a family timber
          lodge faces sheer granite walls and glacial water. Eight warm fir
          cabins, a cedar sauna pier and wooden launch moorings. Since 1934,
          mountain light has set the pace.
        </p>
        <Action to="/story">The lodge</Action>
      </section>
      <section className="morning wrap">
        <div className="shutters">
          <Photo
            id="dawn-0"
            alt="Morning fjord mist framed through Douglas fir suite glass"
          />
        </div>
        <div>
          <span className="label">07:00 · First mist</span>
          <h2>
            Wake above
            <br /> the water
          </h2>
          <p>
            Draw back the raw wool curtains. From Bjørk’s birch veranda to
            Kaldra’s cantilevered headland wing, shifting mist writes a quiet
            horizon across every pane.
          </p>
          <Action to="/rooms">Cabins &amp; suites</Action>
        </div>
      </section>
      <section className="breakfast wrap">
        <div>
          <span className="label">09:00 · The Hearth Room</span>
          <h2>Rye &amp; dark roast</h2>
          <p>
            Stone-baked rye sourdough still warm from birch embers, cured Arctic
            char, wild mountain lingonberries and thick hand-thrown mugs of
            coffee beside the slate fire.
          </p>
          <Action to="/dining">Morning by the hearth</Action>
          <Photo id="dawn-1" />
        </div>
        <Photo id="dawn-2" />
      </section>
      <section className="grove">
        <Photo id="garden" alt="Silver birch slope and pine canopy above Aurlandsfjord" />
        <div>
          <NordicEngraving kind={0} />
          <span className="label">11:30 · The birch ledges</span>
          <h2>Into the ridge</h2>
          <p>
            Follow the mossy stone steps past wild bilberry and juniper. Our
            botanist carries willow baskets and always stops by the creek to
            gather fresh sorrel for supper.
          </p>
          <Action to="/experiences">Walk the ledges</Action>
        </div>
      </section>
      <section className="noon">
        <Photo id="shore-2" />
        <div>
          <span className="label">14:00 · The timber pier</span>
          <h2>Out on the fjord</h2>
          <Action to="/fjord">Fjord pier &amp; club</Action>
        </div>
      </section>
      <section className="rest wrap">
        <Photo id="dusk-0" />
        <div>
          <span className="label">16:30 · The cedar sauna</span>
          <h2>Heat &amp; glacial blue</h2>
          <p>
            Cantilevered over deep cold water, birch-fired cedar steam meets
            crisp mountain air. Step down the steel ladder into the fjord, then
            drift in the steaming basalt plunge.
          </p>
          <Action to="/wellness">Sauna &amp; baths</Action>
        </div>
        <Photo id="spa-1" />
      </section>
      <section className="evening">
        <div className="wrap">
          <span className="label">18:30 · Boathouse Bar</span>
          <h2>Hour of the embers</h2>
          <Photo id="dusk-1" />
          <p>
            Chilled Hardanger orchard cider, botanical aquavit over glacier ice
            and a clear perch as the evening ferry rounds the point.
          </p>
          <Action to="/dining#bar">Pull up at the bar</Action>
        </div>
      </section>
      <section className="supper wrap">
        <Photo id="dusk-2" />
        <div>
          <span className="label">20:30 · The Hearth Room</span>
          <h2>Seven plates by fire</h2>
          <p>
            First stars sharpen above the snowline. Supper opens with warm
            smoked-fish broth, cultured mountain butter and herbs picked along
            the shore at noon.
          </p>
          <Action to="/dining#dinner">Hearth &amp; cellar</Action>
        </div>
        <Photo id="dusk-3" />
      </section>
      <section className="beyond wrap">
        <div>
          <span className="label">Tomorrow · Across Sognefjord</span>
          <h2>Along the narrows</h2>
          <p>
            Take the morning launch into Nærøyfjord, taste aged brown goat
            cheese in Undredal or climb the Flåm railway high above the
            cascading falls.
          </p>
          <Action to="/destination">Fjord guides</Action>
          <br />
          <Action to="/experiences">Private expeditions</Action>
          <br />
          <Action to="/itinerary">Shape your days</Action>
        </div>
        <Photo id="dawn-3" />
      </section>
      <section className="atlas">
        <Link to="/map" aria-label="Open interactive Estate Atlas">
          <div className="photo atlas-svg-frame">
            <EstatePreviewGraphic />
          </div>
          <span className="label solid">Walk the grounds</span>
        </Link>
      </section>
      <section className="journalTease wrap">
        <span className="label">Dispatches from Aurland</span>
        <h2>Field Notes</h2>
        <div className="trio">
          {articles.slice(0, 3).map((a) => (
            <Link key={a.slug} to={a.url}>
              <Photo id={a.pic} />
              <h3>{a.title}</h3>
            </Link>
          ))}
        </div>
        <Action to="/journal">Read field notes</Action>
      </section>
      <section className="closing">
        <Photo id="night" alt="KALDRA lodge glowing under Nordic starlight above the fjord" />
        <div className="goodnight">
          <span className="label">23:00 · Starlight</span>
          <div className="script">God natt, fra fjorden.</div>
        </div>
        <div className="lastcall">
          <Sun />
          <h2>Come stay</h2>
          <Action to="/reservations" solid>
            Reserve a cabin
          </Action>
          <Action to="/offers">Seasonal stays</Action>
        </div>
      </section>
    </>
  );
}
