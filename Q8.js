(function(){
    d3.select("#Q8").selectAll("*").remove();
    d3.selectAll(".q8-tooltip").remove();

    d3.csv("data_ggsheet - data.csv").then(rows => {
        if (!rows || rows.length === 0) {
            d3.select("#Q8").append("div").style("color","red")
              .text("Không có dữ liệu trong data.csv");
            return;
        }

        // Parse dữ liệu
        rows.forEach(r => {
            const rawDate = r["Thời gian tạo đơn"] ?? r["Ngày"] ?? r["date"] ?? r["Date"];
            r._date = rawDate ? new Date(rawDate) : new Date(NaN);
            r._month = !isNaN(r._date) ? r._date.getMonth() + 1 : null;
            r._orderId = r["Mã đơn hàng"] ?? r["OrderID"] ?? r["order_id"];
            r._groupCode = r["Mã nhóm hàng"] ?? r["GroupCode"] ?? r["group_code"] ?? "";
            r._groupName = r["Tên nhóm hàng"] ?? r["GroupName"] ?? r["group_name"] ?? "";
        });

        // Lọc hợp lệ
        const valid = rows.filter(r => r._month !== null && r._orderId && r._groupCode && r._groupName);
        if (valid.length === 0) {
            d3.select("#Q8").append("div").style("color","red")
              .text("Không có dữ liệu hợp lệ nhóm + tháng");
            return;
        }

        // Tổng số đơn mỗi tháng
        const ordersByMonth = new Map(d3.rollups(
            valid,
            v => new Set(v.map(d => d._orderId)).size,
            d => d._month
        ));

        // Số đơn bán theo nhóm hàng
        const groupMonthMap = new Map();
        valid.forEach(r => {
            const key = `${r._month}|${r._groupCode}|${r._groupName}`;
            if (!groupMonthMap.has(key)) {
                groupMonthMap.set(key, new Set());
            }
            groupMonthMap.get(key).add(r._orderId);
        });

        const groupMonthArr = Array.from(groupMonthMap.entries()).map(([key, orderSet]) => {
            const [month, groupCode, groupName] = key.split("|");
            const so_don_ban = orderSet.size;
            const tong_don = ordersByMonth.get(+month) || 0;
            const xac_suat = tong_don > 0 ? so_don_ban / tong_don : 0;
            return { month: +month, groupCode, groupName, so_don_ban, tong_don, xac_suat };
        });

        const groups = Array.from(new Set(groupMonthArr.map(d => d.groupCode + "|" + d.groupName)))
            .map(key => {
                const [code, name] = key.split("|");
                return { groupCode: code, groupName: name };
            });

        const dataByGroup = groups.map(g => {
            const values = [];
            for (let m = 1; m <= 12; m++) {
                const rec = groupMonthArr.find(d => d.month === m && d.groupCode === g.groupCode);
                values.push({ month: m, so_don_ban: rec ? rec.so_don_ban : 0, xac_suat: rec ? rec.xac_suat : 0 });
            }
            return { groupCode: g.groupCode, groupName: g.groupName, values };
        });

        // --- Vẽ biểu đồ ---
        const width = 1000, height = 600;
        const margin = { top: 60, right: 160, bottom: 80, left: 100 };

        const svg = d3.select("#Q8").append("svg")
            .attr("width", width)
            .attr("height", height)
            .style("font-family", "Arial, sans-serif");

        const x = d3.scaleLinear()
            .domain([1, 12])
            .range([margin.left, width - margin.right]);

        const yMax = d3.max(dataByGroup, g => d3.max(g.values, v => v.xac_suat)) || 0;
       const y = d3.scaleLinear()
            .domain([0.2, 0.7])   // 20% đến 70%
            .range([height - margin.bottom, margin.top]);


        // Trục X
        svg.append("g")
            .attr("transform", `translate(0,${height - margin.bottom})`)
            .call(d3.axisBottom(x).ticks(12).tickFormat(d => `Tháng ${String(d).padStart(2,"0")}`))
            .call(g => g.select(".domain").remove())
            .call(g => g.selectAll(".tick line").remove())
            .style("font-size", "11px");

        // Trục Y
        svg.append("g")
            .attr("transform", `translate(${margin.left},0)`)
            .call(d3.axisLeft(y)
                .tickValues([0.2,0.3,0.4,0.5,0.6,0.7])
                .tickFormat(d => (d*100).toFixed(0) + "%"))
            .call(g => g.select(".domain").remove())
            .style("font-size", "11px");

        // Grid ngang
        const innerW = width - margin.left - margin.right;
        svg.append("g")
            .attr("transform", `translate(${margin.left},0)`)
            .call(d3.axisLeft(y)
                .tickValues([0.2,0.3,0.4,0.5,0.6,0.7])
                .tickSize(-innerW)
                .tickFormat(""))
            .lower()
            .selectAll("line")
            .style("stroke", "#e0e0e0")     // màu xám nhạt
            .style("stroke-dasharray", null); // bỏ nét đứt, thành đường liền

        // Tooltip
        const tooltip = d3.select("body").append("div").attr("class","q8-tooltip")
            .style("position","absolute").style("pointer-events","none")
            .style("background","#fff").style("border","1px solid #ccc")
            .style("padding","6px 10px").style("border-radius","4px")
            .style("font-size","12px").style("opacity",0);

        const color = d3.scaleOrdinal(d3.schemeTableau10);
        const lineGen = d3.line().x(d => x(d.month)).y(d => y(d.xac_suat));

        // Đường line
        svg.selectAll(".line-group")
            .data(dataByGroup)
            .enter().append("path")
            .attr("class", "line-group")
            .attr("d", d => lineGen(d.values))
            .style("fill","none")
            .style("stroke",(d,i) => color(i))
            .style("stroke-width",2);

        // Dots
        svg.selectAll(".dot")
            .data(dataByGroup.flatMap(g => g.values.map(v => ({...v, groupCode:g.groupCode, groupName:g.groupName}))))
            .enter().append("circle")
            .attr("cx", d => x(d.month))
            .attr("cy", d => y(d.xac_suat))
            .attr("r", 3)
            .style("fill", d => {
                const idx = groups.findIndex(g => g.groupCode === d.groupCode && g.groupName === d.groupName);
                return color(idx);
            })
        // Sửa lại phần mouseover của dot
      .on("mouseover", function(event, d){
          tooltip.transition().duration(100).style("opacity",1);

          const allInMonth = dataByGroup.flatMap(g => 
              g.values
              .filter(v => v.month === d.month)
              .map(v => ({
                  groupCode: g.groupCode,
                  groupName: g.groupName,
                  xac_suat: v.xac_suat
              }))
          );

          // Tooltip header
          let html = `<div style="margin-bottom:6px; text-align:left;">
                          <strong>Tháng ${String(d.month).padStart(2,"0")}</strong>
                      </div>`;

          // Mỗi dòng: dấu chấm + nội dung căn phải
          allInMonth.forEach((item,i) => {
              html += `
                  <div style="display:flex; align-items:center; margin:2px 0;">
                      <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${color(i)}; margin-right:6px;"></span>
                      <div style="flex:1; text-align:right;">
                          [${item.groupCode}] ${item.groupName} ${(item.xac_suat*100).toFixed(0)}%
                      </div>
                  </div>
              `;
          });

          tooltip.html(html)
              .style("left",(event.pageX+10)+"px")
              .style("top",(event.pageY-28)+"px");
      })

        // Legend
        const legend = svg.append("g")
            .attr("transform", `translate(${width - margin.right + 20}, ${margin.top})`);

        legend.append("text")
            .attr("x", 0)
            .attr("y", 0)
            .text("Nhóm hàng")
            .style("font-size","12px")
            .style("font-weight","bold");

        const legendItems = legend.selectAll(".legend-item")
            .data(dataByGroup).enter().append("g")
            .attr("class","legend-item")
            .attr("transform",(d,i)=>`translate(0, ${(i+1)*18})`);

        legendItems.append("circle")
            .attr("cx",6).attr("cy",12)
            .attr("r",6)
            .attr("fill",(d,i)=>color(i))
            .attr("stroke", "#fff") .attr("stroke-width", 1);

        legendItems.append("text")
            .attr("x",18).attr("y",10).attr("dy","0.35em")
            .style("font-size","10px")
            .text(d=>`[${d.groupCode}] ${d.groupName}`);

        // Title
        svg.append("text")
            .attr("x", width/2).attr("y", margin.top/2)
            .style("text-anchor","middle")
            .style("font-size","16px")
            .style("font-weight","600")

    }).catch(err => {
        console.error("Q8.js load error:", err);
        d3.select("#Q8").append("div").style("color","red").text("Lỗi load data.csv (xem console).");
    });
})();
