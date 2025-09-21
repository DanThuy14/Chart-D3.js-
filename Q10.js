(function() {
    d3.select("#Q10").selectAll("*").remove();
    d3.selectAll(".q10-tooltip").remove();

    const configs = {
        margin: { top: 40, right: 30, bottom: 50, left: 50 },
        chartWidth: 500,
        chartHeight: 300,
        cols: 3,
        file: "data_ggsheet - data.csv"
    };

    const tooltip = d3.select("body").append("div")
        .attr("class", "q10-tooltip")
        .style("opacity", 0)
        .style("position", "absolute")
        .style("background", "rgba(255, 255, 255, 0.95)")
        .style("border", "1px solid #ccc")
        .style("padding", "8px")
        .style("border-radius", "4px")
        .style("pointer-events", "none")
        .style("font-size", "12px");

    d3.csv(configs.file).then(rows => {
        if (!rows || rows.length === 0) {
            d3.select("#Q10").append("div").style("color", "red").text("Không có dữ liệu trong data.csv");
            return;
        }

        const validData = rows.filter(r => 
            r["Thời gian tạo đơn"] && 
            r["Mã đơn hàng"] && 
            r["Mã nhóm hàng"] && 
            r["Tên nhóm hàng"] &&
            r["Mã mặt hàng"] &&
            r["Tên mặt hàng"]
        ).map(r => ({
            _date: new Date(r["Thời gian tạo đơn"]),
            _month: new Date(r["Thời gian tạo đơn"]).getMonth() + 1,
            _orderId: r["Mã đơn hàng"].trim(),
            _groupCode: r["Mã nhóm hàng"].trim(),
            _groupName: r["Tên nhóm hàng"].trim(),
            _itemCode: r["Mã mặt hàng"].trim(),
            _itemName: r["Tên mặt hàng"].trim(),
        }));
        
        if (validData.length === 0) {
            d3.select("#Q10").append("div").style("color", "red").text("Không có dữ liệu hợp lệ cho Q10");
            return;
        }

        const months = d3.range(1, 13);
        const monthLabels = months.map(m => `T${String(m).padStart(2, '0')}`);

        const groupMonthlyOrdersMap = new Map();
        d3.rollups(
            validData,
            v => new Set(v.map(d => d._orderId)).size,
            d => d._groupCode + "|" + d._groupName,
            d => d._month
        ).forEach(([groupKey, arrMonth]) => {
            arrMonth.forEach(([month, countOrders]) => {
                groupMonthlyOrdersMap.set(groupKey + "|" + month, countOrders);
            });
        });

        const itemMonth = d3.rollups(
            validData,
            v => new Set(v.map(d => d._orderId)).size,
            d => d._groupCode + "|" + d._groupName,
            d => d._itemCode + "|" + d._itemName,
            d => d._month
        ).flatMap(([groupKey, arrItem]) =>
            arrItem.flatMap(([itemKey, arrMonth2]) =>
                arrMonth2.map(([month, countOrders]) => {
                    const [itemCode, itemName] = itemKey.split("|");
                    const [groupCode, groupName] = groupKey.split("|");
                    const totalGroupOrders = groupMonthlyOrdersMap.get(groupKey + "|" + month) || 0;
                    return {
                        groupKey,
                        groupCode,
                        groupName,
                        itemCode,
                        itemName,
                        month,
                        orderCount: countOrders,
                        totalGroupOrders,
                        probability: totalGroupOrders > 0 ? countOrders / totalGroupOrders : 0
                    };
                })
            )
        );
        
        const groups = Array.from(new Set(itemMonth.map(d => d.groupKey)))
            .map(gk => {
                const parts = gk.split("|");
                return { groupKey: gk, groupCode: parts[0], groupName: parts[1] };
            });

        // Đảo lại thứ tự cho Set trà và Trà củ quả sấy
        const setTraIndex = groups.findIndex(g => g.groupName.includes("Set trà"));
        const ttcIndex = groups.findIndex(g => g.groupName.includes("Trà củ, quả sấy"));
        if (setTraIndex !== -1 && ttcIndex !== -1) {
            [groups[setTraIndex], groups[ttcIndex]] = [groups[ttcIndex], groups[setTraIndex]];
        }

        const rowsCount = Math.ceil(groups.length / configs.cols);
        const totalWidth = configs.cols * configs.chartWidth;
        const totalHeight = rowsCount * configs.chartHeight + configs.margin.top;

        const svgAll = d3.select("#Q10")
            .append("svg")
            .attr("width", totalWidth)
            .attr("height", totalHeight);

        const color = d3.scaleOrdinal(d3.schemeTableau10);

        groups.forEach((g, gi) => {
            const dataG = itemMonth.filter(d => d.groupKey === g.groupKey);
            const itemsOfGroup = Array.from(new Set(dataG.map(d => d.itemCode + "|" + d.itemName)))
                .map(itemKey => ({ 
                    itemKey, 
                    itemCode: itemKey.split("|")[0], 
                    itemName: itemKey.split("|")[1] 
                }));

            const dataCurves = itemsOfGroup.map(itm => {
                const values = months.map(m => {
                    const rec = dataG.find(d => d.itemCode === itm.itemCode && d.month === m);
                    return { month: m, probability: rec ? rec.probability : 0 };
                });
                return { itemKey: itm.itemKey, ...itm, values };
            });

            const gx = (gi % configs.cols) * configs.chartWidth + configs.margin.left;
            const gy = Math.floor(gi / configs.cols) * configs.chartHeight + configs.margin.top;

            const gChart = svgAll.append("g")
                .attr("transform", `translate(${gx},${gy})`);

            gChart.append("text")
                .attr("x", (configs.chartWidth - configs.margin.left - configs.margin.right) / 2)
                .attr("y", -configs.margin.top / 2)
                .attr("text-anchor", "middle")
                .style("font-size", "14px")
                .style("font-weight", "600")
                .text(`[${g.groupCode}] ${g.groupName}`);

            const xScale = d3.scalePoint()
                .domain(months)
                .range([0, configs.chartWidth - configs.margin.left - configs.margin.right])
                .padding(0.5);

            let yScale, yAxis;
            const chartContentHeight = configs.chartHeight - configs.margin.top - configs.margin.bottom;

            if (g.groupName.includes("Bột")) {
                yScale = d3.scaleLinear().domain([0.8, 1.2]).range([chartContentHeight - 10, 0]);
                yAxis = d3.axisLeft(yScale).tickValues([0.8, 1.0, 1.2]).tickFormat(d => `${(d * 100).toFixed(0)}%`);
            } else if (g.groupName.includes("Set trà")) {
                yScale = d3.scaleLinear().domain([0.05, 0.25]).range([chartContentHeight - 10, 0]);
                yAxis = d3.axisLeft(yScale).tickValues([0.05, 0.10, 0.15, 0.20, 0.25]).tickFormat(d => `${(d * 100).toFixed(0)}%`);
            } else if (g.groupName.includes("Trà hoa")) {
                yScale = d3.scaleLinear().domain([0.1, 0.35]).range([chartContentHeight - 10, 0]);
                yAxis = d3.axisLeft(yScale).tickValues([0.1,0.2,0.3]).tickFormat(d => `${(d * 100).toFixed(0)}%`);
            } else if (g.groupName.includes("Trà củ, quả sấy")) {
                yScale = d3.scaleLinear().domain([0.4, 0.80]).range([chartContentHeight - 10, 0]);
                yAxis = d3.axisLeft(yScale).tickValues([0.4,0.6,0.8]).tickFormat(d => `${(d * 100).toFixed(0)}%`);
            } else if (g.groupName.includes("Trà mix")) {
                yScale = d3.scaleLinear().domain([0.2, 0.60]).range([chartContentHeight - 10, 0]);
                yAxis = d3.axisLeft(yScale).tickValues([0.2,0.4,0.6]).tickFormat(d => `${(d * 100).toFixed(0)}%`);
            }

            gChart.append("g")
                .attr("transform", `translate(0,${configs.chartHeight - configs.margin.top - configs.margin.bottom + 10})`)
                .call(d3.axisBottom(xScale).tickValues(months).tickFormat(d => monthLabels[d - 1]))
                .call(g => g.select(".domain").remove())
                .style("font-size", "11px");

            gChart.append("g")
                .call(yAxis)
                .call(g => g.select(".domain").remove())
                .style("font-size", "11px");

            gChart.append("g")
                .call(d3.axisLeft(yScale)
                    .tickSize(-(configs.chartWidth - configs.margin.left - configs.margin.right))
                    .tickValues(yAxis.tickValues())
                    .tickFormat(""))
                .lower()
                .selectAll("line")
                .style("stroke", "#ccc")
                .style("stroke-dasharray", "none");

            dataCurves.forEach((curve, ii) => {
                const lineGen = d3.line()
                    .x(d => xScale(d.month))
                    .y(d => yScale(d.probability));

                gChart.append("path")
                    .datum(curve.values)
                    .attr("fill", "none")
                    .attr("stroke", color(ii))
                    .attr("stroke-width", 2)
                    .attr("d", lineGen);

                gChart.selectAll(`.dot-${ii}`)
                    .data(curve.values)
                    .enter()
                    .append("circle")
                    .attr("class", "data-dot")
                    .attr("cx", d => xScale(d.month))
                    .attr("cy", d => yScale(d.probability))
                    .attr("r", 3)
                    .attr("fill", color(ii))
                    .on("mouseover", function(event, d) {
                        tooltip.transition().duration(100).style("opacity", 1);

                        // Lấy toàn bộ item của group hiện tại tại tháng d.month
                        const allInMonth = dataCurves.map((curve, idx) => {
                            const rec = curve.values.find(v => v.month === d.month);
                            return {
                                itemCode: curve.itemCode,
                                itemName: curve.itemName,
                                probability: rec ? rec.probability : 0,
                                color: color(idx)
                            };
                        });

                        // Header
                        let html = `<div style="margin-bottom:6px; text-align:left;">
                                        <strong>Tháng ${String(d.month).padStart(2,"0")}</strong>
                                    </div>`;

                        // Dòng chi tiết
                        allInMonth.forEach(item => {
                            html += `
                                <div style="display:flex; align-items:center; margin:2px 0;">
                                    <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${item.color}; margin-right:6px;"></span>
                                    <div style="flex:1; text-align:right;">
                                        [${item.itemCode}] ${item.itemName} ${(item.probability*100).toFixed(0)}%
                                    </div>
                                </div>
                            `;
                        });

                        tooltip.html(html)
                            .style("left",(event.pageX+10)+"px")
                            .style("top",(event.pageY-28)+"px");
                    })
                    .on("mouseout", function() {
                        tooltip.transition().duration(300).style("opacity", 0);
                    });
            });
        });
    });
})();
