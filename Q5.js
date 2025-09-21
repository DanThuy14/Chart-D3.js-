const margin5 = { top: 40, right: 40, bottom: 60, left: 80 };
const width5 = 1400;
const height5 = 600;

const q5 = d3.select("#Q5")
    .append("svg")
    .attr("width", width5)
    .attr("height", height5);

// Tooltip
const tooltip5 = d3.select("body").append("div")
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
    data.forEach(d => {
        d["Thành tiền"] = +d["Thành tiền"];
        d["Ngày tạo đơn"] = new Date(d["Thời gian tạo đơn"]);
        const dayNum = d["Ngày tạo đơn"].getDate().toString().padStart(2, "0");
        d["Ngày trong tháng"] = `Ngày ${dayNum}`;
    });

    const groupedTheoNgay = d3.groups(data, d => d["Ngày trong tháng"]);

    const doanhSoTB = groupedTheoNgay.map(([ngay, dsDon]) => {
        const soNgay = [...new Set(dsDon.map(d => d["Ngày tạo đơn"].toISOString().split("T")[0]))].length;
        const tongDoanhSo = d3.sum(dsDon, d => d["Thành tiền"]);
        return {
            "Ngày trong tháng": ngay,
            "Doanh số TB": tongDoanhSo / soNgay
        };
    });

    doanhSoTB.sort((a, b) =>
        parseInt(a["Ngày trong tháng"].split(' ')[1]) -
        parseInt(b["Ngày trong tháng"].split(' ')[1])
    );

    const x = d3.scaleBand()
        .domain(doanhSoTB.map(d => d["Ngày trong tháng"]))
        .range([margin5.left, width5 - margin5.right])
        .padding(0.2);

    const y = d3.scaleLinear()
        .domain([0, 15e6])
        .range([height5 - margin5.bottom, margin5.top]);

    // Grid ngang
    const grid = q5.append("g")
        .attr("class", "grid")
        .attr("transform", `translate(${margin5.left},0)`)
        .call(d3.axisLeft(y)
            .tickSize(-(width5 - margin5.left - margin5.right))
            .tickFormat("")
            .tickValues([0, 5e6, 10e6, 15e6])
        );
    grid.lower();
    grid.selectAll("line")
        .style("stroke", "#ccc")
        .style("stroke-opacity", 0.4)
        .style("shape-rendering", "crispEdges");

    const mau = d3.scaleOrdinal(d3.schemeCategory10);

    const cot = q5.selectAll(".bar")
        .data(doanhSoTB)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("x", d => x(d["Ngày trong tháng"]))
        .attr("y", d => y(d["Doanh số TB"]))
        .attr("width", x.bandwidth())
        .attr("height", d => y(0) - y(d["Doanh số TB"]))
        .attr("fill", d => mau(d["Ngày trong tháng"]))
        .on("mouseover", function (event, d) {
            tooltip5.transition().duration(200).style("opacity", 0.9);
            tooltip5.html(`
                <table style="border-collapse:collapse;">
                  <tr>
                    <td style="padding-right:8px;text-align:right;">Ngày trong tháng</td>
                    <td style="text-align:left;"><strong>${d["Ngày trong tháng"]}</strong></td>
                  </tr>
                  <tr>
                    <td style="padding-right:8px;text-align:right;">Doanh số bán TB</td>
                    <td style="text-align:left;">
                    <strong>${Math.round(d["Doanh số TB"]).toLocaleString("vi-VN")}</strong>
                    </td>
                  </tr>
                </table>
            `)
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
        })
        .on("mouseout", function () {
            tooltip5.transition().duration(500).style("opacity", 0);
        })
        .on("click", function (event, d) {
            if (d3.select(this).attr("opacity") !== "0.3") {
                cot.attr("opacity", 0.3);
                d3.select(this).attr("opacity", 1);
            } else {
                cot.attr("opacity", 1);
            }
        });

    // Nhãn trong cột
    q5.selectAll(".bar-label")
        .data(doanhSoTB)
        .enter()
        .append("text")
        .attr("class", "bar-label")
        .attr("x", d => x(d["Ngày trong tháng"]) + x.bandwidth() / 2)
        .attr("y", d => y(d["Doanh số TB"]) + 5) 
        .attr("transform", d => {
            const cx = x(d["Ngày trong tháng"]) + x.bandwidth() / 2;
            const cy = y(d["Doanh số TB"]) + 5;
            return `rotate(-90, ${cx}, ${cy})`;
        })
        .attr("text-anchor", "end")
        .style("font-size", "11px")
        .style("fill", "white")
        .text(d => `${(d["Doanh số TB"] / 1e6).toFixed(1)} tr`);




    // Trục X
    q5.append("g")
        .attr("transform", `translate(0,${height5 - margin5.bottom + 12})`) 
        .call(d3.axisBottom(x))
        .selectAll("text")
        .style("text-anchor", "middle")
        .attr("dy", "1.35em")
        .call(t => t.each(function(d) {
            const el = d3.select(this);
            const maxWidth = x.bandwidth(); 
            let parts = d.split(' '); 
            el.text('');
            let tspan = el.append('tspan').text(parts[0]).attr('x',0).attr('dy',0);
            if (parts[1]) tspan = el.append('tspan').text(parts[1]).attr('x',0).attr('dy','1.2em');
        }));

    // Trục Y
    q5.append("g")
        .attr("transform", `translate(${margin5.left},0)`)
        .call(d3.axisLeft(y)
            .tickValues([0, 5e6, 10e6, 15e6])
            .tickFormat(d => `${(d/1e6).toFixed(0)}M`)
        )
        .style("font-size", "11px");
});
