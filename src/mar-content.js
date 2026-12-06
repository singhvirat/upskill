/* ================= Maritime Domain Primer: course content ================= */
const COURSE = {
  key: "mar-course",
  title: "Maritime Domain Primer",
  tagline: "Ship management explained for software developers",
  accent: ["#0e5a8a", "#dcecf7", "#6fb3e0", "#10263a"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Maritime Domain Primer</title>',
  heroEyebrow: "Know the business you build for",
  heroTitle: "Speak the language of ship managers",
  heroText: "11 lessons on how shipping and ship management actually work: who does what, the rules ships live under, maintenance, crewing, inspections, emissions regulation, voyage reports and life at sea with limited connectivity. Each lesson ends with what it means for the software you build.",
  cheers: ["Now you can follow the superintendent's meeting.", "Domain knowledge: the moat AI can't copy.", "One more acronym decoded.", "You'd survive a day in the fleet office."],
  levels: [{ name: "Landlubber", xp: 0 }, { name: "Deck Cadet", xp: 120 }, { name: "Third Officer", xp: 260 }, { name: "Chief Officer", xp: 420 }, { name: "Superintendent", xp: 600 }, { name: "Fleet Manager", xp: 800 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
/* ===================== UNIT 1 ===================== */
{ id: "u1", title: "Unit 1 · The business", name: "How shipping works", blurb: "Owners, managers, charterers; the office and the ship.", badge: "Deck Cadet",
  lessons: [
  { id: "mar1", title: "How shipping makes money", sub: "Ships, owners, charterers", minutes: 12, goal: "Understand the commercial basics behind every feature request.",
    blocks: [
      { t: "story", title: "Floating factories that earn by the day", text: [
        "Around 80% of world trade by volume moves by sea. Ships are expensive assets (tens of millions of dollars) that earn money only while they're working, so <b>off-hire</b> time (breakdowns, detentions, unplanned repairs) hurts directly. That's why maintenance, compliance and crew quality matter so much commercially.",
        "Main ship types you'll hear about: <b>bulk carriers</b> (ore, grain, coal), <b>tankers</b> (crude, products, chemicals, gas), <b>container ships</b>, and offshore, passenger and specialised vessels. Each segment has its own rules, inspections and customers." ] },
      { t: "table", title: "Who's who", head: ["Party", "What they do"], rows: [
        ["Shipowner", "Owns the vessel (often one company per ship, for legal reasons)"],
        ["Ship manager", "Runs the vessel for the owner: technical, crewing, sometimes commercial. Often a third party paid a management fee"],
        ["Charterer", "Hires the ship to carry cargo"],
        ["Flag state", "The country where the ship is registered; its laws apply on board"],
        ["Classification society", "Sets and checks technical standards (hull, machinery); often acts for the flag"],
        ["P&amp;I club", "Mutual insurer for liabilities (crew injury, pollution, cargo claims)"]] },
      { t: "match", id: "mar1-m1", title: "Charter types", prompt: "Match each charter type.", pairs: [["Voyage charter", "Paid per cargo/voyage; owner pays fuel and port costs"], ["Time charter", "Paid per day (hire); charterer pays fuel and port costs and directs the voyages"], ["Bareboat charter", "Charterer takes the ship and provides crew and management"], ["Off-hire", "Time a time-chartered ship can't work, so hire isn't paid"]], explain: "Who pays for fuel decides who cares most about fuel efficiency data." },
      { t: "quiz", id: "mar1-x1", q: "A time-chartered vessel spends 3 days repairing an engine breakdown. Who loses most?", options: ["The charterer", "The owner/manager: the ship is off-hire, so no daily hire is paid", "The flag state", "Nobody"], answer: 1, explain: "That's why predictive maintenance and quick fault diagnosis are valuable features." },
      { t: "points", items: ["Ships earn only while working: downtime costs.", "Owner, manager, charterer, flag, class, P&amp;I.", "Charter type decides who pays for fuel and delays."] },
      { t: "task", id: "mar1-t", text: "Ask a colleague which ship types and charter types your company's customers mostly operate." }
    ] },
  { id: "mar2", title: "The ship management company", sub: "Office roles and onboard roles", minutes: 13, goal: "Know who your users are and what each one worries about.",
    blocks: [
      { t: "story", title: "Two workplaces, one ship", text: [
        "A ship manager has two workplaces: the <b>office</b> (shore) and the <b>ships</b>. Shore staff each look after several vessels; ship staff live on board for months. Your software sits between them, and most friction comes from that gap: different priorities, different connectivity, different time zones.",
        "Know your users by their worries: superintendents worry about breakdowns and inspections; crew managers about certificates and crew changes; purchasers about prices and delivery to the next port; masters about safety and paperwork." ] },
      { t: "match", id: "mar2-m1", title: "Role → main concern", prompt: "Match each role.", pairs: [["Technical superintendent", "Machinery condition, defects, dry docks, budgets for a group of vessels"], ["Marine superintendent", "Navigation, cargo operations, safety and inspections readiness"], ["Crew manager / crewing officer", "Crew planning, certificates, crew changes, wages"], ["DPA (Designated Person Ashore)", "Safety management system; direct link between ship and top management"], ["Master (captain)", "Overall command and safety on board"], ["Chief engineer", "Engine room, machinery and maintenance on board"]], explain: "Different users, different screens, different notifications." },
      { t: "sort", id: "mar2-s1", title: "Shore or ship task?", prompt: "Where does this work mostly happen?", buckets: ["Office (shore)", "On board"], short: ["Shore", "Ship"], items: [
        ["Approving a purchase order for spare parts", 0, "Purchasing and budget control are shore tasks."],
        ["Recording running hours and completing maintenance jobs", 1, "Done by engineers on board."],
        ["Planning the next crew change", 0, "Crewing department."],
        ["Writing the noon report", 1, "Bridge/engine team on board."],
        ["Comparing OPEX against budget across the fleet", 0, "Office reporting."],
        ["Daily safety rounds and drills", 1, "On board."]],
        explain: "Shipboard screens need offline support and simple input; shore screens need fleet overviews." },
      { t: "quiz", id: "mar2-x1", q: "What does OPEX mean in ship management?", options: ["Fuel only", "Daily running costs: crew, maintenance, spares, stores, insurance, management", "Purchase price of the ship", "Port charges only"], answer: 1, explain: "Owners compare OPEX per day across vessels and managers; many reports you build feed it." },
      { t: "points", items: ["Office and ship are different worlds.", "Know each role's main worry.", "Ship screens: offline, simple; office screens: overview, exceptions."] },
      { t: "task", id: "mar2-t", text: "Shadow (or interview) one superintendent or crew manager for an hour. Write down their three biggest time-wasters." }
    ] },
  { id: "mar3", title: "The rulebook", sub: "IMO conventions, flag, class, PSC", minutes: 14, goal: "Understand the layers of rules that most compliance features implement.",
    blocks: [
      { t: "story", title: "Many referees on one field", text: [
        "The <b>IMO</b> (the UN's shipping agency) writes international conventions. <b>Flag states</b> turn them into law for ships on their register. <b>Classification societies</b> check technical standards and often survey on the flag's behalf. <b>Port State Control</b> inspectors check foreign ships in their ports. Charterers and oil majors run their own <b>vetting</b> on top.",
        "Most \"compliance\" features in ship management software exist to prove to one of these referees that the rules were followed." ] },
      { t: "match", id: "mar3-m1", title: "Convention → what it covers", prompt: "Match the big conventions.", pairs: [["SOLAS", "Safety of life at sea: construction, fire safety, life-saving, navigation; includes the ISM and ISPS codes"], ["MARPOL", "Pollution prevention: oil, chemicals, sewage, garbage, air emissions (Annex VI)"], ["STCW", "Training, certification and watchkeeping standards for seafarers"], ["MLC 2006", "Seafarers' working and living conditions: contracts, hours, wages, accommodation"], ["ISM Code", "Requires each company and ship to run a Safety Management System"], ["ISPS Code", "Ship and port facility security"]], explain: "These six cover most of what your modules record." },
      { t: "quiz", id: "mar3-x1", q: "A ship registered in Liberia calls at Rotterdam. Who can inspect it there?", options: ["Only Liberia", "Port State Control officers of the Netherlands (under the Paris MOU)", "Nobody", "Only the classification society"], answer: 1, explain: "PSC checks foreign ships; detentions are public and hurt the manager's reputation." },
      { t: "points", items: ["IMO writes; flag enforces; class surveys; PSC inspects; charterers vet.", "SOLAS, MARPOL, STCW, MLC, ISM, ISPS.", "Compliance features = evidence for these referees."] },
      { t: "task", id: "mar3-t", text: "Pick one module of your product and list which convention or inspection each main screen helps with." }
    ] }
  ] },
/* ===================== UNIT 2 ===================== */
{ id: "u2", title: "Unit 2 · Running the fleet", name: "Safety, maintenance, crew", blurb: "ISM, planned maintenance and procurement, crewing.", badge: "Chief Officer",
  lessons: [
  { id: "mar4", title: "ISM and the Safety Management System", sub: "Procedures, audits, non-conformities", minutes: 13, goal: "Understand the SMS that QHSE modules are built around.",
    blocks: [
      { t: "story", title: "Say what you do, do what you say, prove it", text: [
        "The ISM Code requires the company to have a <b>Safety Management System (SMS)</b>: written procedures, clear responsibilities, reporting of accidents and near misses, emergency preparedness, maintenance, internal audits and management review.",
        "The company holds a <b>Document of Compliance (DOC)</b>; each ship holds a <b>Safety Management Certificate (SMC)</b>. Both are audited externally. Findings become <b>non-conformities</b> that must be corrected with root cause and evidence. Much of a QHSE module is this cycle: report, investigate, act, verify." ] },
      { t: "order", id: "mar4-o1", title: "Life of a non-conformity", prompt: "Order the steps.", steps: ["Auditor or inspector raises a finding", "Recorded in the system against the vessel and SMS section", "Root cause analysis", "Corrective and preventive actions assigned with due dates", "Evidence uploaded (photos, revised procedure, training record)", "Verified and closed by the office (e.g. DPA/QHSE)"], hint: "Find → analyse → act → prove → close.", explain: "Overdue corrective actions are a classic dashboard item." },
      { t: "sort", id: "mar4-s1", title: "SMS record or not?", prompt: "Sort these.", buckets: ["Part of the SMS cycle", "Not really"], short: ["SMS", "Other"], items: [
        ["Near-miss report from the engine room", 0, "Reporting near misses is a core SMS requirement."],
        ["Monthly safety committee minutes", 0, "Evidence of the system working on board."],
        ["Drill records (fire, abandon ship)", 0, "Emergency preparedness."],
        ["Freight invoice to a charterer", 1, "Commercial, not safety management."],
        ["Internal audit report and findings", 0, "The system checking itself."]],
        explain: "If it shows the system works, it's SMS evidence." },
      { t: "quiz", id: "mar4-x1", q: "What is the DPA?", options: ["A data protection officer", "Designated Person Ashore: links ship and top management on safety, with direct access to the highest level", "The port agent", "The chief engineer"], answer: 1, explain: "A key user of QHSE features." },
      { t: "points", items: ["SMS = procedures + reporting + audits + improvement.", "DOC (company) and SMC (ship).", "Non-conformity lifecycle with evidence.", "Near misses and drills are core records."] },
      { t: "task", id: "mar4-t", text: "Find how your product tracks a non-conformity from finding to closure. What's the most common reason items go overdue?" }
    ] },
  { id: "mar5", title: "Planned maintenance, class and spares", sub: "PMS, running hours, surveys, procurement", minutes: 14, goal: "Understand the technical module: why jobs, running hours and spares matter.",
    blocks: [
      { t: "story", title: "Thousands of components, one schedule", text: [
        "A ship has thousands of maintainable components. The <b>Planned Maintenance System (PMS)</b> schedules jobs by calendar (every 3 months) or <b>running hours</b> (every 8,000 hours), records what was done, and flags <b>critical equipment</b> whose failure could cause an accident.",
        "Class societies survey the ship on a cycle: <b>annual</b> surveys, an <b>intermediate</b> survey, and a <b>special/renewal survey every 5 years</b>, plus bottom inspections (dry dock). A PMS approved by class can let routine machinery surveys be credited through the maintenance records. Behind every job is <b>procurement</b>: requisitions, quotations, orders, delivery to a port the ship will actually call at." ] },
      { t: "order", id: "mar5-o1", title: "From job to spare part on board", prompt: "Order the flow.", steps: ["PMS shows a job due (e.g. purifier overhaul at 8,000 h)", "Engineer checks spares on board; stock is low", "Requisition raised on board and synced to the office", "Purchaser requests quotations from suppliers", "Order placed for delivery at a future port call", "Spares delivered, received on board, stock updated; job completed and recorded"], hint: "Job → stock → requisition → quote → order → deliver → record.", explain: "Port timing is the hard part: the ship moves while you buy." },
      { t: "sort", id: "mar5-s1", title: "Risky or fine?", prompt: "Sort these maintenance situations.", buckets: ["Fine", "Risk / finding"], short: ["Fine", "Risk"], items: [
        ["Critical equipment job overdue by 3 weeks with no postponement approval", 1, "Classic PSC/vetting finding."],
        ["Job postponed with a documented office approval and reason", 0, "Controlled deviation."],
        ["Running hours not updated for 2 months", 1, "Hour-based jobs can't be scheduled correctly."],
        ["Spare parts ordered for delivery at the next scheduled port", 0, "Normal planning."],
        ["Completed job recorded with no remarks or measurements", 1, "Weak evidence of what was actually done."]],
        explain: "Overdue critical jobs and stale running hours are top data-quality issues." },
      { t: "quiz", id: "mar5-x1", q: "Why do running hours matter so much?", options: ["Payroll", "Many machinery jobs are due by hours run, not calendar time", "Fuel billing", "Crew rest hours"], answer: 1, explain: "Stale counters mean wrong due dates." },
      { t: "points", items: ["PMS: calendar and running-hour jobs; critical equipment.", "Class surveys: annual, intermediate, 5-year renewal, dry dock.", "Procurement follows the ship's port calls.", "Overdue critical jobs and stale hours are red flags."] },
      { t: "task", id: "mar5-t", text: "Look at PMS data for one vessel: how many jobs are overdue and how fresh are the running hours?" }
    ] },
  { id: "mar6", title: "Crewing", sub: "Certificates, rotations, rest hours, wages", minutes: 13, goal: "Understand crew management: the module with the most personal data and compliance rules.",
    blocks: [
      { t: "story", title: "Twenty people, many nationalities, months at sea", text: [
        "A typical merchant ship has around 20–25 crew, often from several countries, recruited through <b>manning agencies</b>. Each seafarer needs valid <b>STCW certificates</b> for their rank, medical certificates, passport, seaman's book, visas and flag endorsements. One expired certificate can stop a crew change or cause a PSC deficiency.",
        "MLC 2006 sets working conditions: employment agreements, wages and allotments to families, repatriation, and minimum <b>rest hours</b> (at least 10 hours in any 24, and 77 in any 7 days, under STCW and MLC). Rest-hour violations are a common inspection finding." ] },
      { t: "match", id: "mar6-m1", title: "Crewing term → meaning", prompt: "Match each.", pairs: [["CoC (Certificate of Competency)", "Licence to serve in a rank, e.g. Chief Officer"], ["Crew change", "Planned swap of seafarers in a port, with flights, visas and handovers"], ["Allotment", "Part of wages paid directly to the seafarer's family"], ["Manning agent", "Company that recruits and supplies seafarers"], ["Rest hours record", "Daily log proving minimum rest was given"]], explain: "Each one is a screen, a validation rule or a report in a crewing module." },
      { t: "scenario", id: "mar6-c1", title: "The expiring certificate", prompt: "A second engineer's medical certificate expires while the vessel is mid-ocean, 20 days before the planned crew change. What should a good crewing system have done?", choices: [
        ["Nothing; it's the seafarer's responsibility", false, "The company is responsible for valid crew documents on board."],
        ["Warn the crew manager well in advance (e.g. 60/30 days), considering the contract end date and planned ports, so a renewal or earlier relief can be arranged", true, "Expiry alerts that understand the voyage plan are high-value features."],
        ["Block the seafarer's login", false, "Doesn't solve anything."]] },
      { t: "quiz", id: "mar6-x1", q: "Why is crew data especially sensitive?", options: ["It's large", "Passports, medical data, bank details, family contacts: personal and special-category data under privacy laws", "It changes often", "It's public"], answer: 1, explain: "Strict access control, audit logs, and minimal sharing (including with AI providers)." },
      { t: "points", items: ["Certificates per rank (STCW), medicals, passports, visas.", "MLC: contracts, wages, allotments, repatriation, rest hours.", "Expiry alerts tied to crew changes and voyage plans.", "Crew data = sensitive personal data."] },
      { t: "task", id: "mar6-t", text: "Check how far ahead your system warns about expiring crew documents, and whether it considers planned crew changes." }
    ] }
  ] },
/* ===================== UNIT 3 ===================== */
{ id: "u3", title: "Unit 3 · Under scrutiny", name: "Inspections and emissions", blurb: "PSC, vetting, and the decarbonisation rules.", badge: "Superintendent",
  lessons: [
  { id: "mar7", title: "Inspections and vetting", sub: "PSC detentions, SIRE 2.0, RightShip", minutes: 14, goal: "Understand why inspection readiness drives so many features.",
    blocks: [
      { t: "story", title: "Always ready for visitors", text: [
        "Ships are inspected constantly. <b>Port State Control</b> can arrive at any port; serious deficiencies lead to <b>detention</b> (the ship can't sail), and detentions are published and raise the ship's risk profile, attracting more inspections. Regional agreements like the Paris MOU and Tokyo MOU coordinate PSC.",
        "Charterers vet ships before hiring them. For tankers, <b>SIRE 2.0</b> (by OCIMF, the oil companies' forum) is a digital inspection programme that replaced the old questionnaire in 2024 and looks at human factors as well as hardware. Dry bulk charterers often rely on <b>RightShip</b> ratings. A poor result can mean no cargo." ] },
      { t: "sort", id: "mar7-s1", title: "Likely finding or fine?", prompt: "Sort what an inspector might see.", buckets: ["Likely finding", "Fine"], short: ["Finding", "Fine"], items: [
        ["Fire damper that doesn't close", 0, "Hardware deficiency; could even detain."],
        ["Rest hours records showing repeated violations", 0, "MLC/STCW issue."],
        ["Crew can explain and demonstrate the emergency procedures", 1, "Exactly what SIRE 2.0-style inspections look for."],
        ["Overdue maintenance on emergency generator", 0, "Critical equipment."],
        ["Certificates valid and easy to present", 1, "Good document control."],
        ["Garbage record book with gaps", 0, "MARPOL Annex V record-keeping."]],
        explain: "Software helps by catching these before the inspector does." },
      { t: "match", id: "mar7-m1", title: "Feature → inspection value", prompt: "Match each software feature to how it helps.", pairs: [["Pre-inspection self-assessment checklists", "Find and fix issues before the visit"], ["Fleet view of open deficiencies", "Spot vessels at risk of detention"], ["Certificate and survey due dashboard", "Nothing expires unnoticed"], ["Trend analysis of findings across the fleet", "Fix systemic causes, not just single items"]], explain: "Readiness, visibility, prevention." },
      { t: "quiz", id: "mar7-x1", q: "Why is a PSC detention so costly?", options: ["Only a fine", "Ship can't sail (off-hire, delays), it's published, and the ship's risk profile worsens so it gets inspected more", "It's private", "It only affects the crew"], answer: 1, explain: "Commercial and reputational damage." },
      { t: "points", items: ["PSC can detain; results are public.", "Tankers: SIRE 2.0 vetting; dry bulk often RightShip.", "Readiness features prevent findings.", "Fleet-wide trends fix root causes."] },
      { t: "task", id: "mar7-t", text: "Ask a marine superintendent about the last detention or vetting failure they saw, and what data would have warned them." }
    ] },
  { id: "mar8", title: "Emissions and decarbonisation", sub: "DCS, CII, EEXI, EU ETS, FuelEU", minutes: 16, goal: "Understand the emissions rules behind fuel and voyage data features.",
    blocks: [
      { t: "story", title: "Fuel data became regulatory data", text: [
        "Fuel consumption used to be an operational number. Now it drives regulation and money. The IMO <b>Data Collection System</b> requires ships of 5,000 GT and above to report fuel use. <b>EEXI</b> is a one-time technical efficiency requirement for existing ships. The <b>CII</b> rates each ship's operational carbon intensity every year from A to E against a required value that tightens each year (IMO has set reduction factors up to 21.5% in 2030, relative to 2019). A ship rated D three years in a row, or E once, needs a corrective action plan in its SEEMP.",
        "In Europe, ships calling at EU ports are in the <b>EU ETS</b>: companies must buy and surrender allowances for their emissions (phased in at 40% of 2024 emissions, 70% of 2025, and 100% from 2026 emissions, covering all intra-EU voyages and half of voyages into or out of the EU). <b>FuelEU Maritime</b> (since 2025) limits the greenhouse-gas intensity of energy used, tightening from 2% lower in 2025 to 80% lower by 2050. A global IMO <b>Net-Zero Framework</b> with a fuel standard and emissions pricing was approved in 2025, but as of December 2026 it has not been adopted; check its current status." ] },
      { t: "match", id: "mar8-m1", title: "Rule → what it measures", prompt: "Match each.", pairs: [["IMO DCS / EU MRV", "Reporting fuel consumption and emissions"], ["EEXI", "Technical design efficiency of an existing ship (one-off compliance)"], ["CII", "Annual operational carbon intensity, rated A–E"], ["EU ETS", "Paying for emissions with allowances"], ["FuelEU Maritime", "Greenhouse-gas intensity of the energy used on board"]], explain: "Same fuel and voyage data, five different calculations." },
      { t: "sort", id: "mar8-s1", title: "Affects the CII?", prompt: "Sort these operational changes.", buckets: ["Improves CII", "Worsens CII"], short: ["Better", "Worse"], items: [
        ["Slow steaming (lower speed)", 0, "Fuel use drops faster than distance."],
        ["Long waiting at anchor with generators running", 1, "Fuel burned with no distance sailed."],
        ["Hull cleaning and propeller polishing", 0, "Less resistance, less fuel."],
        ["Fouled hull after long idle period", 1, "More fuel per mile."],
        ["Weather routing to avoid heavy seas", 0, "Less fuel for the same voyage."]],
        explain: "CII is roughly CO2 emitted per unit of transport work (capacity × distance)." },
      { t: "quiz", id: "mar8-x1", q: "Why do wrong noon report fuel figures now matter more than before?", options: ["They don't", "They feed regulatory reports, CII ratings and EU ETS costs, which carry money and compliance consequences", "Only for weather", "Only for crew"], answer: 1, explain: "Data quality checks on fuel data are high-value features." },
      { t: "points", items: ["DCS/MRV report; EEXI technical; CII annual rating A–E.", "CII requirements tighten each year (to 21.5% by 2030 vs 2019).", "EU ETS: allowances, 100% from 2026 emissions; FuelEU: GHG intensity limits since 2025.", "IMO Net-Zero Framework: approved, not adopted as of Dec 2026."] },
      { t: "task", id: "mar8-t", text: "Find where fuel data enters your product and list the validation rules it has today." }
    ] },
  { id: "mar9", title: "Voyages and daily reports", sub: "Noon reports, port calls, logbooks", minutes: 12, goal: "Understand the daily operational data ships send ashore.",
    blocks: [
      { t: "story", title: "A message every noon", text: [
        "Every day at noon (ship's time), most vessels send a <b>noon report</b>: position, distance sailed, speed, fuel consumed and remaining on board (ROB), weather, and ETA. Similar reports go out on departure, arrival, at anchor and during bunkering. These feed performance monitoring, charter-party claims, emissions reporting and the office's daily overview.",
        "On voyage charters, <b>laytime</b> is the time allowed for loading and discharging; exceeding it earns the owner <b>demurrage</b>. Exact timestamps of arrival, notice of readiness and cargo operations become money, so data accuracy and timezone handling matter." ] },
      { t: "spot", id: "mar9-sp", title: "Spot the suspicious noon report", prompt: "Click every value a validation rule should question.", hint: "Compare each value with the others and with yesterday.", lines: [
        ["Vessel: MV Ocean Star   Date: 2026-12-03 12:00 LT (UTC+5)", false, ""],
        ["Position: 12°41'N 061°02'E   Distance since last noon: 310 nm", false, ""],
        ["Average speed: 22.5 kn   (24 h steaming)", true, "310 nm in 24 h is about 12.9 kn, not 22.5. One of the two values is wrong."],
        ["ME fuel consumption: 28.4 t   ROB VLSFO: 612 t (yesterday 640 t)", false, ""],
        ["ROB MGO: 95 t (yesterday 88 t, no bunkering)", true, "Fuel on board increased without bunkering: likely a typo."],
        ["ETA Fujairah: 2026-12-01 06:00", true, "ETA in the past."]] },
      { t: "quiz", id: "mar9-x1", q: "Why store report timestamps with time zone (or in UTC)?", options: ["Style", "Ships change time zones; laytime, ETAs and emissions periods need unambiguous times", "Smaller storage", "Required by JSON"], answer: 1, explain: "Ship's local time changes during the voyage." },
      { t: "points", items: ["Noon, departure, arrival, anchor, bunker reports.", "Fuel ROB, distance, speed, ETA: cross-check them.", "Laytime and demurrage make timestamps commercial.", "UTC plus the ship's local offset."] },
      { t: "task", id: "mar9-t", text: "Write 5 validation rules for noon reports (like distance vs speed, ROB vs consumption)." }
    ] },
  { id: "mar10", title: "Connectivity, data and cyber at sea", sub: "Satellite links, sync, cyber rules", minutes: 12, goal: "Design for ships' connectivity and cyber security requirements.",
    blocks: [
      { t: "story", title: "The office is always online; the ship isn't", text: [
        "Ships connect by satellite. Traditional VSAT and L-band links can be slow and costly; newer low-earth-orbit services have brought much more bandwidth to many vessels, but coverage, fair-use limits and backups still vary, and some vessels remain on slow links. Software for ships must work offline, sync efficiently (only changes, compressed), and resolve conflicts.",
        "Cyber security is regulated too: IMO requires cyber risks to be addressed in the Safety Management System, and the IACS unified requirements <b>E26 and E27</b> set cyber resilience requirements for new ships and onboard systems (applying to ships contracted from mid-2024)." ] },
      { t: "sort", id: "mar10-s1", title: "Ship-friendly design?", prompt: "Sort these.", buckets: ["Ship-friendly", "Problem at sea"], short: ["Good", "Problem"], items: [
        ["Delta sync of changed records, compressed", 0, "Small and cheap over satellite."],
        ["Re-downloading the whole crew list on every login", 1, "Wastes expensive bandwidth."],
        ["Forms that save locally and sync later", 0, "Work continues offline."],
        ["Large uncompressed photo uploads in the foreground", 1, "Blocks users; resize and queue in background."],
        ["Shared admin password for all vessels' onboard servers", 1, "Cyber risk; one leak exposes the fleet."],
        ["Conflict rules per entity documented with the office team", 0, "Predictable outcomes after sync."]],
        explain: "Same principles as the offline lessons in the mobile course, now with the business reasons." },
      { t: "quiz", id: "mar10-x1", q: "A new onboard app must connect to ship networks. What should you expect?", options: ["No security requirements", "Cyber requirements from the SMS, class (e.g. IACS E26/E27 for new ships) and the customer's IT", "Only Wi-Fi passwords", "Nothing until an incident"], answer: 1, explain: "Ask for the vessel's cyber requirements early." },
      { t: "points", items: ["Connectivity varies: design offline-first.", "Delta sync, compression, background uploads.", "Cyber risk is part of the SMS; IACS E26/E27 for new ships.", "No shared credentials across the fleet."] },
      { t: "task", id: "mar10-t", text: "Measure how much data your app syncs per vessel per day. Could it be halved?" }
    ] }
  ] },
/* ===================== UNIT 4 ===================== */
{ id: "u4", title: "Unit 4 · Capstone", name: "Think like the customer", blurb: "Turn domain knowledge into product ideas.", badge: "Fleet Manager",
  lessons: [
  { id: "mar11", title: "Capstone: a day in the fleet office", sub: "From pain points to product ideas", minutes: 20, goal: "Turn domain knowledge into feature ideas the business will value.",
    blocks: [
      { t: "story", title: "Your domain interview", text: ["Domain knowledge becomes valuable when you turn it into better products. Spend time with real users, find the repetitive, error-prone or slow parts of their day, and connect them to what you can build, including AI features from the AI Product Engineering course." ] },
      { t: "match", id: "mar11-m1", title: "Pain point → feature idea", prompt: "Match each pain point to a sensible feature.", pairs: [["Superintendent reads 50 defects before each vessel visit", "AI summary with links to source defects"], ["Crew certificates expire unnoticed before crew changes", "Expiry alerts tied to contract end and planned ports"], ["Noon report typos distort CII and ETS figures", "Validation rules and anomaly flags at entry"], ["Inspection findings repeat across the fleet", "Fleet trend dashboard with root-cause categories"], ["Spares arrive at the wrong port", "Procurement tied to the voyage schedule"]], explain: "Each idea starts from a real user's pain." },
      { t: "task", id: "mar11-t1", text: "Interview two users (one office, one ex-seafarer if possible). Note their top 3 pain points each." },
      { t: "task", id: "mar11-t2", text: "Write three feature ideas, each with user, pain, data needed and how you'd measure success." },
      { t: "task", id: "mar11-t3", text: "Pick the best one as input for your AI Product Engineering capstone." },
      { t: "quiz", id: "mar11-x1", q: "Why does domain knowledge protect your career in the AI era?", options: ["It doesn't", "AI can write code, but knowing which problems matter and how the business works lets you decide what to build", "It replaces coding", "Certificates"], answer: 1, explain: "Problem selection is the scarce skill." },
      { t: "points", items: ["Talk to users; find repetitive, risky, slow work.", "Ideas = user + pain + data + measure.", "Then take the Final exam tab."] }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Maritime Domain Primer final exam", pass: 80, questions: [
  { topic: "Business", q: "A time-chartered ship broken down for 3 days is…", options: ["Earning double", "Off-hire: hire isn't paid", "Exempt from rules", "Detained by class"], answer: 1, explain: "Downtime costs the owner." },
  { topic: "Business", q: "On a time charter, who usually pays for fuel?", options: ["Owner", "Charterer", "Flag state", "Class"], answer: 1, explain: "Which is why charterers care about fuel data." },
  { topic: "Roles", q: "Who looks after machinery condition and defects for a group of vessels?", options: ["Crew manager", "Technical superintendent", "DPA", "Purchaser"], answer: 1, explain: "Key user of technical modules." },
  { topic: "Roles", q: "The DPA is…", options: ["Data Protection Analyst", "Designated Person Ashore for the SMS", "Deck Purchasing Agent", "Dry dock planner"], answer: 1, explain: "ISM requirement." },
  { topic: "Rules", q: "Which convention covers seafarers' working and living conditions?", options: ["SOLAS", "MLC 2006", "MARPOL", "ISPS"], answer: 1, explain: "Contracts, wages, rest hours, accommodation." },
  { topic: "Rules", q: "Which MARPOL annex covers air emissions?", options: ["Annex I", "Annex VI", "Annex V", "Annex IV"], answer: 1, explain: "Includes EEXI, CII, DCS." },
  { topic: "Rules", q: "Who inspects foreign ships in a country's ports?", options: ["Flag state", "Port State Control", "P&I club", "Charterer"], answer: 1, explain: "And can detain them." },
  { topic: "ISM", q: "The ship's ISM certificate is the…", options: ["DOC", "SMC", "ISSC", "CoC"], answer: 1, explain: "DOC is the company's." },
  { topic: "ISM", q: "A non-conformity is closed when…", options: ["It's recorded", "Corrective action is done, evidenced and verified", "The auditor leaves", "After 30 days automatically"], answer: 1, explain: "Evidence and verification." },
  { topic: "PMS", q: "Many machinery jobs fall due by…", options: ["Crew rank", "Running hours", "Port calls", "Weather"], answer: 1, explain: "Keep counters fresh." },
  { topic: "Class", q: "A ship's class renewal (special) survey is every…", options: ["1 year", "5 years", "10 years", "Never"], answer: 1, explain: "With annual and intermediate surveys in between." },
  { topic: "Crewing", q: "Minimum rest under STCW/MLC is…", options: ["6 h per day", "10 h in any 24 h and 77 h in any 7 days", "8 h per day", "No rule"], answer: 1, explain: "A frequent inspection finding." },
  { topic: "Crewing", q: "An allotment is…", options: ["A cabin", "Part of wages paid to the seafarer's family", "A port fee", "A spare part"], answer: 1, explain: "Common crewing payroll feature." },
  { topic: "Vetting", q: "SIRE 2.0 is…", options: ["A flag registry", "OCIMF's digital tanker inspection programme", "A crew certificate", "A fuel standard"], answer: 1, explain: "Live since 2024." },
  { topic: "Emissions", q: "CII rates ships…", options: ["Once at build", "Annually from A to E on operational carbon intensity", "By crew size", "By flag"], answer: 1, explain: "Requirements tighten yearly." },
  { topic: "Emissions", q: "A ship rated E for one year, or D three years running, needs…", options: ["Nothing", "A corrective action plan in its SEEMP", "To be scrapped", "A new flag"], answer: 1, explain: "Under MARPOL Annex VI." },
  { topic: "Emissions", q: "Under the EU ETS, voyages between an EU and a non-EU port count…", options: ["0%", "50% of emissions", "100%", "Only at berth"], answer: 1, explain: "Intra-EU voyages count 100%." },
  { topic: "Emissions", q: "FuelEU Maritime limits…", options: ["Ship speed", "The GHG intensity of energy used on board", "Crew numbers", "Cargo weight"], answer: 1, explain: "Tightening from 2025 to 2050." },
  { topic: "Reports", q: "Noon report: 310 nm in 24 h with 22.5 kn average speed is…", options: ["Consistent", "Inconsistent: 310 nm/24 h ≈ 12.9 kn", "Normal for tankers", "Impossible to check"], answer: 1, explain: "Cross-field validation." },
  { topic: "Connectivity", q: "Best sync design for ships?", options: ["Full download every login", "Offline-first with compressed delta sync and conflict rules", "Online-only", "Email attachments"], answer: 1, explain: "Bandwidth and reliability vary." }
] };
