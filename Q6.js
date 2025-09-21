const margin = { top: 40, right: 40, bottom: 60, left: 80 };
const width = 1400;
const height = 600;

// Load và chuẩn hóa dữ liệu
d3.csv("data_ggsheet - data.csv", d => ({
    "Thời gian tạo đơn": new Date(d["Thời gian tạo đơn"]),
    "Thành tiền": +d["Thành tiền"] || 0,
    "SL": +d["SL"] || 0
})).then(data => {
    console.log("Dữ liệu đã load:", data);

    const colors = [
    "#01b8aa", "#374649", "#fc635d", "#f2c80f",
    "#5f6b6d", "#8ad4eb", "#fe9666", "#a66999",
    "#3599b8", "#dfbfbf", "#4ac5bb", "#5f6b6d",
    "#fb8281", "#f4d25a", "#7f898a", "#a4ddee"
    ];

    // Xử lý dữ liệu thêm khung giờ
    const du_lieu_co_khung_gio = data.map(d => ({
        "Khung giờ": `${d["Thời gian tạo đơn"].getHours().toString().padStart(2, '0')}:00-${d["Thời gian tạo đơn"].getHours().toString().padStart(2, '0')}:59`,
        "Ngày tạo đơn": d["Thời gian tạo đơn"].toISOString().split('T')[0], 
        "Thành tiền": d["Thành tiền"],
        "SL": d["SL"]
    }));

    // Gom nhóm theo giờ
    const du_lieu_theo_gio = du_lieu_co_khung_gio.reduce((acc, item) => {
        const gio = acc.find(d => d["Khung giờ"] === item["Khung giờ"]);
        if (gio) {
            gio["Thành tiền"] += item["Thành tiền"];
            gio["SL"] += item["SL"];
            gio["Ngày tạo đơn"].push(item["Ngày tạo đơn"]);
        } else {
            acc.push({
                "Khung giờ": item["Khung giờ"],
                "Thành tiền": item["Thành tiền"],
                "SL": item["SL"],
                "Ngày tạo đơn": [item["Ngày tạo đơn"]]
            });
        }
        return acc;
    }, []);

    // Tính trung bình
    du_lieu_theo_gio.forEach(d => {
        const so_ngay = [...new Set(d["Ngày tạo đơn"])].length;
        d["Doanh số bán TB"] = (d["Thành tiền"] / so_ngay); 
        d["Số lượng bán TB"] = d["SL"];
    });

    // Sắp xếp theo giờ
    du_lieu_theo_gio.sort((a, b) => parseInt(a["Khung giờ"].split(':')[0]) - parseInt(b["Khung giờ"].split(':')[0]));

    // Tạo SVG
    const svg = d3.select("#Q6")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom);

    const chart = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // Thang đo
    const x = d3.scaleBand()
        .domain(du_lieu_theo_gio.map(d => d["Khung giờ"]))
        .range([0, width])
        .padding(0.2);

    const y = d3.scaleLinear()
        .domain([0, d3.max(du_lieu_theo_gio, d => d["Doanh số bán TB"]) * 1.1]) 
        .range([height, 0]);

    const colorScale = d3.scaleOrdinal(d3.schemeTableau10)
        .domain(du_lieu_theo_gio.map(d => d["Khung giờ"]));

    // Tooltip
    const tooltip = d3.select("body").append("div")
        .attr("class", "tooltip")
        .style("opacity", 0)
        .style("position", "absolute")
        .style("background", "#fff")
        .style("border", "1px solid #ccc")
        .style("padding", "10px")
        .style("pointer-events", "none")
        .style("font-size", "12px");

    // Vẽ cột
    const bars = chart.selectAll(".bar")
        .data(du_lieu_theo_gio)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("x", d => x(d["Khung giờ"]))
        .attr("y", d => y(d["Doanh số bán TB"]))
        .attr("width", x.bandwidth())
        .attr("height", d => height - y(d["Doanh số bán TB"]))
        .attr("fill", (d, i) => colors[i % colors.length])  // <- gán màu theo index
        .on("mouseover", function (event, d) {
            tooltip.transition().duration(200).style("opacity", 0.95);
            tooltip.html(`
                <table style="border-collapse:collapse;">
                    <tr>
                        <td>Khung giờ:</td>
                        <td><strong>${d["Khung giờ"]}</strong></td>
                    </tr>
                    <tr>
                        <td>Doanh số TB:</td>
                        <td><strong>${d["Doanh số bán TB"].toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </strong></td>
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
            tooltip.transition().duration(400).style("opacity", 0);
        });

    // Nhãn trên cột
    chart.selectAll(".label")
        .data(du_lieu_theo_gio)
        .enter()
        .append("text")
        .attr("class", "label")
        .attr("x", d => x(d["Khung giờ"]) + x.bandwidth() / 2)
        .attr("y", d => y(d["Doanh số bán TB"]) + 15)
        .attr("text-anchor", "middle")
        .style("font-size", "12px")
        .style("fill", "white")
        .text(d => `${(d["Doanh số bán TB"]/1000).toFixed(1)}K`);

    // Trục X
    chart.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x))
        .style("font-size", "12px");

// Các mốc tick
const yTicks = d3.range(0, 900001, 200000); // 0, 200k, 400k, 600k, 800k

// Trục Y
chart.append("g")
    .call(d3.axisLeft(y)
        .tickValues(yTicks)
        .tickFormat(d => {
            if (d === 0) return "0";
            return (d / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
        })
    )
    .style("font-size", "11px");

// Grid ngang
chart.append("g")
    .attr("class", "grid")
    .call(
        d3.axisLeft(y)
            .tickValues(yTicks)   // dùng chung mốc tick với trục Y
            .tickSize(-width)
            .tickFormat("")
    )
    .lower()
    .selectAll("line")
    .style("stroke", "#ccc")
    .style("stroke-opacity", 0.4)
    .style("shape-rendering", "crispEdges");

});

