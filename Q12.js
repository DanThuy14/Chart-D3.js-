d3.csv("data_ggsheet - data.csv").then(data => {
    // Kích thước và lề của biểu đồ
    const margin = { top: 40, right: 40, bottom: 60, left: 80 };
    const width = 1400;
    const height = 600;

    // Xử lý dữ liệu
    const data1 = data.map(d => ({
        "Mã khách hàng": d["Mã khách hàng"],
        "Thành tiền": parseFloat(d["Thành tiền"]) || 0
    }));

    const customerSpending = Array.from(
        d3.rollup(data1,
            v => d3.sum(v, d => d["Thành tiền"]),
            d => d["Mã khách hàng"]
        ),
        ([key, value]) => ({ "Mã khách hàng": key, "Chi tiêu KH": value })
    );

    const binSize = 50000;
    const binnedData = Array.from(
        d3.rollup(customerSpending, 
            v => v.length, 
            d => Math.floor(d["Chi tiêu KH"] / binSize) * binSize
        ), 
        ([key, value]) => ({ 
            "Khoảng chi tiêu": `Từ ${key.toLocaleString()} đến ${(key + binSize).toLocaleString()}`, 
            "Số lượng KH": value,
            "Chi tiêu KH": key 
        })
    );

    binnedData.sort((a, b) => a["Chi tiêu KH"] - b["Chi tiêu KH"]);

    const svg = d3.select("#Q12")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom);

    const chart = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const x = d3.scaleBand()
        .domain(binnedData.map(d => `${d["Chi tiêu KH"] / 1000}K`))
        .range([0, width])
        .padding(0.2);

    const y = d3.scaleLinear()
        .domain([0, 1600])
        .range([height, 0]);

    const tooltip = d3.select("body").append("div")
        .attr("class", "tooltip")
        .style("opacity", 0)
        .style("position", "absolute")
        .style("background", "#fff")
        .style("border", "1px solid #ccc")
        .style("padding", "10px")
        .style("pointer-events", "none")
        .style("text-align", "left");

    const bars = chart.selectAll(".bar")
        .data(binnedData)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("x", d => x(`${d["Chi tiêu KH"] / 1000}K`))
        .attr("y", d => y(d["Số lượng KH"]))
        .attr("width", x.bandwidth())
        .attr("height", d => height - y(d["Số lượng KH"]))
        .attr("fill", "#00bcd4")
        .on("mouseover", function (event, d) {
            tooltip.transition().duration(200).style("opacity", 0.95);
            tooltip.html(`
                <table style="border-collapse:collapse;">
                    <tr>
                        <td>Mức chi trả </td>
                        <td><strong>${d["Khoảng chi tiêu"].toLocaleString("vi-VN")}</strong></td>
                    </tr>
                    <tr>
                        <td>Số lượng KH </td>
                        <td><strong>${d["Số lượng KH"].toLocaleString("vi-VN")} </strong></td>
                    </tr>
                </table>
            `)
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
        })
        .on("mouseout", function () {
            tooltip.transition().duration(500).style("opacity", 0);
        })
        .on("click", function () {
            if (d3.select(this).attr("opacity") !== "0.3") {
                bars.attr("opacity", 0.3);
                d3.select(this).attr("opacity", 1);
            } else {
                bars.attr("opacity", 1);
            }
        });

    // Trục X (ẩn tick + nhãn)
    chart.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x))
        .call(g => g.selectAll("text").remove())   // ẩn nhãn
        .call(g => g.selectAll("line").remove())   // ẩn tick
        .call(g => g.select(".domain").remove());  // ẩn trục chính

    // Trục Y
    const yAxis = d3.axisLeft(y)
        .ticks(4)
        .tickFormat(d => d.toLocaleString('en-US').replace(/,/g, '.'));

    chart.append("g")
        .call(yAxis)
        .style("font-size", "11px")
        .call(g => g.select(".domain").remove());

    // Grid ngang trùng tick Y
    chart.append("g")
        .attr("class", "grid")
        .call(
            d3.axisLeft(y)
              .tickValues(y.ticks(4))
              .tickSize(-width)
              .tickFormat("")
        )
        .lower()
        .selectAll("line")
        .style("stroke", "#e0e0e0")
        .style("stroke-dasharray", "none");
});
