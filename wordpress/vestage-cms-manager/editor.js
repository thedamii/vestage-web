(() => {
  const sections = window.vestageSections;
  const make = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };

  const labels = {
    slider_interval_seconds: "Time between slides (seconds)",
    detail_summary_plan: "Short payment plan for the summary",
    detail_brochure: "Estate brochure (PDF)",
    detail_sizes: "Plot sizes and prices",
    detail_phone: "Call Agent phone number",
    intro_image: "Introduction photograph",
    estates_headline: "Estates carousel heading",
    team_headline: "Team section heading",
    newsletter_notice: "Newsletter signup notice"
  };

  function arrange(boxes) {
    const buckets = sections.map(()=>[]);
    const sources = [];
    for (const box of boxes) {
      const fields = Array.from(box.querySelectorAll(":scope > .inside > .acf-field"));
      // Leave custom groups with unknown controls or native ACF layouts intact.
      const indices = fields.map(field=>sections.findIndex(s=>s.matches.test(field.dataset.name || "")));
      if (!fields.length || indices.includes(-1)) continue;
      fields.forEach((field,i)=>{
        const label = field.querySelector(":scope > .acf-label > label");
        const name = field.dataset.name;
        // Keep required markers, existing instructions and customised labels intact.
        if (label && labels[name] && !label.textContent.includes(labels[name])) {
          const hint = make("small",labels[name]);
          hint.className = "vestage-caption";
          label.after(hint);
        }
        buckets[indices[i]].push(field);
      });
      sources.push(box);
    }
    const host = sources.find(box=>!box.classList.contains("closed")) || sources[0];
    if (!host) return;
    const inside = host.querySelector(":scope > .inside");
    const title = host.querySelector(".hndle");
    if (title) (title.querySelector("span") || title).textContent = "Vestage page content";
    const panel = make("div","");
    panel.className = "vestage-panel";
    const toggle = make("button","Expand all");
    toggle.type = "button";
    toggle.className = "button";
    panel.append(toggle);
    const groups = [];
    buckets.forEach((fields,index)=>{
      if (!fields.length) return;
      const section = sections[index];
      const details = document.createElement("details");
      details.open = !groups.length;
      const summary = make("summary",section.title);
      summary.prepend(make("span",String(groups.length+1).padStart(2,"0")));
      details.append(summary);
      if (section.hint) details.append(make("p",section.hint));
      const grid = make("div","");
      grid.className = "acf-fields vestage-grid";
      const names = new Map(fields.map(f=>[f.dataset.name,f]));
      for (const field of fields) {
        if (field.parentNode === grid) continue;
        grid.append(field);
        const name = field.dataset.name;
        const url = names.get(name.replace(/_(label|button)$/, "_url"));
        if (url && url !== field) {
          field.classList.add("vestage-half");
          url.classList.add("vestage-half");
          grid.append(url);
        }
      }
      details.append(grid);
      groups.push(details);
      panel.append(details);
    });
    const expanded = ()=>groups.every(group=>group.open);
    const update = ()=>{toggle.textContent = expanded() ? "Collapse all" : "Expand all";};
    groups.forEach(group=>group.addEventListener("toggle",update));
    toggle.onclick = ()=>{
      const open = !expanded();
      groups.forEach(group=>{group.open=open;});
    };
    update();
    inside.append(panel);
    sources.filter(box=>box!==host).forEach(box=>box.classList.add("vestage-empty"));
    panel.addEventListener("invalid",e=>{e.target.closest("details").open=true;},true);
    new MutationObserver(()=>{
      panel.querySelectorAll(".acf-error").forEach(field=>{field.closest("details").open=true;});
    }).observe(panel,{subtree:true,attributes:true,attributeFilter:["class"]});
  }

  function start(){
    const sets = new Map();
    document.querySelectorAll('.postbox[id^="acf-group_vestage_"]').forEach(box=>{
      if (box.matches(".acf-hidden,.hide-if-js,.hide-if-no-js,.acf-hidden-by-js") || box.closest(".vestage-empty") || box.querySelector(".vestage-panel")) return;
      // Never move a field between forms or metabox areas.
      const parent = box.parentElement;
      if (!sets.has(parent)) sets.set(parent,[]);
      sets.get(parent).push(box);
    });
    sets.forEach(arrange);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start);
  else start();
  window.acf?.addAction("ready",start,40);
})();
