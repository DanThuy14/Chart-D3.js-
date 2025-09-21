const width2 = 1200;
const height2 = 600;
const margin2 = { top: 40, right: 180, bottom: 70, left: 260 };

const q2 = d3.select("#Q2")
  .append("svg")
  .attr("width", width2)
  .attr("height", height2);

const colorScale2 = d3.scaleOrdinal()
  .range([ "#fc635d", "#5f6c6e", "#374649", "f2c90f", "#02b8a8"]);

d3.csv("data_ggsheet - data.csv").then(data => {
  data.forEach(d => {
    d["Thành tiền"] = +d["Thành tiền"];
    d["SL"] = +d["SL"];
    d["Nhóm hàng"] = `[${d["Mã nhóm hàng"]}] ${d["Tên nhóm hàng"]}`;
  });

  const sales = d3.rollups(
    data,
    v => ({
      "Thành tiền": d3.sum(v, d => d["Thành tiền"]),
      "SL": d3.sum(v, d => d["SL"])
    }),
    d => d["Nhóm hàng"]
  ).map(([k,v]) => ({ "Nhóm hàng": k, ...v }));

  sales.sort((a,b) => d3.descending(a["Thành tiền"], b["Thành tiền"]));

  const x = d3.scaleLinear()
    .domain([0, d3.max(sales, d => d["Thành tiền"])])
    .range([margin2.left, width2 - margin2.right]);

  const y = d3.scaleBand()
    .domain(sales.map(d => d["Nhóm hàng"]))
    .range([margin2.top, height2 - margin2.bottom])
    .padding(0.3);

// === Vẽ cột ===
const bars = q2.selectAll(".bar")
.data(sales)
.enter()
.append("rect")
.attr("class", "bar")
.attr("y", d => y(d["Nhóm hàng"]))
.attr("x", margin2.left)
.attr("width", d => x(d["Thành tiền"]) - margin2.left)
.attr("height", y.bandwidth())
.attr("fill", d => colorScale1(d["Nhóm hàng"]))
.on("mouseover", function (event, d) {
  tooltip.transition().duration(200).style("opacity", 0.9);
  tooltip.html(`
    <table style="border-collapse:collapse;">
      <tr>
        <td style="padding-right:8px;text-align:right;">Nhóm hàng</td>
        <td style="text-align:left;"><strong>${d["Nhóm hàng"]}</strong></td>
      </tr>
      <tr>
        <td style="padding-right:8px;text-align:right;">Doanh số bán</td>
        <td style="text-align:left;"><strong>${(d["Thành tiền"]).toLocaleString("vi-VN")}</strong></td>
      </tr>
    </table>
  `)
  .style("left", (event.pageX + 10) + "px")
  .style("top", (event.pageY - 28) + "px");
})
.on("mousemove", function (event) {
  tooltip.style("left", (event.pageX + 10) + "px")
         .style("top", (event.pageY - 28) + "px");
})
.on("mouseout", function () {
  tooltip.transition().duration(500).style("opacity", 0);
})
.on("click", function (event, d) {
  if (d3.select(this).attr("opacity") !== "1") {
    bars.attr("opacity", 0.3);   // mờ các cột khác
    d3.select(this).attr("opacity", 1); // giữ sáng cột đang chọn
  } else {
    bars.attr("opacity", 1); // reset lại
  }
});

  //tooltip
  const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0)
    .style("position", "absolute")
    .style("background", "white")
    .style("border", "1px solid #ccc")
    .style("padding", "6px 8px")
    .style("border-radius", "4px")
    .style("pointer-events", "none"); 

    // Nhãn cột
  q2.selectAll(".bar-label")
    .data(sales)
    .enter()
    .append("text")
    .attr("class", "bar-label")
    .attr("x", d => x(d["Thành tiền"]) - 8)
    .attr("y", d => y(d["Nhóm hàng"]) + y.bandwidth()/2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .text(d => `${Math.round(d["Thành tiền"]/1e6).toLocaleString("vi-VN")} triệu VND`);


  //Trục X (chuyển xuống dưới)
  const xTicks = d3.range(0, 2000000001, 500000000);
  q2.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(0,${height1 - margin1.bottom})`)
    .call(
      d3.axisBottom(x)
      .tickValues(xTicks)
        .tickSize(-(height1 - margin1.top - margin1.bottom))
        .tickFormat("")
    )
    .lower()
    .selectAll("line")
    .style("stroke", "#ccc")
    .style("stroke-opacity", 0.4)
    .style("shape-rendering", "crispEdges");

  // Trục X chính
  const xAxis = d3.axisBottom(x)
    .tickValues(xTicks)
    .tickFormat(d => `${(d / 1000000).toFixed(0)}M`);

  q2.append("g")
    .attr("transform", `translate(0,${height1 - margin1.bottom})`)
    .call(xAxis)
    .call(g => g.select(".domain").remove())
    .selectAll("text")
    .style("font-size","11px");

  // Trục Y
  q2.append("g")
    .attr("transform", `translate(${margin1.left},0)`)
    .call(d3.axisLeft(y))
    .call(g => g.select(".domain").remove())
    .selectAll("text")
    .style("font-size","11px");
});
