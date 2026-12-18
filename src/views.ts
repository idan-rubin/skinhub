export interface Highlight {
  id: string;
  state: string;
  issue?: string;
  messages: string[];
  visual?: {
    route?: [number, number][];
    routeDate?: string;
    week?: (number | null)[];
    photo?: string;
    shows?: { title: string; venue: string; motif: string }[];
  };
}

export function flipSideways(isSquare: boolean, random = Math.random) {
  return isSquare && random() < 0.5;
}

export function period(hour: number) {
  return hour >= 6 && hour < 12
    ? "morning"
    : hour >= 12 && hour < 18
      ? "afternoon"
      : "evening";
}

export function lines(data: Highlight | undefined, current: boolean) {
  if (!data || data.state === "unavailable") return [];
  return [
    ...new Set([
      ...data.messages.map((message) => message.trim()).filter(Boolean),
      ...(current && data.state === "attention" && data.issue
        ? [data.issue]
        : []),
    ]),
  ];
}

// Each additional highlight gets its own coin toss. Choose the run length
// up front so the first face can reserve its entire width for one message.
export function liveMessageCount(
  data: Highlight,
  current: boolean,
  random = Math.random,
) {
  const available = lines(data, current).length;
  if (!available) return 0;
  if (!current || data.state !== "ok") return 1;
  const limit = Math.min(3, available);
  let count = 1;
  while (count < limit && random() < 0.5) count++;
  return count;
}

export function seriesSegments(week: (number | null)[]) {
  const paths: string[] = [];
  let drawing = false;
  for (const [i, n] of week.entries()) {
    if (n === null) {
      drawing = false;
      continue;
    }
    const point = 10 + i * 15 + "," + (78 - n * 0.6);
    if (!drawing) paths.push("M" + point);
    else paths[paths.length - 1] += " L" + point;
    drawing = true;
  }
  return paths;
}

function tag(name: string, text = "") {
  const el = document.createElement("span");
  el.className = name;
  el.dir = "auto";
  el.textContent = text;
  return el;
}
function svg<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number>,
) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}
function graphic(points: [number, number][], week?: (number | null)[]) {
  const graph = svg("svg", {
    viewBox: "0 0 110 100",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 2.5,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  if (week) {
    for (const path of seriesSegments(week))
      graph.append(svg("path", { d: path }));
  } else {
    graph.append(
      svg("polyline", { points: points.join(" "), "stroke-dasharray": "4 4" }),
    );
  }
  for (const [i, [cx, cy]] of points.entries()) {
    const end = i === points.length - 1;
    if (end)
      graph.append(
        svg("circle", {
          cx,
          cy,
          r: 9,
          stroke: "none",
          fill: "currentColor",
          opacity: 0.26,
        }),
      );
    graph.append(
      svg("circle", {
        cx,
        cy,
        r: end ? 4.7 : 3.1,
        fill: end ? "var(--hot)" : "white",
        stroke: "var(--deep)",
        "stroke-width": 1.6,
      }),
    );
  }
  return graph;
}
function emblem(tile: HTMLElement, host: HTMLElement) {
  // Reuse the original shapes. Their gradients and clip paths remain on the front.
  const source = tile.querySelector(".emblem > svg, .emblem img");
  if (!source) return;
  const copy = source.cloneNode(true) as Element;
  copy.querySelectorAll("defs").forEach((d) => d.remove());
  copy.removeAttribute("class");
  host.append(copy);
}
function image(host: HTMLElement, url: string) {
  const thumb = document.createElement("img");
  thumb.alt = "";
  thumb.referrerPolicy = "no-referrer";
  thumb.crossOrigin = "anonymous";
  thumb.onload = () => host.replaceChildren(thumb);
  thumb.src = url;
}
function visual(
  tile: HTMLElement,
  data: Highlight,
  message: string,
  current: boolean,
) {
  const art = tag("mini");
  const v = data.visual;
  const title = message.split(" · ")[0];
  const show = v?.shows?.find((s) => s.title === title);
  if (tile.dataset.kind === "theater") {
    art.classList.add("poster");
    art.dataset.motif = show?.motif ?? "stage";
    art.append(
      tag("marquee", tile.querySelector(".theater-mark")?.textContent ?? ""),
    );
    emblem(tile, art);
  } else if (tile.dataset.kind === "route" && v?.route && v.routeDate) {
    art.classList.add("map");
    const date = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(v.routeDate));
    art.append(
      graphic(v.route.map(([x, y]) => [10 + 0.9 * x, 5 + 0.9 * y])),
      tag("caption", date + " route"),
    );
  } else if (tile.dataset.kind === "trend" && current && v?.week) {
    art.classList.add("trend");
    const points: [number, number][] = [];
    v.week.forEach((n, i) => {
      if (n !== null) points.push([10 + i * 15, 78 - n * 0.6]);
    });
    art.append(graphic(points, v.week), tag("caption", "7-day trend"));
  } else if (
    tile.dataset.kind === "trend" &&
    current &&
    data.messages.some((m) =>
      /\b([0-7]) of (?:the last )?7 days?\b.*\b(?:saved|logged|journal|entries|entry)\b/i.test(
        m,
      ),
    )
  ) {
    const count = data.messages
      .join(" ")
      .match(/\b([0-7]) of (?:the last )?7 days?\b/i)![1];
    art.classList.add("coverage");
    const ring = svg("svg", {
      viewBox: "0 0 100 100",
      fill: "none",
      "stroke-width": 7,
    });
    for (let i = 0; i < 7; i++)
      ring.append(
        svg("circle", {
          cx: 50,
          cy: 50,
          r: 42,
          pathLength: 70,
          stroke: i < Number(count) ? "var(--hot)" : "#fff3",
          "stroke-dasharray": "9 61",
          transform: "rotate(" + ((i * 360) / 7 - 90) + " 50 50)",
        }),
      );
    art.append(ring, tag("count", count + "/7"), tag("caption", "Days logged"));
  } else if (
    tile.dataset.kind === "community" ||
    tile.dataset.kind === "calendar"
  ) {
    const day = message.match(
      /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\.? (\d{1,2})\b/i,
    );
    if (day) {
      art.classList.add("calendar");
      art.append(tag("month", day[1]), tag("number", day[2]));
    } else emblem(tile, art);
  } else {
    emblem(tile, art);
    if (
      tile.dataset.kind === "city" &&
      v?.photo &&
      current &&
      message === data.messages[0]
    ) {
      art.classList.add("listing");
      image(art, v.photo);
    }
  }
  return art;
}

export function paint(
  tile: HTMLElement,
  data: Highlight,
  message: string,
  current: boolean,
  oneAtATime = false,
) {
  const face = tile.querySelector<HTMLElement>(".peek-face")!;
  const wide = tile.classList.contains("wide");
  const heading = face.querySelector<HTMLElement>(".peek-message")!;
  const [title, ...rest] = message.split(" · ");
  const text = tag("story");
  text.dir = "ltr";
  const meta = rest.join(" · ");
  const info: string[] = [];
  heading.textContent = title;
  text.append(heading);
  if (meta) {
    text.append(tag("when", meta));
    info.push(meta);
  }
  const fresh = current && data.state !== "stale";
  if (wide) {
    const show = data.visual?.shows?.find((s) => s.title === title);
    let more = show?.venue;
    if (!oneAtATime && !more && tile.dataset.kind !== "theater") {
      more = data.messages.find(
        (m) => m !== message && m !== data.issue && !m.includes(title),
      );
    }
    if (more) {
      text.append(tag("also", more));
      info.push(more);
    }
  }
  face.querySelectorAll(".story,.mini,.aged").forEach((el) => el.remove());
  face.prepend(text);
  if (!oneAtATime && wide && tile.dataset.kind)
    face.append(visual(tile, data, message, fresh));
  if (!fresh) face.append(tag("aged", "Older info"));
  tile.title = [title, ...info].join(" · ");
  fitStory(face);
}

// Reserve the name strip, and reduce supporting text before the main headline.
export function fitStory(face: HTMLElement) {
  const box = face.querySelector<HTMLElement>(".story");
  if (!box || !box.clientHeight) return;
  const title = box.querySelector<HTMLElement>(".peek-message")!;
  const extra = box.querySelector<HTMLElement>(".also");
  const when = box.querySelector<HTMLElement>(".when");
  if (extra) extra.hidden = false;
  if (when) when.hidden = false;
  box.classList.remove("compact");
  const line = () => parseFloat(getComputedStyle(title).lineHeight);
  const room = () =>
    box.clientHeight -
    [extra, when].reduce(
      (n, e) =>
        n +
        (e && !e.hidden
          ? e.offsetHeight + parseFloat(getComputedStyle(e).marginTop)
          : 0),
      0,
    );
  title.style.setProperty("--lines", "8");
  if (extra && room() < Math.min(title.scrollHeight, 2 * line()) - 1)
    extra.hidden = true;
  if (title.scrollHeight > room() + 1) box.classList.add("compact");
  if (extra && title.scrollHeight > room() + 1) extra.hidden = true;
  if (when && room() < line()) when.hidden = true;
  title.style.setProperty(
    "--lines",
    String(Math.max(1, Math.floor((room() + 0.5) / line()))),
  );
}
