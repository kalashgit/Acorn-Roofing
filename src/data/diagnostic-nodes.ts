export type UrgencyLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW–MED";
export type DispatchCategory = "Emergency review" | "Priority assessment" | "Scheduled assessment" | "Routine assessment";

export interface DiagnosticNode {
  id: "01" | "02" | "03" | "04" | "05";
  number: string;
  name: string;
  coordinates: { cx: number; cy: number };
  urgency: UrgencyLevel;
  description: string;
  warningSigns: [string, string, string];
  repairProtocol: string;
  dispatchCategory: DispatchCategory;
  technicalReview: "PROPOSED — REQUIRES ROOFING PROFESSIONAL APPROVAL";
}

export const DIAGNOSTIC_NODES: DiagnosticNode[] = [
  {
    id: "01",
    number: "01",
    name: "Ridge & Pitched Tiles",
    coordinates: { cx: 330, cy: 115 },
    urgency: "HIGH",
    description: "The ridge and pitched covering form the primary weather-facing surface of the roof.",
    warningSigns: ["Displaced or loose ridge tiles", "Cracked, slipped or missing roof tiles", "Visible gaps or signs of water ingress"],
    repairProtocol: "Proposed inspection: assess ridge bedding or mechanical fixings, adjacent tiles and the roof underlay; trace any signs of water ingress before specifying repair work.",
    dispatchCategory: "Priority assessment",
    technicalReview: "PROPOSED — REQUIRES ROOFING PROFESSIONAL APPROVAL",
  },
  {
    id: "02",
    number: "02",
    name: "Chimney & Lead Flashing",
    coordinates: { cx: 215, cy: 155 },
    urgency: "HIGH",
    description: "The junction between chimney masonry and roof covering is a common point requiring careful weatherproofing inspection.",
    warningSigns: ["Damp staining around a chimney breast", "Cracked, lifted or split flashing", "Deteriorating mortar around the chimney"],
    repairProtocol: "Proposed inspection: examine flashing condition and joints, chimney masonry, mortar and surrounding roof covering to identify the likely route of water entry.",
    dispatchCategory: "Priority assessment",
    technicalReview: "PROPOSED — REQUIRES ROOFING PROFESSIONAL APPROVAL",
  },
  {
    id: "03",
    number: "03",
    name: "Flat Roof / Extension",
    coordinates: { cx: 610, cy: 275 },
    urgency: "MEDIUM",
    description: "Flat roof coverings and drainage details should be assessed together, including perimeter junctions.",
    warningSigns: ["Persistent ponding after rainfall", "Blistering, splits or lifting to the membrane", "Internal ceiling marks beneath the extension"],
    repairProtocol: "Proposed inspection: assess the membrane, drainage outlets, perimeter details and roof deck; establish whether defects are localised or more extensive.",
    dispatchCategory: "Scheduled assessment",
    technicalReview: "PROPOSED — REQUIRES ROOFING PROFESSIONAL APPROVAL",
  },
  {
    id: "04",
    number: "04",
    name: "Fascia, Soffits & Gutters",
    coordinates: { cx: 475, cy: 220 },
    urgency: "LOW–MED",
    description: "Eaves components manage roof-edge drainage and help protect the roof structure.",
    warningSigns: ["Overflowing or leaking gutter joints", "Sagging gutters or loose brackets", "Peeling, damaged or deteriorating fascia finishes"],
    repairProtocol: "Proposed inspection: check gutter alignment, joints and brackets, fascia condition, soffit condition and relevant ventilation openings.",
    dispatchCategory: "Routine assessment",
    technicalReview: "PROPOSED — REQUIRES ROOFING PROFESSIONAL APPROVAL",
  },
  {
    id: "05",
    number: "05",
    name: "Active Interior Leak",
    coordinates: { cx: 330, cy: 230 },
    urgency: "CRITICAL",
    description: "Water entering the occupied interior needs prompt attention and a safe assessment of the affected area.",
    warningSigns: ["Active dripping or visible water entry", "Ceiling staining that is spreading", "Water near lights, sockets or other electrical fittings"],
    repairProtocol: "Proposed response: prioritise occupant safety, identify the affected area and trace the likely ingress route before planning roof access or repair. If water is near electrical fittings, do not touch the fittings or wet area; isolate power only if it is safe to do so and contact an appropriately qualified electrician or emergency service.",
    dispatchCategory: "Emergency review",
    technicalReview: "PROPOSED — REQUIRES ROOFING PROFESSIONAL APPROVAL",
  },
];

export const PROPERTY_TYPES = ["Terraced", "Semi-Detached", "Detached", "Flat Extension / Commercial"] as const;
export const TRIAGE_URGENCIES = ["Active Leak (ASAP)", "Planning Repair", "Routine Inspection"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];
export type TriageUrgency = (typeof TRIAGE_URGENCIES)[number];
