const margin3 = { top: 40, right: 40, bottom: 60, left: 80 };
const width3 = 1400;
const height3 = 600;

const q3 = d3.select("#Q3")
  .append("svg")
  .attr("width", width3)
  .attr("height", height3);

// Màu theo tháng
const colors3 = ["#02b8a8", "#37474a", "#fc635d", "#f2c90f", "#5f6c6e", "#8ad4eb",
                "#ff9666", "#a66898", "#3599b8", "#debfbf", "#4bc4ba", "#5f6c6e"];
const colorScale3 = d3.scaleOrdinal().range(colors3);

// Tooltip
const tooltip3 = d3.select("body").append("div")
  .attr("class", "tooltip")
  .style("opacity", 0)
  .style("position", "absolute")
  .style("background", "white")
  .style("border", "1px solid #ccc")
  .style("padding", "6px 8px")
  .style("border-radius", "4px")
  .style("pointer-events", "none")
  .style("font-size", "12px");

// đọc dữ liệu từ CSV
d3.csv("data_ggsheet - data.csv").then(data => {
  data.forEach(d => {
    d["Thành tiền"] = +d["Thành tiền"];
    d["SL"] = +d["SL"];
    d["Tháng_num"] = +d["Thời gian tạo đơn"].split("-")[1]; // lấy tháng từ YYYY-MM-DD
    d["Tháng"] = `Tháng ${String(d["Tháng_num"]).padStart(2, "0")}`;
  });

  // Gom nhóm theo Tháng
  const sales = d3.rollups(
    data,
    v => ({
      "Thành tiền": d3.sum(v, d => d["Thành tiền"]),
      "SL": d3.sum(v, d => d["SL"])
    }),
    d => d["Tháng"],
    d => d["Tháng_num"]
  ).map(([thang, group]) => ({
    "Tháng": thang,
    "Tháng_num": group[0][0],
    ...group[0][1]
  }));

  // Sắp xếp theo số tháng tăng dần
  sales.sort((a, b) => d3.ascending(a["Tháng_num"], b["Tháng_num"]));

  // Scale
  const x = d3.scaleBand()
    .domain(sales.map(d => d["Tháng"]))
    .range([margin3.left, width3 - margin3.right])
    .padding(0.2);

  const y = d3.scaleLinear()
    .domain([0, d3.max(sales, d => d["Thành tiền"])]).nice()
    .range([height3 - margin3.bottom, margin3.top]);

  // Cột
  const bars = q3.selectAll(".bar")
    .data(sales)
    .enter()
    .append("rect")
    .attr("class", "bar")
    .attr("x", d => x(d["Tháng"]))
    .attr("y", d => y(d["Thành tiền"]))
    .attr("width", x.bandwidth())
    .attr("height", d => y(0) - y(d["Thành tiền"]))
    .attr("fill", (d, i) => colorScale3(i))
    .on("mouseover", function (event, d) {
      tooltip3.transition().duration(200).style("opacity", 0.9);
      tooltip3.html(`
        <table style="border-collapse:collapse;">
          <tr>
            <td style="padding-right:8px;text-align:right;">Tháng</td>
            <td style="text-align:left;"><strong>${d["Tháng"]}</strong></td>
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

    .on("mouseout", function () {
      tooltip3.transition().duration(500).style("opacity", 0);
    })
    .on("click", function (event, d) {
      if (d3.select(this).attr("opacity") !== "1") {
        bars.attr("opacity", 0.3);
        d3.select(this).attr("opacity", 1);
      } else {
        bars.attr("opacity", 1);
      }
    });

  // Nhãn trên cột
  q3.selectAll(".bar-label")
    .data(sales)
    .enter()
    .append("text")
    .attr("class", "bar-label")
    .attr("x", d => x(d["Tháng"]) + x.bandwidth() / 2)
    .attr("y", d => y(d["Thành tiền"]) + 15)   //dịch vào trong cột
    .attr("text-anchor", "middle")
    .style("font-size", "12px")
    .text(d => `${Math.round(d["Thành tiền"]/1e6)} triệu VND`);

 // Trục X
  q3.append("g")
    .attr("transform", `translate(0,${height3 - margin3.bottom})`)
    .call(d3.axisBottom(x))
    .call(g => g.select(".domain").remove())   // ẩn trục chính
    .call(g => g.selectAll("line").remove());  // ẩn gạch nhỏ

  // Trục Y
  const yTicks = d3.range(0, 800000001, 200000000)    
  q3.append("g")
    .attr("transform", `translate(${margin3.left},0)`)
    .call(d3.axisLeft(y)
      .tickValues(yTicks)
      .tickFormat(d => `${(d / 1e6).toFixed(0)}M`)
    )
    .call(g => g.select(".domain").remove())
    .style("font-size", "11px");

// Grid ngang
  q3.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(${margin3.left},0)`)
    .call(
      d3.axisLeft(y)
        .tickSize(-(width3 - margin3.left - margin3.right)) 
        .tickFormat("") 
        .ticks(5)
    )
    .lower() 
    .selectAll("line")
    .style("stroke", "#ccc")
    .style("stroke-opacity", 0.4)
    .style("shape-rendering", "crispEdges");
});
