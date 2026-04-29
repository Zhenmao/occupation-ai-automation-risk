import bubbleChart from "./bubble-chart.js";
import { debounce } from "./utils.js";

d3.json("data/occupations.json").then((data) => {
  console.log(data);

  let highlighted = new Set();

  const loaderEl = document.querySelector("#loader");
  const bodyEl = document.querySelector("#body");
  const chartEl = document.querySelector("#chart");
  const searchEl = document.querySelector("#search");

  loaderEl.remove();
  bodyEl.removeAttribute("hidden");

  const chart = bubbleChart({
    el: chartEl,
    data,
    highlighted,
  });

  searchEl.addEventListener(
    "input",
    debounce((event) => {
      const searchTerm = event.target.value.trim();
      if (!searchTerm) {
        highlighted.clear();
      } else {
        highlighted = new Set(
          data
            .filter((d) =>
              d.title.toLowerCase().includes(searchTerm.toLowerCase()),
            )
            .map((d) => d.slug),
        );
      }
      chart.updateHighlighted(highlighted);
    }),
  );
});
