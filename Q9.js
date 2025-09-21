const margin9 = { top: 30, right: 50, bottom: 50, left: 120 },
      width9 = 450,
      height9 = 200;

d3.csv("data_ggsheet - data.csv").then(data => {
  const data9 = data.map(d => ({
      "Mã đơn hàng": d["Mã đơn hàng"],
      "Nhóm hàng": `[${d["Mã nhóm hàng"]}] ${d["Tên nhóm hàng"]}`,
      "Mặt hàng": `[${d["Mã mặt hàng"]}] ${d["Tên mặt hàng"]}`
  }));

  const tong_nhom = d3.rollup(
    data9,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d["Nhóm hàng"]
  );

  const df_grouped = d3.rollup(
    data9,
    v => new Set(v.map(d => d["Mã đơn hàng"])).size,
    d => d["Nhóm hàng"],
    d => d["Mặt hàng"]
  );

  const df_result = Array.from(df_grouped).flatMap(([group, items]) =>
    Array.from(items).map(([item, count]) => ({
        "Nhóm hàng": group,
        "Mặt hàng": item,
        "don_hang_mat_hang": count,
        "tong_don_theo_nhom": tong_nhom.get(group),
        "Xác suất bán": count / tong_nhom.get(group)
    }))
  );

  df_result.sort((a, b) => b["Xác suất bán"] - a["Xác suất bán"]);

  const groupedData9 = d3.groups(df_result, d => d["Nhóm hàng"]);
  const orderedGroups9 = ["[BOT] Bột", "[SET] Set trà", "[THO] Trà hoa", "[TMX] Trà mix", "[TTC] Trà củ, quả sấy"];
  const sortedGroupedData9 = orderedGroups9
    .map(g => groupedData9.find(d => d[0] === g))
    .filter(d => d);

  // SVG chính, căn giữa
  const q9 = d3.select("#Q9")
    .append("svg")
    .attr("width", (width9 + margin9.left + margin9.right) * 3)
    .attr("height", (height9 + margin9.top + margin9.bottom) * 2)
    .style("display", "block")   // căn giữa
    .style("margin", "0 auto");  // căn giữa

  const colorScale9 = d3.scaleOrdinal(d3.schemeCategory10);
  const tooltip9 = d3.select("body").append("div")
    .attr("class", "tooltip")
    .style("opacity", 0)
    .style("position", "absolute")
    .style("background", "#fff")
    .style("border", "1px solid #ccc")
    .style("padding", "10px")
    .style("pointer-events", "none");

  const groupSpacing9 = (width9 + margin9.right);

  sortedGroupedData9.forEach(([group, data], index) => {
    const row = Math.floor(index / 3);
    const col = index % 3;

    const xOffset = col * groupSpacing9 + margin9.left;
    const yOffset = row * (height9 + margin9.bottom) + margin9.top;

    const groupChart = q9.append("g")
      .attr("transform", `translate(${xOffset},${yOffset})`);

    // Scale X theo từng nhóm
    let xScale, xAxis;
    if (group.includes("Bột")) {
        xScale = d3.scaleLinear().domain([0, 1.0]).range([0, width9 - margin9.left - margin9.right]);
        xAxis = d3.axisBottom(xScale).tickValues([0, 0.5, 1.0]).tickFormat(d => `${(d*100).toFixed(0)}%`);
    } else if (group.includes("Set trà")) {
        xScale = d3.scaleLinear().domain([0, 0.2]).range([0, width9 - margin9.left - margin9.right]);
        xAxis = d3.axisBottom(xScale).tickValues([0,0.10,0.20]).tickFormat(d => `${(d*100).toFixed(0)}%`);
    } else if (group.includes("Trà hoa")) {
        xScale = d3.scaleLinear().domain([0, 0.2]).range([0, width9 - margin9.left - margin9.right]);
        xAxis = d3.axisBottom(xScale).tickValues([0,0.2]).tickFormat(d => `${(d*100).toFixed(0)}%`);
    } else if (group.includes("Trà củ, quả sấy")) {
        xScale = d3.scaleLinear().domain([0, 0.6]).range([0, width9 - margin9.left - margin9.right]);
        xAxis = d3.axisBottom(xScale).tickValues([0,0.2,0.4,0.6]).tickFormat(d => `${(d*100).toFixed(0)}%`);
    } else if (group.includes("Trà mix")) {
        xScale = d3.scaleLinear().domain([0, 0.4]).range([0, width9 - margin9.left - margin9.right]);
        xAxis = d3.axisBottom(xScale).tickValues([0,0.2,0.4]).tickFormat(d => `${(d*100).toFixed(0)}%`);
    } else {
        xScale = d3.scaleLinear().domain([0, 1]).range([0, width9 - margin9.left - margin9.right]);
        xAxis = d3.axisBottom(xScale).tickFormat(d => `${(d*100).toFixed(0)}%`);
    }

    // Scale Y
    const y = d3.scaleBand()
      .domain(data.map(d => d["Mặt hàng"]))
      .range([0, height9])
      .padding(0.3);

    // Bars
    groupChart.append("g")
      .selectAll("rect")
      .data(data)
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", 0)
      .attr("y", d => y(d["Mặt hàng"]))
      .attr("width", d => xScale(d["Xác suất bán"]))
      .attr("height", y.bandwidth())
      .attr("fill", d => colorScale9(d["Mặt hàng"]))
      .on("mouseover", function (event, d) {
        tooltip9.transition().duration(200).style("opacity", 0.9);
        tooltip9.html(`
          <table style="border-collapse:collapse;">
            <tr>
              <td style="padding-right:8px;text-align:right;">Mặt hàng</td>
              <td style="text-align:left;"><strong>${d["Mặt hàng"]}</strong></td>
            </tr>
            <tr>
              <td style="padding-right:8px;text-align:right;">Xác suất MH/NH</td>
              <td style="text-align:left;"><strong>${(d["Xác suất bán"] * 100).toFixed(0)}%</strong></td>
            </tr>
            <tr>
              <td style="padding-right:8px;text-align:right;">Total</td>
              <td style="text-align:left;"><strong>${(d["Xác suất bán"] * 100).toFixed(0)}%</strong></td>
            </tr>
          </table>
        `)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 28) + "px");
      })
      .on("mouseout", () => tooltip9.transition().duration(500).style("opacity", 0));

    // Label %
    groupChart.append("g")
      .selectAll("text")
      .data(data)
      .enter()
      .append("text")
      .attr("class", "label")
      .attr("x", d => xScale(d["Xác suất bán"]) + 5)
      .attr("y", d => y(d["Mặt hàng"]) + y.bandwidth() / 2)
      .attr("dy", ".35em")
      .text(d => `${(d["Xác suất bán"] * 100).toFixed(0)}%`)
      .style("font-size", "10px")
      .style("fill", "black")
      .style("text-anchor", "start");

    // Trục X
    groupChart.append("g")
      .attr("transform", `translate(0,${height9})`)
      .call(xAxis)
      .style("font-size", "10px");

    // Trục Y
    groupChart.append("g")
      .call(d3.axisLeft(y))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll("line").remove())
      .selectAll("text")
      .style("font-size", "10px")
      .style("text-anchor", "end");

    // Title nhóm
    groupChart.append("text")
      .attr("x", width9 / 2 - margin9.left)
      .attr("y", -5)
      .attr("text-anchor", "middle")
      .attr("font-size", "13px")
      .attr("font-weight", "bold")
      .text(group);

    // Grid ngang
    groupChart.append("g")
      .attr("class","grid")
      .attr("transform", `translate(0,${height9})`)
      .call(
        d3.axisBottom(xScale)
          .tickValues(xAxis.tickValues())
          .tickSize(-height9)
          .tickFormat("")
      )
      .selectAll("line")
      .style("stroke","#e0e0e0")
      .style("stroke-dasharray",null);
  });
});
