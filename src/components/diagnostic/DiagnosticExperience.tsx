import { useMemo, useReducer, useRef } from "react";
import EnquiryForm from "./EnquiryForm";
import {
  DIAGNOSTIC_NODES,
  PROPERTY_TYPES,
  TRIAGE_URGENCIES,
  type DiagnosticNode,
  type PropertyType,
  type TriageUrgency,
} from "@/data/diagnostic-nodes";

interface DiagnosticState {
  selectedZoneId: DiagnosticNode["id"];
  propertyType: PropertyType;
  urgency: TriageUrgency;
  postcode: string;
}

type DiagnosticAction =
  | { type: "select-zone"; zoneId: DiagnosticNode["id"] }
  | { type: "set-property"; propertyType: PropertyType }
  | { type: "set-urgency"; urgency: TriageUrgency }
  | { type: "set-postcode"; postcode: string }
  | { type: "flag-leak" };

const initialState: DiagnosticState = {
  selectedZoneId: "01",
  propertyType: "Semi-Detached",
  urgency: "Planning Repair",
  postcode: "",
};

function reducer(state: DiagnosticState, action: DiagnosticAction): DiagnosticState {
  switch (action.type) {
    case "select-zone":
      return { ...state, selectedZoneId: action.zoneId };
    case "set-property":
      return { ...state, propertyType: action.propertyType };
    case "set-urgency":
      return { ...state, urgency: action.urgency };
    case "set-postcode":
      return { ...state, postcode: action.postcode.toUpperCase().slice(0, 10) };
    case "flag-leak":
      return { ...state, selectedZoneId: "05", urgency: "Active Leak (ASAP)" };
    default:
      return state;
  }
}

const urgencyClass: Record<DiagnosticNode["urgency"], string> = {
  CRITICAL: "urgency-critical",
  HIGH: "urgency-high",
  MEDIUM: "urgency-medium",
  "LOW–MED": "urgency-low",
};

function RoofDiagram({
  selected,
  onSelect,
}: {
  selected: DiagnosticNode["id"];
  onSelect: (id: DiagnosticNode["id"]) => void;
}) {
  return (
    <div className="diagnostic-diagram" aria-label="Interactive roof diagnostic diagram">
      <div className="diagnostic-diagram-topline">
        <span>FIG 02 / ROOF ASSEMBLY</span>
        <span>SELECT A NUMBERED ZONE</span>
      </div>
      <svg className="roof-svg" viewBox="0 0 800 500" role="group" aria-labelledby="roof-svg-title roof-svg-desc">
        <title id="roof-svg-title">Interactive roof cross-section</title>
        <desc id="roof-svg-desc">Select one of five numbered roof areas: ridge tiles, chimney flashing, flat roof, eaves components or an active interior leak.</desc>
        <defs>
          <pattern id="roof-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0V9" stroke="#CBD5E1" strokeWidth="1" />
          </pattern>
          <pattern id="insulation-hatch" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 4 4 0 8 4 4 8Z" fill="none" stroke="#94A3B8" strokeWidth=".8" />
          </pattern>
        </defs>
        <g className="drawing-lines" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" strokeLinecap="square">
          <path d="M86 236 330 76 575 236" />
          <path d="M105 236 330 91 556 236" stroke="#64748B" strokeWidth="1.5" />
          <path d="M122 229V402H545V229" />
          <path d="M122 402H545M145 402V253H522V402" stroke="#64748B" strokeWidth="1.5" />
          <path d="M146 253 330 132 520 253" strokeDasharray="5 5" stroke="#94A3B8" />
          <path d="M180 253V402M480 253V402M180 310H480" stroke="#64748B" strokeWidth="1.5" />
          <path d="M245 402V315H310V402M260 315V402M340 402V315H405V402" />
          <path d="M275 315V402M370 315V402" />
          <path d="M235 178V92H278V150M228 92H285M228 101H285" />
          <path d="M220 178 235 166 278 166 292 178" stroke="#D97706" />
          <path d="M575 260H725V402H545" />
          <path d="M575 260H725M575 269H725" />
          <path d="M575 269V284M725 269V284" />
          <path d="M86 236H575M98 226H563" stroke="#64748B" strokeWidth="1.5" />
          <path d="M88 236 78 246M575 236 585 246" />
          <path d="M330 76V62M319 65H341M316 72H344" />
          <path d="M122 402H545" strokeDasharray="5 5" />
          <path d="M160 265H505V295H160Z" fill="url(#insulation-hatch)" stroke="#94A3B8" strokeWidth="1" />
          <path d="M154 402V421H520V402" stroke="#64748B" strokeWidth="1.5" />
          <path d="M154 421H520" />
          <path d="M575 260V250H725V260" stroke="#D97706" />
        </g>
        <g className="roof-fills">
          <path d="M86 236 330 76 575 236 556 236 330 91 105 236Z" fill="#F1F5F9" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M235 178V92H278V150L266 158V103H247V171Z" fill="#F1F5F9" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M575 260H725V269H575Z" fill="#F1F5F9" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M160 265H505V295H160Z" fill="url(#insulation-hatch)" opacity=".8" />
          <path d="M180 310H480V402H180Z" fill="#FFFFFF" opacity=".45" />
        </g>
        <g className="diagram-labels" fill="#475569" fontFamily="monospace" fontSize="11" letterSpacing="1.2">
          <text x="332" y="52" textAnchor="middle">RIDGE TILE</text>
          <text x="206" y="82" textAnchor="end">CHIMNEY</text>
          <text x="206" y="194" textAnchor="end">LEAD FLASHING</text>
          <text x="650" y="246" textAnchor="middle">FLAT ROOF</text>
          <text x="600" y="302">MEMBRANE</text>
          <text x="485" y="212" textAnchor="end">GUTTER</text>
          <text x="485" y="232" textAnchor="end">FASCIA / SOFFIT</text>
          <text x="330" y="350" textAnchor="middle">ROOF SPACE</text>
          <text x="330" y="386" textAnchor="middle">CEILING / INTERIOR</text>
          <text x="95" y="445">SECTION A—A</text>
          <text x="720" y="445" textAnchor="end">SCHEMATIC / NOT TO SCALE</text>
        </g>
        <g className="diagram-dimensions" fill="none" stroke="#94A3B8" strokeWidth="1">
          <path d="M86 464H725M86 459V469M725 459V469" />
          <path d="M55 76V402M50 76H60M50 402H60" />
        </g>
        <g className="leak-animation" aria-hidden="true">
          <path d="M330 245C322 258 324 265 330 268C336 265 338 258 330 245Z" />
          <path d="M348 250C342 260 343 265 348 267" />
          <path d="M312 251C306 261 307 266 312 268" />
        </g>
        {DIAGNOSTIC_NODES.map((node) => {
          const active = selected === node.id;
          const label = node.id === "01" ? { x: 368, y: 112, anchor: "start" as const }
            : node.id === "02" ? { x: 175, y: 128, anchor: "end" as const }
            : node.id === "03" ? { x: 650, y: 330, anchor: "middle" as const }
            : node.id === "04" ? { x: 515, y: 182, anchor: "start" as const }
            : { x: 365, y: 240, anchor: "start" as const };
          return (
            <g
              key={node.id}
              className={`diagnostic-hotspot ${active ? "is-selected" : ""} ${node.id === "05" ? "is-emergency" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`Select zone ${node.number}: ${node.name}. Urgency ${node.urgency}.`}
              aria-pressed={active}
              onClick={() => onSelect(node.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(node.id);
                }
              }}
            >
              {active && <path className="hotspot-leader" d={`M${node.coordinates.cx} ${node.coordinates.cy} L${label.x} ${label.y}`} />}
              <circle className="hotspot-pulse" cx={node.coordinates.cx} cy={node.coordinates.cy} r="23" />
              <circle className="hotspot-hit" cx={node.coordinates.cx} cy={node.coordinates.cy} r="20" />
              <circle className="hotspot-core" cx={node.coordinates.cx} cy={node.coordinates.cy} r="15" />
              <text className="hotspot-number" x={node.coordinates.cx} y={node.coordinates.cy + 4} textAnchor="middle">{node.number}</text>
              {active && (
                <g className="hotspot-label">
                  <rect x={label.x - (label.anchor === "middle" ? 66 : 0)} y={label.y - 17} width="132" height="25" />
                  <text x={label.x} y={label.y} textAnchor={label.anchor}>{node.name.toUpperCase()}</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <div className="diagnostic-diagram-footer"><span>05 SELECTABLE DIAGNOSTIC ZONES</span><span>VIEW: ELEVATION / SECTION</span></div>
    </div>
  );
}

export default function DiagnosticExperience() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const triageRef = useRef<HTMLElement>(null);
  const selectedNode = DIAGNOSTIC_NODES.find((node) => node.id === state.selectedZoneId) ?? DIAGNOSTIC_NODES[0];

  const actionPlan = useMemo(() => {
    const location = state.postcode.trim() || "postcode not yet supplied";
    const priority = state.urgency === "Active Leak (ASAP)" || selectedNode.urgency === "CRITICAL"
      ? "Priority emergency review"
      : state.urgency === "Planning Repair" || selectedNode.urgency === "HIGH"
        ? "Priority site assessment"
        : "Routine assessment";
    return `${priority} recommended for ${selectedNode.name} on a ${state.propertyType} property in ${location}.`;
  }, [selectedNode, state.propertyType, state.urgency, state.postcode]);

  const goToTriage = () => {
    triageRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };

  const flagLeak = () => {
    dispatch({ type: "flag-leak" });
    window.setTimeout(goToTriage, 0);
  };

  return (
    <section className="diagnostic-section" aria-labelledby="diagnostic-heading">
      <div className="diagnostic-heading">
        <div>
          <span className="eyebrow">01 / INTERACTIVE ROOF DIAGNOSTIC</span>
          <h2 id="diagnostic-heading">Locate the area.<br /><span>Understand the issue.</span></h2>
        </div>
        <p>Select a numbered point on the drawing. The diagnostic panel and scope selector update from the same zone record.</p>
      </div>

      <div className="diagnostic-workspace">
        <RoofDiagram selected={state.selectedZoneId} onSelect={(zoneId) => dispatch({ type: "select-zone", zoneId })} />
        <aside className="diagnostic-panel" aria-live="polite" aria-atomic="true">
          <div className="panel-topline"><span>DIAGNOSTIC RECORD / {selectedNode.number}</span><span className={`urgency-tag ${urgencyClass[selectedNode.urgency]}`}>{selectedNode.urgency}</span></div>
          <p className="panel-index">ZONE {selectedNode.number} / 05</p>
          <h3>{selectedNode.name}</h3>
          <p className="panel-description">{selectedNode.description}</p>
          <div className="panel-block">
            <h4>COMMON WARNING SIGNS <span>03 ITEMS</span></h4>
            <ul>{selectedNode.warningSigns.map((sign) => <li key={sign}>{sign}</li>)}</ul>
          </div>
          <div className="panel-block">
            <h4>PROPOSED INSPECTION PROTOCOL</h4>
            <p>{selectedNode.repairProtocol}</p>
          </div>
          <div className="dispatch-row"><span>ESTIMATED DISPATCH CATEGORY</span><strong>{selectedNode.dispatchCategory}</strong></div>
          <p className="review-note">TECHNICAL CONTENT: PROPOSED / SUBJECT TO PROFESSIONAL APPROVAL</p>
          <button className="diagnostic-cta" type="button" onClick={goToTriage}>FLAG ISSUE FOR QUOTE <span aria-hidden="true">→</span></button>
        </aside>
      </div>

      <section className="triage-section" id="triage" ref={triageRef} aria-labelledby="triage-heading">
        <div className="triage-heading">
          <div><span className="eyebrow">02 / SCOPE TRIAGE</span><h2 id="triage-heading">Build the initial <span>scope.</span></h2></div>
          <p>These details create a structured starting point for the enquiry. They do not constitute a survey, diagnosis or quotation.</p>
        </div>
        <div className="triage-grid">
          <div className="triage-controls">
            <div className="triage-field">
              <label htmlFor="property-type"><span>STEP 01</span> PROPERTY TYPE</label>
              <select id="property-type" value={state.propertyType} onChange={(event) => dispatch({ type: "set-property", propertyType: event.target.value as PropertyType })}>
                {PROPERTY_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
            <div className="triage-field">
              <label htmlFor="diagnostic-issue"><span>STEP 02</span> FLAGGED ISSUE</label>
              <select id="diagnostic-issue" value={state.selectedZoneId} onChange={(event) => dispatch({ type: "select-zone", zoneId: event.target.value as DiagnosticNode["id"] })}>
                {DIAGNOSTIC_NODES.map((node) => <option key={node.id} value={node.id}>{node.number} / {node.name}</option>)}
              </select>
            </div>
            <div className="triage-field">
              <label htmlFor="repair-urgency"><span>STEP 03</span> REPAIR URGENCY</label>
              <select id="repair-urgency" value={state.urgency} onChange={(event) => dispatch({ type: "set-urgency", urgency: event.target.value as TriageUrgency })}>
                {TRIAGE_URGENCIES.map((urgency) => <option key={urgency} value={urgency}>{urgency}</option>)}
              </select>
            </div>
            <div className="triage-field">
              <label htmlFor="property-postcode"><span>LOCATION</span> POSTCODE</label>
              <input id="property-postcode" type="text" autoComplete="postal-code" maxLength={10} placeholder="e.g. DA12 1AA" value={state.postcode} onChange={(event) => dispatch({ type: "set-postcode", postcode: event.target.value })} />
            </div>
          </div>
          <aside className="action-plan" aria-live="polite">
            <div className="action-plan-head"><span>GENERATED SCOPE SUMMARY</span><span>LIVE</span></div>
            <p>{actionPlan}</p>
            <div className="action-plan-meta">
              <span>SELECTED ZONE <strong>{selectedNode.number} / {selectedNode.name}</strong></span>
              <span>CLASSIFICATION <strong className={urgencyClass[selectedNode.urgency]}>{selectedNode.urgency}</strong></span>
            </div>
            <p className="action-plan-disclaimer">Indicative triage only. Response category and timing must be confirmed by Acorn Roofing after reviewing the enquiry. No appointment or attendance time is being promised.</p>
          </aside>
        </div>
      </section>

      <EnquiryForm
        issueZoneId={selectedNode.id}
        issueName={selectedNode.name}
        propertyType={state.propertyType}
        urgency={state.urgency}
        postcode={state.postcode}
      />

      <div className="mobile-action-bar" aria-label="Quick actions">
        <a href="tel:+441634778933">CALL 24H</a>
        <button type="button" onClick={flagLeak}>FLAG LEAK <span aria-hidden="true">→</span></button>
      </div>
    </section>
  );
}
