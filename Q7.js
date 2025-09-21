const margin7 = { top: 40, right: 40, bottom: 60, left: 80 };
const width7 = 1400;
const height7 = 600;

const q7 = d3.select("#Q7")
    .append("svg")
    .attr("width", width7)
    .attr("height", height7);

// Tooltip
const tooltip7 = d3.select("body").append("div")
    .attr("class", "tooltip")
    .style("opacity", 0)
    .style("position", "absolute")
    .style("background", "#fff")
    .style("border", "1px solid #ccc")
    .style("padding", "8px")
    .style("border-radius", "4px")
    .style("pointer-events", "none")
    .style("font-size", "12px");

d3.csv("data_ggsheet - data.csv").then(data => {
    // === Chuẩn hóa dữ liệu ===
    const groupData = d3.rollup(
        data,
        v => new Set(v.map(d => d["Mã đơn hàng"])).size,
        d => d["Mã nhóm hàng"],
        d => d["Tên nhóm hàng"]
    );

    let groups = [];
    groupData.forEach((mapTen, maNhom) => {
        mapTen.forEach((count, tenNhom) => {
            groups.push({
                "Mã nhóm hàng": maNhom,
                "Tên nhóm hàng": tenNhom,
                "Nhóm hàng": `[${maNhom}] ${tenNhom}`,
                "Số đơn": count
            });
        });
    });

    const totalOrders = new Set(data.map(d => d["Mã đơn hàng"])).size;

    groups.forEach(d => {
        d["Xác suất"] = d["Số đơn"] / totalOrders;
    });

    groups.sort((a, b) => d3.descending(a["Xác suất"], b["Xác suất"]));

    // === Scale ===
    const y = d3.scaleBand()
        .domain(groups.map(d => d["Nhóm hàng"]))
        .range([margin7.top, height7 - margin7.bottom])
        .padding(0.2);

    const x = d3.scaleLinear()
    .domain([0, d3.max(groups, d => d["Xác suất"])])
    .range([margin7.left, width7 - margin7.right]);

    // Grid dọc
    const grid = q7.append("g")
        .attr("class", "grid")
        .attr("transform", `translate(0,${height7 - margin7.bottom})`)
        .call(d3.axisBottom(x)
            .tickSize(-(height7 - margin7.top - margin7.bottom))
            .tickFormat("")
        );
    grid.lower();
    grid.selectAll("line")
        .style("stroke", "#ccc")
        .style("stroke-opacity", 0.4)
        .style("shape-rendering", "crispEdges");

    // === Màu ===
    const mau7 = d3.scaleOrdinal()
        .range(["#f2c90f", "#fc635d", "#5f6c6e", "#02b8a8", "#37474a"]);

    // === Vẽ cột ngang ===
    const cot7 = q7.selectAll(".bar")
        .data(groups)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("y", d => y(d["Nhóm hàng"]))
        .attr("x", margin7.left)
        .attr("height", y.bandwidth())
        .attr("width", d => x(d["Xác suất"]) - margin7.left)
        .attr("fill", (d, i) => mau7(i))
        .on("mouseover", function(event, d) {
            tooltip7.transition().duration(200).style("opacity", 0.9);
            tooltip7.html(`
            <p>Nhóm hàng <strong>${d["Nhóm hàng"]}</strong> </p>
            Xác suất Bán <strong>${(d["Xác suất"] * 100).toFixed(0)}% </strong> </p> `)
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
        })
        .on("mouseout", function() {
            tooltip7.transition().duration(500).style("opacity", 0);
        })
        .on("click", function(event, d) {
            if (d3.select(this).attr("opacity") !== "0.3") {
                cot7.attr("opacity", 0.3);
                d3.select(this).attr("opacity", 1);
            } else {
                cot7.attr("opacity", 1);
            }
        });

    // Nhãn % ở cuối cột
    q7.selectAll(".bar-label")
        .data(groups)
        .enter()
        .append("text")
        .attr("class", "bar-label")
        .attr("x", d => x(d["Xác suất"]) -40)
        .attr("y", d => y(d["Nhóm hàng"]) + y.bandwidth() / 2)
        .attr("dominant-baseline", "middle")
        .style("font-size", "11px")
        .text(d => `${(d["Xác suất"] * 100).toFixed(1)}%`);


    // Trục X
    q7.append("g")
    .attr("transform", `translate(0,${height7 - margin7.bottom})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format(".0%")))
    .style("font-size", "11px")
    .call(g => g.select(".domain").remove())
    .call(g => g.selectAll("line").remove());
    // Trục Y
    q7.append("g")
        .attr("transform", `translate(${margin7.left},0)`)
        .call(d3.axisLeft(y))
        .style("font-size", "11px")
        .call(g => g.select(".domain").remove())  
        .call(g => g.selectAll("line").remove());
    chart.append("g")
        .attr("class", "y-axis-and-grid")
        .call(d3.axisLeft(y)
            .ticks(3)
            .tickSize(-width) // Kéo dài dấu chia thành đường ngang
            .tickFormat(d => d.toLocaleString('en-US').replace(/,/g, '.')) // Định dạng số với dấu chấm
        )
        .style("font-size", "11px");
    // Định dạng lại các đường grid để chúng mỏng và mờ
    chart.selectAll(".y-axis-and-grid .tick line")
        .style("stroke-opacity", 0.1);

    // Xóa đường "domain" của trục Y để chỉ hiển thị các đường lưới
    chart.selectAll(".y-axis-and-grid .domain")
        .style("stroke-opacity", 0);
});
