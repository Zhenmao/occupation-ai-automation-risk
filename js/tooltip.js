export default function tooltip(el) {
  const tooltip = d3.select(el).append("div").attr("class", "tooltip");

  function show(content, anchorEl) {
    tooltip.html(content).classed("visible", true);

    const anchorRect = anchorEl.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const tipRect = tooltip.node().getBoundingClientRect();

    let x = anchorRect.x - elRect.x + anchorRect.width / 2 - tipRect.width / 2;
    if (x < 0) {
      x = 0;
    } else if (x + tipRect.width > elRect.width) {
      x = elRect.width - tipRect.width;
    }

    let y = anchorRect.y - elRect.y - tipRect.height;

    tooltip.style("transform", `translate(${x}px,${y}px)`);
  }

  function hide() {
    tooltip.classed("visible", false);
  }

  return {
    show,
    hide,
  };
}
