import tooltip from "./tooltip.js";
import { debounce } from "./utils.js";

export default function bubbleChart({ el, data, highlighted }) {
  let width,
    delaunay,
    iTooltip = null;

  const accessors = {
    id: (d) => d.slug,
    name: (d) => d.title,
    x: (d) => d.medianWage,
    y: (d) => d.riskScore,
    r: (d) => d.employment,
    color: (d) => d.riskScore,
    targets: (d) => d.transitionPaths,
  };
  const dataById = d3.index(data, accessors.id);

  const formatX = new Intl.NumberFormat("en-US", {
    notation: "compact",
    style: "currency",
    currency: "USD",
  }).format;
  const formatY = new Intl.NumberFormat("en-US", {
    style: "decimal",
  }).format;

  const marginTop = 8;
  const marginRight = 20;
  const marginBottom = 36;
  const marginLeft = 48;
  const height = 800;
  const rMin = 2;
  const rMax = 24;
  const rDelaunay = rMax;

  const x = d3.scaleLinear().domain(d3.extent(data, accessors.x)).nice();
  const y = d3
    .scaleLinear()
    .domain(d3.extent(data, accessors.y))
    .range([height - marginBottom, marginTop])
    .nice();
  const r = d3
    .scaleSqrt()
    .domain(d3.extent(data, accessors.r))
    .range([rMin, rMax])
    .nice();
  const color = d3
    .scaleThreshold()
    .domain([21, 41, 61, 81])
    .range([
      "var(--color-low)",
      "var(--color-moderate)",
      "var(--color-elevated)",
      "var(--color-high)",
      "var(--color-very-high)",
    ]);

  const container = d3.select(el).classed("bubble-chart", true);
  const svg = container
    .append("svg")
    .attr("height", height)
    .on("pointerenter", entered)
    .on("pointermove", moved)
    .on("pointerleave", left)
    .on("touchstart", (event) => event.preventDefault());
  const xAxisG = svg
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${height - marginBottom})`);
  const yAxisG = svg
    .append("g")
    .attr("class", "axis")
    .attr("transform", `translate(${marginLeft},0)`);
  const bubble = svg
    .append("g")
    .attr("class", "bubbles")
    .selectChildren()
    .data(data, accessors.id)
    .join("circle")
    .attr("class", "bubble")
    .attr("r", (d) => r(accessors.r(d)))
    .attr("fill", (d) => color(accessors.color(d)));
  const transitionPaths = svg.append("g").attr("class", "transition-paths");
  transitionPaths.append("g").attr("class", "transition-paths__links");
  transitionPaths.append("g").attr("class", "transition-paths__nodes");

  const tip = tooltip(el);

  new ResizeObserver(
    debounce((entries) => resized(entries[0].contentBoxSize[0])),
  ).observe(el);

  function render() {
    xAxisG
      .call(
        d3
          .axisBottom(x)
          .ticks((width - marginLeft - marginRight) / 120)
          .tickPadding(8)
          .tickSize(-height + marginTop + marginBottom)
          .tickFormat(formatX),
      )
      .call((g) => g.select(".domain").remove());

    xAxisG
      .selectAll(".axis__title")
      .data(["← Low Median Wage", "High Median Wage →"])
      .join((enter) =>
        enter
          .append("text")
          .attr("class", "axis__title")
          .attr("y", marginBottom)
          .attr("text-anchor", (_, i) => (i ? "end" : "start"))
          .text((d) => d),
      )
      .attr("x", (_, i) => (i ? width - marginRight : marginLeft));

    yAxisG
      .call(
        d3
          .axisLeft(y)
          .ticks(color.range().length + 1)
          .tickPadding(8)
          .tickSize(-width + marginLeft + marginRight)
          .tickFormat(formatY),
      )
      .call((g) => g.select(".domain").remove());

    yAxisG
      .selectAll(".axis__title")
      .data(["← Low Risk Score", "High Risk Score →"])
      .join((enter) =>
        enter
          .append("text")
          .attr("class", "axis__title")
          .attr("transform", `translate(-${marginLeft},0)rotate(-90)`)
          .attr("text-anchor", (_, i) => (i ? "end" : "start"))
          .attr("dy", "0.71em")
          .text((d) => d),
      )
      .attr("x", (_, i) => (i ? -marginTop : -height + marginBottom));

    bubble.attr(
      "transform",
      (d) => `translate(${x(accessors.x(d))},${y(accessors.y(d))})`,
    );
  }

  function renderTransitionPaths(d) {
    const source = d;
    const targets = accessors
      .targets(d)
      .map((target) => dataById.get(accessors.id(target)));
    const links = targets.map((target) => ({
      id: accessors.id(source) + "-" + accessors.id(target),
      source,
      target,
    }));

    transitionPaths
      .selectChild(".transition-paths__links")
      .selectChildren()
      .data(links, (d) => d.id)
      .join((enter) =>
        enter.append("path").attr("class", "transition-paths__link"),
      )
      .attr("d", ({ source, target }) => {
        const x1 = x(accessors.x(source));
        const y1 = y(accessors.y(source));
        const x2 = x(accessors.x(target));
        const y2 = y(accessors.y(target));
        return `M${x1},${y1}L${x2},${y2}`;
      });

    transitionPaths
      .selectChild(".transition-paths__nodes")
      .selectChildren()
      .data([source, ...targets], accessors.id)
      .join((enter) =>
        enter
          .append("circle")
          .attr("class", "transition-paths__node")
          .attr("r", (d) => r(accessors.r(d)))
          .attr("fill", (d) => color(accessors.color(d))),
      )
      .attr(
        "transform",
        (d) => `translate(${x(accessors.x(d))},${y(accessors.y(d))})`,
      );
  }

  function resized({ inlineSize }) {
    width = inlineSize;

    x.range([marginLeft, width - marginRight]);

    delaunay = d3.Delaunay.from(
      data,
      (d) => x(accessors.x(d)),
      (d) => y(accessors.y(d)),
    );

    svg.attr("width", width).attr("viewBox", [0, 0, width, height]);

    render();
    if (iTooltip !== null) renderTransitionPaths(data[iTooltip]);
  }

  function entered(event) {
    moved(event);
  }

  function moved(event) {
    const [mx, my] = d3.pointer(event);
    const iFound = delaunay.find(mx, my);
    const d = data[iFound];
    const distance = Math.hypot(x(accessors.x(d)) - mx, y(accessors.y(d)) - my);

    if (distance > rDelaunay) {
      left();
      return;
    }

    if (iTooltip === iFound) {
      return;
    }

    iTooltip = iFound;
    renderTransitionPaths(d);
    transitionPaths.classed("visible", true);

    tip.show(generateTooltipContent(d), bubble.nodes()[iTooltip]);
  }

  function left() {
    iTooltip = null;
    transitionPaths.classed("visible", false);
    tip.hide();
  }

  function generateTooltipContent(d) {
    const { title, riskScore, medianWage, transitionPaths } = d;
    return /*html*/ `<div class="tooltip__content">
        <div class="occupation featured">
          <div class="occupation__title">${title}</div>
          <div class="occupation__info">
            <div class="info">
              <div class="info__title">Risk</div>
              <div class="occupation__risk" style="--color-risk: ${color(riskScore)}">${formatY(riskScore)}</div>
            </div>
            <div class="info">
              <div class="info__title">Median Wage</div>
              <div class="occupation__wage">${formatX(medianWage)}</div>
            </div>
          </div>
        </div>
        <div class="tooltip__section-title">Transition Paths</div>
        <div class="occupations">
        ${transitionPaths
          .map((path) => {
            const { title, riskScore, medianWage } = path;
            return /*html*/ `
            <div class="occupation">
            <div class="occupation__title">${title}</div>
            <div class="occupation__info">
              <div class="info">
                <div class="info__title">Risk</div>
                <div class="occupation__risk" style="--color-risk: ${color(riskScore)}">${formatY(riskScore)}</div>
              </div>
              <div class="info">
                <div class="info__title">Median Wage</div>
                <div class="occupation__wage">${formatX(medianWage)}</div>
              </div>
            </div>
          </div>
          `;
          })
          .join("")}
        </div>
    </div>`;
  }

  function highlight() {
    if (highlighted.size === 0) {
      bubble.attr("class", "bubble");
    } else {
      bubble.attr("class", (d) =>
        highlighted.has(accessors.id(d))
          ? "bubble highlighted"
          : "bubble muted",
      );
    }
  }

  function updateHighlighted(_) {
    highlighted = _;
    highlight();
  }

  return {
    updateHighlighted,
  };
}
